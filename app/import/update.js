// What an upload would change on a product or collection already in the shop, and the rows an
// export gives. A blank cell leaves a value as it is; "-" clears it. No Shopify calls here.
import { codeMetafield, toHtml } from "./catalog.js";

const CLEAR = "-";
// Excel holds 32,767 characters in a cell; a longer text is left blank, so it stays as it is.
const MAX_CELL = 32000;
const KG = { KILOGRAMS: 1, GRAMS: 0.001, POUNDS: 0.45359237, OUNCES: 0.028349523125 };
const SKU = /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-(\d+))?$/;

/** A variant's product ID and size ID. A product's only variant may have no size ID: it is size 1. */
function skuOf(variant, only) {
  const [, id, size] = SKU.exec(variant.sku ?? "") ?? [];
  if (!id || (!size && !only)) return null;
  return { id, size: size ?? "1" };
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
 * Returns { changes, problems, fields, variants, option } for the update.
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
  if (code) fields.metafields = [codeMetafield(code)];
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

  const single = current.options.length === 1 ? current.options[0] : null;
  const renames = [];
  let optionName;
  if (single && product.optionNameGiven)
    optionName = changed(changes, "Option name", product.optionNameGiven, single.name);

  const variants = [];
  for (const row of product.variants) {
    const match = current.variants.find((v) => {
      const sku = skuOf(v, current.variants.length === 1);
      return sku?.id === product.id && sku.size === row.sizeId;
    });
    if (!match) {
      problems.push(`Size ${row.sizeId} is not in the shop; an upload does not add sizes to an existing product`);
      continue;
    }
    const at = (label) => `${match.title}: ${label}`;
    const update = {};
    const item = {};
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
    if (Object.keys(item).length) update.inventoryItem = item;
    if (Object.keys(update).length) variants.push({ id: match.id, ...update });

    if (row.name && row.name !== CLEAR && row.name !== match.title) {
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
  return { changes, problems, fields, variants, option };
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
    products.push({
      "Product ID": id,
      Title: product.title,
      Description: cell(product.descriptionHtml),
      Brand: product.vendor,
      "Product type": product.productType,
      Tags: product.tags.join("; "),
      "Option name": product.options.length === 1 ? product.options[0].name : "",
      "Photo links": cell((product.media?.nodes ?? []).map((m) => m.image?.url).filter(Boolean).join("; ")),
      "SEO title": text(product.seo?.title),
      "SEO description": text(product.seo?.description),
      Collections: "",
      "CFS SKU": product.code?.value ?? "",
    });
    for (const { v, sku } of sized) {
      if (sku.id !== id) continue;
      variants.push({
        "Product ID": id,
        "Size ID": sku.size,
        Name: v.title,
        Price: fixed(v.price),
        "Compare at price": fixed(v.compareAtPrice),
        "Cost price": fixed(v.inventoryItem?.unitCost?.amount),
        Barcode: v.barcodes?.nodes[0]?.value ?? "",
        "Weight (kg)": weightKg(v),
        "Made to order": v.inventoryPolicy === "CONTINUE" ? "Yes" : "No",
      });
    }
  }
  return { products, variants, skipped };
}
