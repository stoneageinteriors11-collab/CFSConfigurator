// What an upload would change on a product or collection already in the shop, and the rows an
// export gives. A blank cell leaves a value as it is; "-" clears it. No Shopify calls here.
import { codeMetafield, toHtml } from "./catalog.js";
import { productMetafields, variantCodeMetafield } from "./metafields.js";
import { parseSku } from "./sku.js";

const CLEAR = "-";
// Excel holds 32,767 characters in a cell; a longer text is left blank, so it stays as it is.
const MAX_CELL = 32000;
const KG = { KILOGRAMS: 1, GRAMS: 0.001, POUNDS: 0.45359237, OUNCES: 0.028349523125 };

/** A variant's product ID and size ID. A product's only variant may have no size ID: it is size 1. */
function skuOf(variant, only) {
  const parsed = parseSku(variant.sku);
  if (!parsed || (!parsed.size && !only)) return null;
  return { id: parsed.key, size: parsed.size ?? "1" };
}

const fixed = (value) => (value === null || value === undefined || value === "" ? "" : Number(value).toFixed(2));
const text = (value) => String(value ?? "").replace(/\r/g, "").trim();
const cell = (value) => (text(value).length > MAX_CELL ? "" : text(value));
const short = (value) => (value.length > 80 ? `${value.slice(0, 79)}…` : value);
const weightKg = (variant) => {
  const weight = variant.inventoryItem?.measurement?.weight;
  return weight?.value ? fixed(weight.value * KG[weight.unit]) : "";
};

/** Records a change when the sheet asks for one. Returns the new value ("" clears), or undefined. */
function changed(changes, label, asked, current, shape = (v) => v) {
  if (asked === "" || asked === undefined || asked === null) return undefined;
  const next = asked === CLEAR ? "" : text(shape(asked));
  if (next === text(current)) return undefined;
  changes.push({ label, from: short(text(current)), to: short(next) });
  return next;
}

const tagKey = (tags) => tags.map((t) => t.toLowerCase()).sort().join(";");

function seoChanges(changes, item, current) {
  const seo = {};
  const title = changed(changes, "SEO title", item.seoTitle, current?.title);
  const description = changed(changes, "SEO description", item.seoDescription, current?.description);
  if (title !== undefined) seo.title = title;
  if (description !== undefined) seo.description = description;
  return Object.keys(seo).length ? { seo } : {};
}

/**
 * product: from checkCatalog. current: from loadProductDetail.
 * Returns { changes, problems, fields, variants, option, added, newOptions, media } for the update.
 * A row the shop does not have is added as a new variant. Nothing is ever removed.
 */
export function productDiff(product, current) {
  const changes = [];
  const problems = [];
  const fields = {};
  const set = (key, value) => {
    if (value !== undefined) fields[key] = value;
  };

  if (product.title === CLEAR) problems.push("A title cannot be cleared");
  else set("title", changed(changes, "Title", product.title, current.title));
  set("descriptionHtml", changed(changes, "Description", product.description, current.descriptionHtml, toHtml));
  set("vendor", changed(changes, "Brand", product.vendor, current.vendor));
  set("productType", changed(changes, "Product type", product.productType, current.productType));
  const code = changed(changes, "CFS SKU", product.code, current.code?.value);
  const now = new Map((current.metafields?.nodes ?? []).map((m) => [m.key, m.value]));
  const metafields = code ? [codeMetafield(code)] : [];
  for (const field of productMetafields(product)) {
    if (text(now.get(field.key)) === text(field.value)) continue;
    changes.push({ label: field.key, from: short(text(now.get(field.key))), to: short(text(field.value)) });
    metafields.push(field);
  }
  if (metafields.length) fields.metafields = metafields;
  // A collection named for the product takes it by a tag, so that tag is added.
  const joining = product.collectionTags ?? [];
  if (product.tags.length || joining.length) {
    const asked = !product.tags.length ? current.tags : product.tags.filter((t) => t !== CLEAR);
    const tags = [...asked, ...joining.filter((tag) => !asked.some((t) => t.toLowerCase() === tag.toLowerCase()))];
    if (tagKey(tags) !== tagKey(current.tags)) {
      changes.push({ label: "Tags", from: short(current.tags.join("; ")), to: short(tags.join("; ")) });
      fields.tags = tags;
    }
  }
  Object.assign(fields, seoChanges(changes, product, current.seo));

  const sheetNames = String(product.optionName ?? "Size").split(";").map((n) => n.trim()).filter(Boolean);
  const single = current.options.length === 1 ? current.options[0] : null;
  const renames = [];
  let optionName;
  // "Color; Size" names two options, so it is not a new name for the one option there is.
  if (single && product.optionNameGiven && sheetNames.length === 1)
    optionName = changed(changes, "Option name", product.optionNameGiven, single.name);

  /** { option name (lower case): value } for a sheet row. */
  const valuesOf = (row) => {
    const parts = sheetNames.length > 1 ? (row.name ?? "").split(" / ") : [row.name ?? ""];
    return Object.fromEntries(sheetNames.map((name, at) => [name.toLowerCase(), parts[at] ?? ""]));
  };
  const sameValues = (v, row) => {
    const values = valuesOf(row);
    return v.selectedOptions?.length === sheetNames.length && v.selectedOptions.every((o) => values[o.name.toLowerCase()] === o.value);
  };

  const variants = [];
  const matched = [];
  const unmatched = [];
  for (const row of product.variants) {
    let match = current.variants.find((v) => {
      if (row.skuGiven) return v.sku === row.sku;
      const sku = skuOf(v, current.variants.length === 1);
      return sku?.id === product.id && sku.size === row.sizeId;
    });
    // A variant made before it had this SKU is known by its option values, and takes the SKU.
    const renamed =
      !match && row.skuGiven
        ? current.variants.find((v) => sameValues(v, row) && !product.variants.some((other) => other.sku === v.sku))
        : null;
    match ??= renamed;
    if (!match) {
      unmatched.push(row);
      continue;
    }
    matched.push([row, match]);
    const at = (label) => `${match.title}: ${label}`;
    const update = {};
    const item = {};
    if (renamed) {
      changes.push({ label: at("SKU"), from: match.sku, to: row.sku });
      item.sku = row.sku;
    }
    if (row.price === CLEAR) problems.push(`${match.title}: a price cannot be cleared`);
    else {
      const price = changed(changes, at("Price"), row.price, fixed(match.price), fixed);
      if (price !== undefined) update.price = price;
    }
    const compareAt = changed(changes, at("Compare at price"), row.compareAt, fixed(match.compareAtPrice), fixed);
    if (compareAt !== undefined) update.compareAtPrice = compareAt || null;
    const cost = changed(changes, at("Cost price"), row.cost, fixed(match.inventoryItem?.unitCost?.amount), fixed);
    if (cost !== undefined) item.cost = cost || null;
    const barcode = changed(changes, at("Barcode"), row.barcode, match.barcodes?.nodes[0]?.value);
    if (barcode !== undefined) update.barcodes = barcode ? [{ value: barcode }] : [];
    const weight = changed(changes, at("Weight (kg)"), row.weight, weightKg(match), fixed);
    if (weight !== undefined) item.measurement = { weight: { unit: "KILOGRAMS", value: Number(weight || 0) } };
    if (row.madeToOrder !== null) {
      const now = match.inventoryPolicy === "CONTINUE" ? "Yes" : "No";
      const next = changed(changes, at("Made to order"), row.madeToOrder ? "Yes" : "No", now);
      if (next !== undefined) update.inventoryPolicy = next === "Yes" ? "CONTINUE" : "DENY";
    }
    const variantCode = changed(changes, at("Variant code"), row.variantCode, match.variantCode?.value);
    if (variantCode) update.metafields = [variantCodeMetafield(variantCode)];
    if (Object.keys(item).length) update.inventoryItem = item;
    if (Object.keys(update).length) variants.push({ id: match.id, ...update });

    // With an option still to be added, the names are "Colour / Size" and the shop's are not yet.
    const namesPending = sheetNames.length > current.options.length;
    if (!namesPending && row.name && row.name !== CLEAR && row.name !== match.title) {
      const value = single?.optionValues.find((v) => v.name === match.selectedOptions[0]?.value);
      if (!value) problems.push(`${match.title}: rename this size in Shopify, as the product has more than one option`);
      else {
        changes.push({ label: at("Name"), from: match.title, to: row.name });
        renames.push({ id: value.id, name: row.name });
      }
    }
  }
  const option =
    renames.length || optionName
      ? { id: single.id, ...(optionName ? { name: optionName } : {}), values: renames }
      : null;
  const added = [];
  const newOptions = [];
  const media = [];
  if (unmatched.length) {
    const have = (current.options ?? []).map((o) => o.name.toLowerCase());
    const wanted = sheetNames.map((n) => n.toLowerCase());
    if (have.some((name) => !wanted.includes(name)))
      problems.push(`New variants need the options ${sheetNames.join(" and ")}, but the product has ${current.options.map((o) => o.name).join(" and ")}`);
    else {
      // An option the product does not have yet: its variants so far all take one value.
      for (const name of sheetNames.filter((n) => !have.includes(n.toLowerCase()))) {
        const values = [...new Set(matched.map(([row]) => valuesOf(row)[name.toLowerCase()]))];
        if (values.length !== 1 || !values[0]) problems.push(`The "${name}" of the variants already in the shop cannot be told from the file`);
        else {
          newOptions.push({ name, values: [{ name: values[0] }] });
          changes.push({ label: "New option", from: "", to: `${name}: ${values[0]}` });
        }
      }
      for (const row of unmatched) {
        const values = valuesOf(row);
        if (Object.values(values).some((v) => !v) || !row.price || row.price === CLEAR) {
          problems.push(`A new variant (size ${row.sizeId}) needs a name for each option and a price`);
          continue;
        }
        const picture = row.picture && row.picture !== CLEAR ? row.picture : "";
        if (picture && !media.some((m) => m.originalSource === picture)) media.push({ originalSource: picture, mediaContentType: "IMAGE" });
        changes.push({ label: "New variant", from: "", to: `${row.name} at ${fixed(row.price)}` });
        added.push({
          optionValues: sheetNames.map((optionName) => ({ optionName, name: values[optionName.toLowerCase()] })),
          price: fixed(row.price),
          compareAtPrice: row.compareAt && row.compareAt !== CLEAR ? fixed(row.compareAt) : undefined,
          barcodes: row.barcode && row.barcode !== CLEAR ? [{ value: row.barcode }] : undefined,
          inventoryPolicy: row.madeToOrder === false ? "DENY" : "CONTINUE",
          inventoryItem: { sku: row.sku, tracked: true },
          metafields: row.variantCode ? [variantCodeMetafield(row.variantCode)] : undefined,
          mediaSrc: picture ? [picture] : undefined,
        });
      }
    }
  }
  return { changes, problems, fields, variants, option, added, newOptions, media };
}

/** The same for a collection: its description and search text. Its name, tag and picture stay. */
export function collectionDiff(collection, current) {
  const changes = [];
  const fields = {};
  const description = changed(changes, "Description", collection.description, current.descriptionHtml, toHtml);
  if (description !== undefined) fields.descriptionHtml = description;
  Object.assign(fields, seoChanges(changes, collection, current.seo));
  return { changes, fields };
}

/** Rows of the Products and Variants sheets; skipped: titles with no size SKU like UD-<id>-<size>. */
export function exportRows(details) {
  const products = [];
  const variants = [];
  const skipped = [];
  for (const product of details) {
    const sized = product.variants
      .map((v) => ({ v, sku: skuOf(v, product.variants.length === 1) }))
      .filter((s) => s.sku);
    const id = sized[0]?.sku.id;
    if (!id) {
      skipped.push(product.title);
      continue;
    }
    // Variants that are other CFS products, such as other colours, are named by their SKU.
    const mixed = sized.some((s) => s.sku.id !== id);
    products.push({
      "Product ID": id,
      Title: product.title,
      Description: cell(product.descriptionHtml),
      Brand: product.vendor,
      "Product type": product.productType,
      Tags: product.tags.join("; "),
      "Option name": product.options.map((o) => o.name).join("; "),
      "Photo links": cell((product.media?.nodes ?? []).map((m) => m.image?.url).filter(Boolean).join("; ")),
      "SEO title": text(product.seo?.title),
      "SEO description": text(product.seo?.description),
      Collections: "",
      "CFS SKU": product.code?.value ?? "",
    });
    for (const [at, { v, sku }] of sized.entries()) {
      variants.push({
        "Product ID": id,
        "Size ID": mixed ? String(at + 1) : sku.size,
        Name: v.title,
        Price: fixed(v.price),
        "Compare at price": fixed(v.compareAtPrice),
        "Cost price": fixed(v.inventoryItem?.unitCost?.amount),
        Barcode: v.barcodes?.nodes[0]?.value ?? "",
        "Weight (kg)": weightKg(v),
        "Made to order": v.inventoryPolicy === "CONTINUE" ? "Yes" : "No",
        SKU: mixed ? v.sku : "",
      });
    }
  }
  return { products, variants, skipped };
}
