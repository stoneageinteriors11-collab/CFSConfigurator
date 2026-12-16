// Writes upload files for chosen CFS products. It only writes files; nothing goes to Shopify.
//   node tools/cfs-converter/run.js <data folder> <new output folder> --ids 35210,87792 [--prices regular]
//   node tools/cfs-converter/run.js <data folder> <new output folder> --all
import { mkdirSync, writeFileSync } from "node:fs";
import process from "node:process";
import { join } from "node:path";
import { buildProduct } from "../../app/import/build-product.js";
import { checkRows } from "../../app/import/check-rows.js";
import { downloadPicture } from "../../app/import/picture-check.server.js";
import { MAX_SIZE_ROWS } from "../../app/import/size-pictures.server.js";
import { readWorkbook, writeWorkbook } from "../../app/import/spreadsheet.server.js";
import { checkProduct } from "../../app/pricing/product-check.server.js";
import { convertProduct, pictureSlug } from "./convert.js";
import { readCsv, toCsv } from "./csv.js";

const PRODUCTS_PER_FILE = 100;
const IMAGES = "https://images.choicefurnituresuperstore.co.uk";
const TYPE = { option: "Choose one", accessory: "Add-on with quantity" };
const ACCESSORY_LIMIT = "5";

const [dataDir, outDir, ...flags] = process.argv.slice(2);
const flag = (name) => (flags.includes(name) ? flags[flags.indexOf(name) + 1] : undefined);
const mode = flag("--prices") ?? "sale";
const wanted = flags.includes("--all") ? null : new Set((flag("--ids") ?? "").split(",").filter(Boolean));
if (!dataDir || !outDir || (wanted && !wanted.size) || !["sale", "regular"].includes(mode)) {
  console.error("Usage: run.js <data folder> <new output folder> (--ids 1,2 | --all) [--prices sale|regular]");
  process.exit(1);
}
mkdirSync(outDir); // refuses an existing folder, so an earlier run is never overwritten

const newDir = join(dataDir, "products.csv 2");
const chosen = (id) => !wanted || wanted.has(id);

async function group(path, column) {
  const byId = new Map();
  for await (const row of readCsv(path)) {
    if (!chosen(row[column])) continue;
    if (!byId.has(row[column])) byId.set(row[column], []);
    byId.get(row[column]).push(row);
  }
  return byId;
}

console.log("Reading the CFS files...");
const names = new Map();
for await (const row of readCsv(join(newDir, "products.csv"))) {
  if (row.eStatus === "Active" && chosen(row.iProductId)) names.set(row.iProductId, row.vProductName);
}
const attrs = await group(join(newDir, "product_attributes.csv"), "iProductId");
const accessories = await group(join(newDir, "accessories.csv"), "iProductId");
const prices = await group(join(dataDir, "6_Froogle_Variant_1797402142.csv"), "Product Id");

// The Shopify export, by handle, and which handle holds each product's SKUs.
const handles = new Map();
const handleOf = new Map();
let exportHeader = null;
for await (const row of readCsv(join(dataDir, "shopify_export-rauch-6-1797402723.csv"))) {
  exportHeader ??= Object.keys(row);
  if (!handles.has(row.Handle)) handles.set(row.Handle, []);
  handles.get(row.Handle).push(row);
  const id = /^UD-(\d+)/.exec(row["Variant SKU"])?.[1];
  if (id) handleOf.set(id, row.Handle);
}

const links = new Map();
async function works(url) {
  if (!links.has(url)) {
    links.set(url, await downloadPicture(url).then(() => true, () => false));
  }
  return links.get(url);
}

/** The first link that loads among the product's picture folders, or "". */
async function picture(folders, file) {
  for (const folder of folders) {
    const url = `${IMAGES}/images2/${folder}/${encodeURIComponent(file)}`;
    if (await works(url)) return url;
  }
  return "";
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

const PRODUCT_COLUMN = /^(Title|Body \(HTML\)|Vendor|Product Category|Type|Tags|Published|Status|SEO |Google Shopping|Gift Card)|\(product\.metafields\./;

function productRows(id, converted) {
  const rows = handles.get(handleOf.get(id));
  const variantRows = rows.filter((r) => r["Variant SKU"]);
  const bySku = new Map(variantRows.map((r) => [r["Variant SKU"], r]));
  const gallery = [...new Map(
    rows
      .filter((r) => r["Image Src"] && !r["Image Src"].includes(`/V-${id}-`))
      .sort((a, b) => Number(a["Image Position"]) - Number(b["Image Position"]))
      .map((r) => [r["Image Src"], r["Image Alt Text"]]),
  )];
  const first = rows[0];
  const out = [];
  const count = Math.max(converted.variants.length, gallery.length);
  for (let i = 0; i < count; i += 1) {
    const variant = converted.variants[i];
    const sku = variant && `UD-${id}-${variant.id}`;
    const row = variant ? { ...(bySku.get(sku) ?? variantRows[0]) } : {};
    for (const column of exportHeader) if (PRODUCT_COLUMN.test(column)) row[column] = i ? "" : first[column];
    row.Handle = first.Handle;
    if (!i) {
      row.Published = "false";
      if (exportHeader.includes("Status")) row.Status = "draft";
    }
    for (const n of [1, 2, 3]) {
      for (const part of ["Name", "Value", "Linked To"]) row[`Option${n} ${part}`] = "";
    }
    if (variant) {
      if (!i) row["Option1 Name"] = converted.optionName;
      Object.assign(row, {
        "Option1 Value": variant.label,
        "Variant SKU": sku,
        "Variant Price": variant.price,
        "Variant Compare At Price": variant.compareAt,
        "Variant Inventory Tracker": "shopify",
        "Variant Inventory Qty": "0",
        "Variant Inventory Policy": "continue",
        "Variant Fulfillment Service": "manual",
        "Variant Requires Shipping": "true",
        "Variant Taxable": "true",
        "Variant Image": "",
      });
    }
    [row["Image Src"], row["Image Alt Text"]] = gallery[i] ?? ["", ""];
    row["Image Position"] = gallery[i] ? String(i + 1) : "";
    out.push(row);
  }
  return out;
}

async function sheetRows(id, converted, folders) {
  const missing = [];
  const groups = converted.groups.map((g, i) => ({
    "CFS product ID": id,
    Group: g.name,
    "Display order": String(i + 1),
    Required: g.required ? "Yes" : "No",
    "Choose after": "",
    Type: TYPE[g.kind],
    "Max quantity": g.kind === "accessory" ? ACCESSORY_LIMIT : "",
  }));
  const choices = [];
  const place = new Map();
  for (const c of converted.choices) {
    let url = "";
    if (c.accessoryImage) {
      const link = `${IMAGES}/accessories_images/1_${encodeURIComponent(c.accessoryImage)}`;
      if (await works(link)) url = link;
    } else if (c.pictureName) {
      url = await picture(folders, `V-${id}-${pictureSlug(c.pictureName)}.jpg`);
    }
    if (!url) missing.push(c.label);
    place.set(c.group, (place.get(c.group) ?? 0) + 1);
    choices.push({
      "CFS product ID": id,
      Group: c.group,
      Choice: c.label,
      "Display order": String(place.get(c.group)),
      "Price (£)": c.price,
      Sizes: c.sizes.join("; "),
      "Size prices": Object.entries(c.sizePrices).map(([s, p]) => `${s}=${p}`).join("; "),
      "Image URL": url,
      Details: c.details,
    });
  }
  const sizes = [];
  for (const v of converted.variants) {
    const url = await picture(folders, `V-${id}-${pictureSlug(v.name)}.jpg`);
    // A handle or passepartout close-up belongs on its card only, as on the old site.
    const show = converted.optionName === "Size" ? "" : "No";
    if (url) sizes.push({ "CFS product ID": id, "Size ID": v.id, "Image URL": url, "Show in gallery": show });
    else missing.push(v.name);
  }
  return { groups, choices, sizes, missing };
}

/** Problems the app itself would report for this product. */
async function appProblems(id, converted, sheet) {
  if (!sheet.groups.length) return [];
  const read = await readWorkbook(await writeWorkbook(sheet.groups, sheet.choices, sheet.sizes));
  const checked = checkRows(read);
  const errors = [...read.errors, ...checked.errors].map((e) => e.message);
  if (errors.length || !checked.products.has(id)) return errors;
  const built = buildProduct(
    { cfsProductId: id, ...checked.products.get(id) },
    {
      productId: "gid://shopify/Product/1",
      title: names.get(id),
      ordinary: true,
      variants: converted.variants.map((v) => ({
        id: v.id,
        sku: `UD-${id}-${v.id}`,
        title: v.label,
        price: v.price,
        inventoryQuantity: 0,
        inventoryPolicy: "CONTINUE",
        inventoryItem: { tracked: true },
      })),
    },
  );
  if (!built.product) return built.errors.map((e) => e.message);
  const { ready, problems: found } = checkProduct(built.product);
  return ready ? [] : found;
}

const problems = [];
const warnings = [];
const shapes = {};
const batches = [{ rows: [], groups: [], choices: [], sizes: [], ids: [] }];
for (const [id, name] of names) {
  const fail = (reasons) => problems.push({ "CFS product ID": id, Product: name, Reason: [...new Set(reasons)].join("; ") });
  const handle = handleOf.get(id);
  if (!handle) {
    fail(["it is not in the Shopify export"]);
    continue;
  }
  const others = handles.get(handle).map((r) => /^UD-(\d+)/.exec(r["Variant SKU"])?.[1]).filter((p) => p && p !== id);
  if (others.length) {
    fail([`its Shopify product also holds CFS product ${[...new Set(others)].join(", ")}`]);
    continue;
  }
  const converted = convertProduct({
    id,
    attrs: attrs.get(id) ?? [],
    accessories: accessories.get(id) ?? [],
    prices: prices.get(id) ?? [],
    mode,
  });
  if (converted.problems.length) {
    fail(converted.problems);
    continue;
  }
  const sheet = await sheetRows(id, converted, foldersOf(handles.get(handle)));
  const found = await appProblems(id, converted, sheet);
  if (found.length) {
    fail(found);
    continue;
  }
  let batch = batches.at(-1);
  if (batch.ids.length >= PRODUCTS_PER_FILE || batch.sizes.length + sheet.sizes.length > MAX_SIZE_ROWS) {
    batch = { rows: [], groups: [], choices: [], sizes: [], ids: [] };
    batches.push(batch);
  }
  batch.ids.push(id);
  batch.rows.push(...productRows(id, converted));
  batch.groups.push(...sheet.groups);
  batch.choices.push(...sheet.choices);
  batch.sizes.push(...sheet.sizes);
  const shape = [converted.optionName, ...converted.groups.map((g) => (g.kind === "accessory" ? "add-ons" : g.name))];
  const key = [...new Set(shape)].join(" + ");
  shapes[key] = (shapes[key] ?? 0) + 1;
  warnings.push(...converted.warnings.map((w) => `${id}: ${w}`));
  if (sheet.missing.length) warnings.push(`${id}: no picture for ${sheet.missing.join(", ")}`);
}

let written = 0;
for (const [index, batch] of batches.entries()) {
  if (!batch.ids.length) continue;
  const n = String(index + 1).padStart(3, "0");
  writeFileSync(join(outDir, `products-${n}.csv`), toCsv(exportHeader, batch.rows));
  if (batch.groups.length)
    writeFileSync(join(outDir, `options-${n}.xlsx`), await writeWorkbook(batch.groups, batch.choices, batch.sizes));
  written += batch.ids.length;
}
for (const id of wanted ?? []) {
  if (!names.has(id)) problems.push({ "CFS product ID": id, Product: "", Reason: "it is not an active product" });
}
writeFileSync(join(outDir, "problems.csv"), toCsv(["CFS product ID", "Product", "Reason"], problems));
const summary = [
  `Prices: ${mode}`,
  `Products written: ${written}`,
  `Products left out: ${problems.length} (see problems.csv)`,
  "",
  "Product shapes:",
  ...Object.entries(shapes).map(([k, v]) => `  ${v}  ${k}`),
  "",
  "Warnings:",
  ...warnings,
].join("\n");
writeFileSync(join(outDir, "summary.txt"), summary);
console.log(summary);
if (problems.length) console.log(problems);
