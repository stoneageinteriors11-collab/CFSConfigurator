// New normal products from the Shopify export or the Froogle files (or both), with the gallery
// file: the collections and products files the Import page takes. A product that cannot be made is
// listed with the reason and left out.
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

/** The main picture and the gallery, or the other files' pictures where the gallery has no row. */
function pictures(gallery, fallback) {
  const listed = gallery
    ? [gallery["Main Image"], ...Array.from({ length: 19 }, (_, i) => gallery[`Gallery Image${i + 1}`])]
    : [];
  const urls = listed.some(Boolean) ? listed : fallback;
  return [...new Set(urls.map(link).filter(Boolean))];
}

const column = (row, key) => Object.entries(row).find(([name]) => COLUMN.exec(name)?.[1] === key)?.[1] ?? "";
const stock = (text) => (String(text ?? "").trim().toUpperCase() === "IN STOCK" ? "Yes" : "No");
const higher = (full, price) => (Number(full) > Number(price) ? full : "");
const firstAmount = (...values) => values.find((v) => Number(v) > 0) ?? "";
const pennies = (value) => (Number(value) > 0 ? Number(value).toFixed(2) : "");

function keep(entries, unknown) {
  const out = {};
  for (const [key, value] of entries) {
    if (!value) continue;
    if (typeOf(key) && cleanValue(typeOf(key), value)) out[key] = value;
    else unknown.add(key);
  }
  return out;
}

// The two codes have columns of their own.
const exportMetafields = (row, unknown) =>
  keep(
    Object.entries(row)
      .map(([name, value]) => [COLUMN.exec(name)?.[1], value])
      .filter(([key]) => key && key !== "cfssku" && key !== "product_code"),
    unknown,
  );

// Metafield: the Froogle product file column that holds it.
const FROOGLE_FIELDS = {
  iproductid: "Product Id", assembly: "Assembly", assembly_required: "assemblyYesNo", dimension_1: "Dimension",
  width: "Width_1", width_1: "Width_1", depth_1: "Depth_1", height: "Height_1", height_1: "Height_1", finish: "Finish",
  finish0: "Finish", material: "Material", material0: "Filter Material Finish", filter_material_finish: "Filter Material Finish",
  material2: "material2", color: "Filter Color", filt_color: "Filter Color", color_group: "colorGroup", shape: "Shape",
  seat: "Seat", seat_type: "Seat Type", seatheight: "seatHeight", seatingdepth: "seatingDepth", style: "Style",
  features: "Features", type: "Type", inoutstock: "inOutStock", stock_status: "inOutStock", vnotificationtitle: "Delivery Time",
  duedate: "DueDate", volume_cbm: "volumeVal", weightval: "weightVal", condition: "itemCondition", display_order: "iDispOrder",
  on_water_stock: "OnWater",
};

/** From the Shopify export, with the Froogle files' codes and cost where they are given too. */
function fromExport(id, { info, rows, choices }, unknown) {
  const own = rows.filter((r) => skuProductId(r["Variant SKU"]) === id);
  const head = own.find((r) => r.Title) ?? rows.find((r) => r.Title);
  if (!head) return { reason: "its page in the Shopify export has no title" };
  const sized = own.length > 1;
  const code = info?.["Product Code"] || column(head, "product_code");
  const madeToOrder = stock(info?.inOutStock ?? column(head, "inoutstock"));

  const variants = [];
  for (const [at, row] of own.entries()) {
    const sizeId = row["Variant SKU"].split("-")[2] ?? String(at + 1);
    const size = choices.find((c) => c.iProAttrId === sizeId);
    const values = [row["Option1 Value"], row["Option2 Value"], row["Option3 Value"]];
    const name = (size?.Option || values.filter((v) => v && !/^default( title)?$/i.test(v)).join(" ")).trim();
    if (sized && !name) return { reason: `size ${sizeId} has no name; add the Froogle variant file` };
    const grams = Number(row["Variant Grams"]);
    variants.push({
      "Product ID": id,
      "Size ID": sizeId,
      Name: sized ? name : "Default Title",
      Price: row["Variant Price"] ?? "",
      "Compare at price": higher(row["Variant Compare At Price"], row["Variant Price"]),
      "Cost price": firstAmount(size?.CostPrice, info?.["Cost Price"], row["Cost per item"]),
      Barcode: String(row["Variant Barcode"] ?? "").replace(/^'/, ""),
      "Weight (kg)": grams > 0 ? (grams / 1000).toFixed(2) : "",
      "Made to order": madeToOrder,
      "Picture link": "",
      SKU: row["Variant SKU"],
      // On a size, the export's MPN is that size's own code.
      "Variant code": size?.var_code || size?.vSKU || (sized && row["Google Shopping / MPN"]) || code,
    });
  }
  return {
    variants,
    sized,
    code,
    sku: info?.SKU || column(head, "cfssku"),
    metafields: exportMetafields(head, unknown),
    images: rows.filter((r) => r["Image Src"]).sort((a, b) => Number(a["Image Position"]) - Number(b["Image Position"])).map((r) => r["Image Src"]),
    product: {
      Title: head.Title,
      Description: cell(head["Body (HTML)"]),
      Brand: head.Vendor ?? "",
      "Product type": head.Type ?? "",
      Tags: String(head.Tags ?? "").split(",").map((t) => t.trim()).filter(Boolean).join("; "),
      "SEO title": head["SEO Title"] ?? "",
      "SEO description": head["SEO Description"] ?? "",
      Collections: head["Mapped Range Name"]?.trim() ?? "",
    },
  };
}

/** From the Froogle files alone. The sizes are the first priced heading that is not accessories. */
function fromFroogle(id, { info, choices }, unknown) {
  const heading = choices.find((c) => !/Accessories/i.test(c.headerTxt ?? "") && Number(c.Price) > 0);
  const sizes = heading ? choices.filter((c) => c.headerTxt === heading.headerTxt) : [];
  const sized = sizes.length > 1;
  const code = info["Product Code"] ?? "";
  const categories = String(info["Category Name"] ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  const variant = (sizeId, name, price, full, cost, sku, variantCode) => ({
    "Product ID": id,
    "Size ID": sizeId,
    Name: name,
    Price: price,
    "Compare at price": higher(full, price),
    "Cost price": cost,
    Barcode: info.GTIN ?? "",
    "Weight (kg)": "",
    "Made to order": stock(info.inOutStock),
    "Picture link": "",
    SKU: sku,
    "Variant code": variantCode,
  });
  return {
    variants: sized
      ? sizes.map((s) =>
          variant(s.iProAttrId, String(s.Option ?? "").trim(), pennies(s.DiscPrice) || pennies(s.Price), pennies(s.Price),
            firstAmount(s.CostPrice, info["Cost Price"]), `UD-${id}-${s.iProAttrId}`, s.var_code || s.vSKU || code))
      : [variant("1", "Default Title", pennies(info["Disc Price"]) || pennies(info["Sale Price"]), pennies(info["Sale Price"]),
          firstAmount(info["Cost Price"]), info["Shopify SKU"] || `UD-${id}`, code)],
    sized,
    code,
    sku: info.SKU ?? "",
    metafields: keep(Object.entries(FROOGLE_FIELDS).map(([key, name]) => [key, info[name] ?? ""]), unknown),
    images: [info["Thumb Image"]],
    product: {
      Title: info["Product Name"],
      Description: cell(info.tShortDesc || info.vShortDesc),
      Brand: info.Brand ?? "",
      "Product type": categories.at(-1) ?? "",
      Tags: categories.join("; "),
      "SEO title": "",
      "SEO description": "",
      Collections: info.Range?.trim() ?? "",
    },
  };
}

function build(id, { info, rows, choices, gallery }, unknown) {
  const inExport = rows.length > 0;
  const made = inExport ? fromExport(id, { info, rows, choices }, unknown) : fromFroogle(id, { info, choices }, unknown);
  if (made.reason) return made;
  return {
    variants: made.variants,
    product: {
      "Product ID": id,
      ...made.product,
      "Option name": made.sized ? "Size" : "Title",
      "CFS SKU": made.sku,
      "Product code": made.code,
      Metafields: JSON.stringify(made.metafields),
    },
    photos: pictures(gallery, made.images),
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
  const check = limited(works, 16);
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
    if (!rows.length && !info.has(id)) fail("it is not in the files");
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
