// New normal products from the two Froogle files, the Shopify export and the gallery file: the
// collections and products files the Import page takes. A product that cannot be made is listed
// with the reason and left out.
import { checkCatalog, newProductProblems } from "../import/catalog.js";
import { cleanValue, typeOf } from "../import/metafields.js";
import { readWorkbook, writeWorkbook } from "../import/spreadsheet.server.js";
import { newRowsFor, skuProductId } from "./new-products-pick.js";

const MAX_CELL = 32000;
const COLUMN = /\(product\.metafields\.custom\.([\w-]+)\)$/;
const OPTIONS_STEP = "made with its sizes only; now use “Options for products already in the shop” for its other choices";

const link = (url) => String(url ?? "").trim().replace(/ /g, "%20");
const cell = (text) => (String(text ?? "").length > MAX_CELL ? "" : (text ?? ""));
const groupBy = (rows, key) => {
  const map = new Map();
  for (const row of rows) map.set(key(row), [...(map.get(key(row)) ?? []), row]);
  return map;
};

/** At most `size` checks at once. */
function limited(work, size) {
  let running = 0;
  const waiting = [];
  const next = () => {
    if (running >= size || !waiting.length) return;
    running += 1;
    const { url, resolve } = waiting.shift();
    work(url)
      .then(resolve, () => resolve(false))
      .finally(() => {
        running -= 1;
        next();
      });
  };
  return (url) =>
    new Promise((resolve) => {
      waiting.push({ url, resolve });
      next();
    });
}

/** The main picture and the gallery, or the export's pictures where the gallery has no row. */
function pictures(gallery, rows) {
  const listed = gallery
    ? [gallery["Main Image"], ...Array.from({ length: 19 }, (_, i) => gallery[`Gallery Image${i + 1}`])]
    : [];
  const exported = rows
    .filter((r) => r["Image Src"])
    .sort((a, b) => Number(a["Image Position"]) - Number(b["Image Position"]))
    .map((r) => r["Image Src"]);
  const urls = listed.some(Boolean) ? listed : exported;
  return [...new Set(urls.map(link).filter(Boolean))];
}

function metafieldsOf(row, unknown) {
  const out = {};
  for (const [column, value] of Object.entries(row)) {
    const key = COLUMN.exec(column)?.[1];
    // The two codes come from the Froogle file.
    if (!key || key === "cfssku" || key === "product_code" || !value) continue;
    if (!typeOf(key)) unknown.add(key);
    else if (cleanValue(typeOf(key), value)) out[key] = value;
    else unknown.add(key);
  }
  return out;
}

function build(id, { info, rows, choices, gallery }, unknown) {
  const own = rows.filter((r) => skuProductId(r["Variant SKU"]) === id);
  const head = own.find((r) => r.Title) ?? rows.find((r) => r.Title);
  if (!head) return { reason: "its page in the Shopify export has no title" };
  const sized = own.length > 1;
  const madeToOrder = String(info.inOutStock ?? "").trim().toUpperCase() === "IN STOCK" ? "Yes" : "No";
  const code = info["Product Code"] ?? "";

  const variants = [];
  for (const [at, row] of own.entries()) {
    const sizeId = row["Variant SKU"].split("-")[2] ?? String(at + 1);
    const size = choices.find((c) => c.iProAttrId === sizeId);
    if (sized && !size?.Option) return { reason: `size ${sizeId} has no name in the Froogle variant file` };
    const grams = Number(row["Variant Grams"]);
    variants.push({
      "Product ID": id,
      "Size ID": sizeId,
      Name: sized ? size.Option.trim() : "Default Title",
      Price: row["Variant Price"] ?? "",
      "Compare at price": Number(row["Variant Compare At Price"]) > Number(row["Variant Price"]) ? row["Variant Compare At Price"] : "",
      "Cost price": [size?.CostPrice, info["Cost Price"]].find((v) => Number(v) > 0) ?? "",
      Barcode: String(row["Variant Barcode"] ?? "").replace(/^'/, ""),
      "Weight (kg)": grams > 0 ? (grams / 1000).toFixed(2) : "",
      "Made to order": madeToOrder,
      "Picture link": "",
      SKU: row["Variant SKU"],
      "Variant code": size?.var_code || size?.vSKU || code,
    });
  }

  return {
    variants,
    product: {
      "Product ID": id,
      Title: head.Title,
      Description: cell(head["Body (HTML)"]),
      Brand: head.Vendor ?? "",
      "Product type": head.Type ?? "",
      Tags: String(head.Tags ?? "").split(",").map((t) => t.trim()).filter(Boolean).join("; "),
      "Option name": sized ? "Size" : "Title",
      "SEO title": head["SEO Title"] ?? "",
      "SEO description": head["SEO Description"] ?? "",
      Collections: head["Mapped Range Name"]?.trim() ?? "",
      "CFS SKU": info.SKU ?? "",
      "Product code": code,
      Metafields: JSON.stringify(metafieldsOf(head, unknown)),
    },
    photos: pictures(gallery, rows),
    options: new Set(choices.map((c) => c.headerTxt)).size > 1,
  };
}

/**
 * data: { ids, products, variants, shopify, gallery, skipCollections } (rows as picked).
 * works(url) resolves true when a picture link loads.
 * Returns { files: [{ name, bytes }], written, problems, warnings, collections, keys }, keys being
 * the metafields the products fill.
 */
export async function buildNewProducts(data, { works }) {
  const check = limited(works, 8);
  const info = new Map(data.products.map((r) => [r["Product Id"], r]));
  const choices = groupBy(data.variants, (r) => r["Product Id"]);
  const gallery = new Map(data.gallery.map((r) => [r.iProductId, r]));
  const problems = [];
  const warnings = [];
  const unknown = new Set();
  const built = [];

  for (const id of data.ids) {
    const fail = (reason) => problems.push({ id, name: info.get(id)?.["Product Name"] ?? "", reason });
    const rows = newRowsFor(data, [id]).shopify;
    if (!rows.length) fail("it is not in the Shopify export");
    else if (!info.has(id)) fail("it is not in the Froogle product file");
    else {
      const one = build(id, { info: info.get(id), rows, choices: choices.get(id) ?? [], gallery: gallery.get(id) }, unknown);
      if (one.reason) fail(one.reason);
      else built.push({ id, ...one });
    }
  }

  await Promise.all(
    built.map(async (one) => {
      const loads = await Promise.all(one.photos.map(check));
      const bad = one.photos.filter((_, i) => !loads[i]);
      if (bad.length) warnings.push(`${one.id}: picture left out, it does not load: ${bad.join(", ")}`);
      one.product["Photo links"] = cell(one.photos.filter((_, i) => loads[i]).join("; "));
    }),
  );

  const catalog = checkCatalog(
    await readWorkbook(
      await writeWorkbook([], [], [], { products: built.map((b) => b.product), variants: built.flatMap((b) => b.variants) }),
    ),
  );
  const good = built.filter((one) => {
    const errors = [
      ...catalog.errors.filter((e) => e.product === one.id),
      ...newProductProblems(catalog.products.get(one.id)),
    ];
    if (errors.length) problems.push({ id: one.id, name: one.product.Title, reason: [...new Set(errors.map((e) => e.message))].join("; ") });
    return !errors.length;
  });

  for (const one of good.filter((b) => b.options)) warnings.push(`${one.id}: ${OPTIONS_STEP}`);
  if (unknown.size) warnings.push(`Not copied, the app cannot hold these fields or values: ${[...unknown].join(", ")}`);

  const files = [];
  const skip = new Set(data.skipCollections ?? []);
  const collections = [...new Set(good.map((b) => b.product.Collections).filter((n) => n && !skip.has(n)))];
  if (collections.length)
    files.push({ name: "1-collections.xlsx", bytes: await writeWorkbook([], [], [], { collections: collections.map((Name) => ({ Name })) }) });
  if (good.length)
    files.push({
      name: "2-products.xlsx",
      bytes: await writeWorkbook([], [], [], { products: good.map((b) => b.product), variants: good.flatMap((b) => b.variants) }),
    });
  const keys = [...new Set(good.flatMap((b) => ["cfssku", "product_code", ...Object.keys(JSON.parse(b.product.Metafields))]))];
  return { files, written: good.length, problems, warnings, collections, keys };
}
