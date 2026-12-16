// Turns the picked CFS rows into the upload files of the Import page: collections, products and
// options. A product the rules do not cover is listed with the reason and left out.
import { buildProduct } from "../import/build-product.js";
import { asShopifyProduct, checkCatalog } from "../import/catalog.js";
import { checkRows } from "../import/check-rows.js";
import { MAX_SIZE_ROWS } from "../import/size-pictures.server.js";
import { readWorkbook, writeWorkbook } from "../import/spreadsheet.server.js";
import { checkProduct } from "../pricing/product-check.server.js";
import { convertProduct, pictureSlug } from "./convert.js";

const IMAGES = "https://images.choicefurnituresuperstore.co.uk";
const TYPE = { option: "Choose one", accessory: "Add-on with quantity" };
const ACCESSORY_LIMIT = "5";
const MAX_CELL = 32000;

export const MAX_IDS = 100;

const link = (url) => url.replace(/ /g, "%20");
const cell = (text) => (String(text ?? "").length > MAX_CELL ? "" : (text ?? ""));

function groupBy(rows, key) {
  const byId = new Map();
  for (const row of rows) {
    const id = key(row);
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(row);
  }
  return byId;
}

/** At most `size` calls of work at once, and each argument only once. */
function limited(work, size) {
  const results = new Map();
  const waiting = [];
  let running = 0;
  const next = () => {
    if (running >= size || !waiting.length) return;
    running += 1;
    const { argument, resolve } = waiting.shift();
    work(argument)
      .then(resolve, () => resolve(false))
      .finally(() => {
        running -= 1;
        next();
      });
  };
  return (argument) => {
    if (!results.has(argument)) {
      results.set(argument, new Promise((resolve) => waiting.push({ argument, resolve })));
      next();
    }
    return results.get(argument);
  };
}

function foldersOf(rows) {
  const folders = new Set();
  for (const row of rows) {
    const found = /\/images2\/(?:\d+x\d+\/)?(.+)\/[^/]+$/.exec(row["Image Src"] ?? "");
    if (found) folders.add(decodeURIComponent(found[1]));
  }
  // The old site mixes these two.
  if (folders.has("Bedrooms/Wardrobe")) folders.add("Bedrooms/Wardrobes");
  if (folders.has("Bedrooms/Wardrobes")) folders.add("Bedrooms/Wardrobe");
  return [...folders];
}

async function optionRows(id, converted, folders, works) {
  const missing = [];
  /** The first link that loads among the product's picture folders, or "". */
  const picture = async (name) => {
    const file = `V-${id}-${pictureSlug(name)}.jpg`;
    for (const folder of folders) {
      const url = `${IMAGES}/images2/${folder}/${encodeURIComponent(file)}`;
      if (await works(url)) return url;
    }
    return "";
  };
  const groups = converted.groups.map((g, i) => ({
    "CFS product ID": id,
    Group: g.name,
    "Display order": String(i + 1),
    Required: g.required ? "Yes" : "No",
    "Choose after": "",
    Type: TYPE[g.kind],
    "Max quantity": g.kind === "accessory" ? ACCESSORY_LIMIT : "",
  }));
  const urls = await Promise.all(
    converted.choices.map(async (c) => {
      if (!c.accessoryImage) return c.pictureName ? picture(c.pictureName) : "";
      const url = `${IMAGES}/accessories_images/1_${encodeURIComponent(c.accessoryImage)}`;
      return (await works(url)) ? url : "";
    }),
  );
  const place = new Map();
  const choices = converted.choices.map((c, i) => {
    if (!urls[i]) missing.push(c.label);
    place.set(c.group, (place.get(c.group) ?? 0) + 1);
    return {
      "CFS product ID": id,
      Group: c.group,
      Choice: c.label,
      "Display order": String(place.get(c.group)),
      "Price (£)": c.price,
      Sizes: c.sizes.join("; "),
      "Size prices": Object.entries(c.sizePrices).map(([s, p]) => `${s}=${p}`).join("; "),
      "Image URL": urls[i],
      Details: c.details,
    };
  });
  const sizeUrls = await Promise.all(converted.variants.map((v) => picture(v.name)));
  const sizes = [];
  converted.variants.forEach((v, i) => {
    // A handle or passepartout close-up belongs on its card only, as on the old site.
    const show = converted.optionName === "Size" ? "" : "No";
    if (sizeUrls[i]) sizes.push({ "CFS product ID": id, "Size ID": v.id, "Image URL": sizeUrls[i], "Show in gallery": show });
    else missing.push(v.name);
  });
  // Size cards belong to options; without any, the pictures go on the variants themselves.
  return { groups, choices, sizes: groups.length ? sizes : [], pictures: groups.length ? [] : sizes, missing };
}

function catalogRows(id, converted, rows, range, code) {
  const first = rows[0];
  const photos = [
    ...new Set(
      rows
        .filter((r) => r["Image Src"] && !r["Image Src"].includes(`/V-${id}-`))
        .sort((a, b) => Number(a["Image Position"]) - Number(b["Image Position"]))
        .map((r) => link(r["Image Src"])),
    ),
  ];
  return {
    product: {
      "Product ID": id,
      Title: first.Title,
      Description: cell(first["Body (HTML)"]),
      Brand: first.Vendor,
      "Product type": first.Type,
      Tags: first.Tags.split(",").map((t) => t.trim()).filter(Boolean).join("; "),
      "Option name": converted.optionName,
      "Photo links": cell(photos.join("; ")),
      "SEO title": first["SEO Title"],
      "SEO description": first["SEO Description"],
      Collections: range,
      "CFS SKU": code,
    },
    variants: converted.variants.map((v) => ({
      "Product ID": id,
      "Size ID": v.id,
      Name: v.label,
      Price: v.price,
      "Compare at price": v.compareAt,
      "Made to order": "Yes",
      "Picture link": v.picture ?? "",
      SKU: v.sku ?? "",
    })),
  };
}

const skuProduct = (row) => /^UD-(\d+)(-\d+)?$/.exec(row["Variant SKU"])?.[1];

/**
 * A normal product: its variants and prices are the ones in the Shopify export. A page that lists
 * other colours keeps them, each variant with its own CFS SKU; its own colour comes first.
 */
function simpleProduct(id, rows, mode) {
  const own = rows.filter((r) => skuProduct(r) === id);
  const others = rows.filter((r) => skuProduct(r) && skuProduct(r) !== id);
  const variants = [...own, ...others].map((r, i) => {
    const name = [r["Option1 Value"], r["Option2 Value"], r["Option3 Value"]].filter(Boolean).join(" / ") || "Default Title";
    const price = r["Variant Price"];
    const full = Number(r["Variant Compare At Price"]) > Number(price) ? r["Variant Compare At Price"] : "";
    return {
      // With other colours on the page, size IDs can repeat, so the SKU says which is which.
      id: others.length ? String(i + 1) : (r["Variant SKU"].split("-")[2] ?? String(i + 1)),
      sku: others.length ? r["Variant SKU"] : "",
      label: name,
      price: mode === "regular" ? full || price : price,
      compareAt: mode === "regular" ? "" : full,
      picture: r["Variant Image"] ?? "",
    };
  });
  const problems = [];
  if (variants.some((v) => !(Number(v.price) > 0))) problems.push("a variant has no price");
  const names = [1, 2, 3].map((n) => rows[0][`Option${n} Name`]).filter(Boolean);
  return { optionName: names.join("; ") || "Title", variants, groups: [], choices: [], problems, warnings: [] };
}

/** Problems the app itself would report when the files are uploaded. */
async function appProblems(id, rows, sheet) {
  const book = await writeWorkbook(sheet.groups, sheet.choices, sheet.sizes, {
    products: [rows.product],
    variants: rows.variants,
  });
  const read = await readWorkbook(book);
  const catalog = checkCatalog(read);
  const options = checkRows(read);
  const errors = [...read.errors, ...catalog.errors, ...options.errors].map((e) => e.message);
  if (errors.length || !sheet.groups.length) return errors;
  const built = buildProduct(
    { cfsProductId: id, ...options.products.get(id) },
    asShopifyProduct(catalog.products.get(id)),
  );
  if (!built.product) return built.errors.map((e) => e.message);
  const { ready, problems } = checkProduct(built.product);
  return ready ? [] : problems;
}

async function collectionRows(names, ranges, works) {
  const rank = (r) => ({ active: 0, display: 1, trade: 2 })[String(r.eStatus).toLowerCase()] ?? 3;
  const best = new Map();
  for (const range of [...ranges].sort((a, b) => rank(a) - rank(b)))
    if (!best.has(range.vTitle)) best.set(range.vTitle, range);
  const out = [];
  for (const name of names) {
    const range = best.get(name);
    if (!range) continue;
    const picture = range.vImage ? `${IMAGES}/images/${range.iBrandId}/3-${encodeURIComponent(range.vImage)}` : "";
    out.push({
      Name: name,
      // The old site's text often names CFS, which does not belong in this shop.
      Description: /\bCFS\b/.test(range.tDescription ?? "") ? "" : cell(range.tDescription),
      "Picture link": picture && (await works(picture)) ? picture : "",
    });
  }
  return out;
}

/**
 * data: { ids, mode, products, attrs, accessories, prices, shopify, ranges } (rows as picked).
 * works(url) resolves true when a picture link loads.
 * Returns { files: [{ name, bytes }], written, problems, warnings }.
 */
export async function buildFiles(data, { works, isDrawing = async () => false }) {
  const check = limited(works, 8);
  const active = new Map(
    data.products.filter((p) => p.eStatus === "Active").map((p) => [p.iProductId, p.vProductName]),
  );
  const codes = new Map(data.products.map((p) => [p.iProductId, p.vSKU ?? ""]));
  const attrs = groupBy(data.attrs, (r) => r.iProductId);
  const accessories = groupBy(data.accessories, (r) => r.iProductId);
  const prices = groupBy(data.prices, (r) => r["Product Id"]);
  const handles = groupBy(data.shopify, (r) => r.Handle);
  // A colour's page also lists the other colours, so a product's own page is the one it heads.
  const handleOf = new Map();
  for (const row of data.shopify) {
    const id = /^UD-(\d+)/.exec(row["Variant SKU"])?.[1];
    if (id && row.Title && !handleOf.has(id)) handleOf.set(id, row.Handle);
  }
  const rangeNames = new Set(data.ranges.map((r) => r.vTitle));

  const problems = [];
  const warnings = [];
  const empty = () => ({ products: [], variants: [], groups: [], choices: [], sizes: [] });
  const batches = [empty()];
  const used = new Set();
  for (const id of data.ids) {
    const name = active.get(id) ?? "";
    const fail = (reasons) => problems.push({ id, name, reason: [...new Set(reasons)].join("; ") });
    if (!active.has(id)) {
      fail(["it is not an active product"]);
      continue;
    }
    const handle = handleOf.get(id);
    if (!handle) {
      fail(["it has no page of its own in the Shopify export"]);
      continue;
    }
    const listed = handles.get(handle);
    const extras = accessories.get(id)?.some((r) => r.iFlag === "1");
    // A configurator product has accessories or a second kind of choice; any other is a normal one.
    const configurator = extras || new Set((attrs.get(id) ?? []).map((r) => r.headerTxt)).size > 1;
    const coloured = listed.some((row) => skuProduct(row) && skuProduct(row) !== id);
    const plain = !configurator && (!attrs.get(id)?.length || coloured);
    // A configurator product leaves out the other colours' variants and their pictures.
    const rows = plain
      ? listed
      : listed
          .map((row) => {
            const other = skuProduct(row);
            if (other && other !== id && !row.Title) return { ...row, "Variant SKU": "", "Variant Image": "" };
            return row;
          })
          .map((row) => {
            const of = /\/V-(\d+)-/.exec(row["Image Src"] ?? "")?.[1];
            return of && of !== id ? { ...row, "Image Src": "" } : row;
          });
    const converted = plain
      ? simpleProduct(id, rows, data.mode)
      : convertProduct({
          id,
          attrs: attrs.get(id) ?? [],
          accessories: accessories.get(id) ?? [],
          prices: prices.get(id) ?? [],
          mode: data.mode,
        });
    if (converted.problems.length) {
      fail(converted.problems);
      continue;
    }
    const sheet = plain
      ? { groups: [], choices: [], sizes: [], pictures: [], missing: [] }
      : await optionRows(id, converted, foldersOf(rows), check);
    // A variant's own picture is kept, unless it is a size drawing.
    const ownPictures = new Map(sheet.pictures.map((p) => [p["Size ID"], p["Image URL"]]));
    for (const variant of converted.variants) {
      const url = link(variant.picture || ownPictures.get(variant.id) || "");
      variant.picture = !url || !(await check(url)) || (await isDrawing(url).catch(() => true)) ? "" : url;
    }
    const mapped = rows[0]["Mapped Range Name"]?.trim() ?? "";
    const range = rangeNames.has(mapped) ? mapped : "";
    const catalog = catalogRows(id, converted, rows, range, codes.get(id) ?? "");
    const found = await appProblems(id, catalog, sheet);
    if (found.length) {
      fail(found);
      continue;
    }
    let batch = batches.at(-1);
    if (batch.sizes.length + sheet.sizes.length > MAX_SIZE_ROWS) {
      batch = empty();
      batches.push(batch);
    }
    batch.products.push(catalog.product);
    batch.variants.push(...catalog.variants);
    batch.groups.push(...sheet.groups);
    batch.choices.push(...sheet.choices);
    batch.sizes.push(...sheet.sizes);
    if (range) used.add(range);
    warnings.push(...converted.warnings.map((w) => `${id}: ${w}`));
    if (mapped && !range && data.ranges.length) warnings.push(`${id}: range "${mapped}" is not in the ranges file`);
    if (sheet.missing.length) warnings.push(`${id}: no picture for ${sheet.missing.join(", ")}`);
  }

  // Numbered in the order they are uploaded: collections, then products, then their options.
  const files = [];
  const skip = new Set(data.skipCollections ?? []);
  const collections = await collectionRows([...used].filter((name) => !skip.has(name)), data.ranges, check);
  if (collections.length)
    files.push({ name: "1-collections.xlsx", bytes: await writeWorkbook([], [], [], { collections }) });
  let written = 0;
  for (const [index, batch] of batches.entries()) {
    if (!batch.products.length) continue;
    const part = batches.length > 1 ? `-part${index + 1}` : "";
    written += batch.products.length;
    files.push({
      name: `2-products${part}.xlsx`,
      bytes: await writeWorkbook([], [], [], { products: batch.products, variants: batch.variants }),
    });
    if (batch.groups.length)
      files.push({ name: `3-options${part}.xlsx`, bytes: await writeWorkbook(batch.groups, batch.choices, batch.sizes) });
  }
  return { files, written, problems, warnings, collections: collections.map((c) => c.Name) };
}
