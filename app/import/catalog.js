// The Products, Variants and Collections sheets: checks their text and turns a product into
// what Shopify's productSet takes. No Shopify calls here.

import { productMetafields, variantCodeMetafield } from "./metafields.js";
import { parseSku } from "./sku.js";

const MONEY = /^\d+(\.\d{1,2})?$/;
const YES_NO = { "": true, yes: true, no: false };

// "-" clears a value on a product already in the shop; a new product has nothing to clear.
const given = (text) => (text === "-" ? "" : text);
const amount = (text) => text === "" || text === "-" || MONEY.test(text);
const list = (text) => [...new Set(String(text).split(";").map((t) => t.trim()).filter(Boolean))];
const money = (text) => (text ? Number(text).toFixed(2) : undefined);
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Plain text to HTML: a blank line starts a paragraph, a single new line breaks the line.
 * Text that is already HTML, as in an export, is kept as it is.
 */
export const toHtml = (text) =>
  /^\s*<[a-z!/]/i.test(text) ? String(text).trim() : String(text)
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escape(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

const isHttps = (url) => /^https:\/\/\S+$/i.test(url);

/** { key: value } from the "Metafields" cell; {} when blank, null when it is not that. */
function metafieldCell(text) {
  if (!text) return {};
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** Returns { products: Map id -> product, collections: [], errors }. */
export function checkCatalog({ products = [], variants = [], collections = [] }) {
  const errors = [];
  const fail = (sheet, row, message, product) =>
    errors.push({ sheet, row, message, ...(product ? { product } : {}) });

  const byId = new Map();
  for (const { row, values } of products) {
    const id = values["Product ID"];
    const bad = (message) => fail("Products", row, message, id);
    if (!/^\d+$/.test(id)) {
      bad('"Product ID" must be a number');
      continue;
    }
    if (byId.has(id)) {
      bad(`Product ${id} is listed twice`);
      continue;
    }
    const photos = list(values["Photo links"]);
    const metafields = metafieldCell(values.Metafields);
    if (!metafields) bad('"Metafields" could not be read');
    byId.set(id, {
      id,
      row,
      title: values.Title,
      description: values.Description,
      vendor: values.Brand,
      productType: values["Product type"],
      tags: list(values.Tags),
      optionName: given(values["Option name"]) || "Size",
      optionNameGiven: values["Option name"],
      photos,
      seoTitle: values["SEO title"],
      seoDescription: values["SEO description"],
      collections: list(values.Collections),
      code: values["CFS SKU"] ?? "",
      productCode: values["Product code"] ?? "",
      metafields: metafields ?? {},
      variants: [],
    });
  }

  for (const { row, values } of variants) {
    const id = values["Product ID"];
    const sizeId = values["Size ID"];
    const product = byId.get(id);
    const bad = (message) => fail("Variants", row, message, id);
    if (!product) {
      bad(`Product ${id} is not on the Products sheet`);
      continue;
    }
    if (!/^\d+$/.test(sizeId)) bad('"Size ID" must be a number');
    for (const column of ["Price", "Compare at price", "Cost price", "Weight (kg)"])
      if (!amount(values[column])) bad(`"${column}" must be a number such as 199.99`);
    const answer = values["Made to order"].toLowerCase();
    const madeToOrder = YES_NO[answer];
    if (madeToOrder === undefined) bad('"Made to order" must be Yes, No or blank');
    if (product.variants.some((v) => v.sizeId === sizeId)) bad(`Size ${sizeId} is listed twice`);
    if (values.SKU && !parseSku(values.SKU)) bad('"SKU" must look like UD-123-456 or CFSBRAND-0001-0001');
    if (values.SKU && product.variants.some((v) => v.sku === values.SKU)) bad(`SKU ${values.SKU} is listed twice`);
    if (values.Name && product.variants.some((v) => v.name === values.Name)) bad(`The name "${values.Name}" is listed twice`);
    product.variants.push({
      sizeId,
      name: values.Name,
      // A SKU is only given where the variant is another CFS product's, such as another colour.
      sku: values.SKU || `UD-${id}-${sizeId}`,
      skuGiven: Boolean(values.SKU),
      price: values.Price,
      compareAt: values["Compare at price"],
      cost: values["Cost price"],
      barcode: values.Barcode,
      weight: values["Weight (kg)"],
      picture: values["Picture link"] ?? "",
      variantCode: values["Variant code"] ?? "",
      // null: the cell is blank, so an existing size keeps its setting.
      madeToOrder: answer ? madeToOrder : null,
      row,
    });
  }
  if ([...byId.values()].some((p) => p.variants.length > 250))
    fail("Variants", null, "A product can have at most 250 variants");

  const names = new Set();
  const good = [];
  for (const { row, values } of collections) {
    const name = values.Name;
    const bad = (message) => fail("Collections", row, message);
    if (!name) {
      bad('"Name" is empty');
      continue;
    }
    if (names.has(name.toLowerCase())) bad(`Collection "${name}" is listed twice`);
    names.add(name.toLowerCase());
    const picture = values["Picture link"];
    if (picture && !isHttps(picture)) bad("The picture link must start with https://");
    good.push({
      row,
      name,
      tag: values.Tag || name,
      description: values.Description,
      picture,
      seoTitle: values["SEO title"],
      seoDescription: values["SEO description"],
    });
  }
  return { products: byId, collections: good, errors };
}

const seo = (item) =>
  given(item.seoTitle) || given(item.seoDescription)
    ? { seo: { title: given(item.seoTitle) || undefined, description: given(item.seoDescription) || undefined } }
    : {};

/** "Color; Size" is two options; a variant's name then holds one value for each: "White / 160cm". */
const optionNames = (product) => product.optionName.split(";").map((n) => n.trim()).filter(Boolean);
const optionValues = (names, variant) => (names.length > 1 ? variant.name.split(" / ") : [variant.name]);

/** What a product or size needs before it can be created. Returns errors for the preview. */
export function newProductProblems(product) {
  const errors = [];
  const fail = (sheet, row, message) => errors.push({ sheet, row, message, product: product.id });
  if (!given(product.title)) fail("Products", product.row, '"Title" is empty');
  for (const url of product.photos.filter((u) => u !== "-" && !isHttps(u)))
    fail("Products", product.row, `Photo link "${url}" must start with https://`);
  if (!product.variants.length) fail("Products", product.row, "A new product needs at least one row on the Variants sheet");
  const names = optionNames(product);
  for (const v of product.variants) {
    if (!given(v.name)) fail("Variants", v.row, '"Name" is empty');
    else if (optionValues(names, v).length !== names.length)
      fail("Variants", v.row, `"Name" needs a value for each of ${names.join(" and ")}, separated by " / "`);
    if (!given(v.price)) fail("Variants", v.row, '"Price" is empty');
    if (given(v.picture ?? "") && !isHttps(v.picture)) fail("Variants", v.row, "The picture link must start with https://");
  }
  return errors;
}

/** The CFS product code, which the product stock file names products by. */
export const codeMetafield = (value) => ({ namespace: "custom", key: "cfssku", type: "single_line_text_field", value });

/** The productSet input of a new product. collectionTags: the tags its collections take it by. */
export function productInput(product, collectionTags = [], collectionIds = []) {
  const picture = (url) => ({ originalSource: url, contentType: "IMAGE" });
  const links = [...product.photos, ...product.variants.map((v) => v.picture ?? "")].filter(given);
  const names = optionNames(product);
  const valuesOf = (v) => optionValues(names, v);
  const metafields = [
    ...(given(product.code ?? "") ? [codeMetafield(product.code)] : []),
    ...productMetafields(product),
  ];
  return {
    title: product.title,
    descriptionHtml: toHtml(given(product.description)),
    vendor: given(product.vendor) || undefined,
    productType: given(product.productType) || undefined,
    tags: [...new Set([...product.tags.filter(given), ...collectionTags])],
    status: "DRAFT",
    collections: collectionIds.length ? collectionIds : undefined,
    ...seo(product),
    metafields: metafields.length ? metafields : undefined,
    productOptions: names.map((name, at) => ({
      name,
      values: [...new Set(product.variants.map((v) => valuesOf(v)[at]))].map((value) => ({ name: value })),
    })),
    variants: product.variants.map((v) => ({
      optionValues: names.map((optionName, at) => ({ optionName, name: valuesOf(v)[at] })),
      sku: v.sku,
      price: money(v.price),
      compareAtPrice: money(given(v.compareAt)),
      barcodes: given(v.barcode) ? [{ value: v.barcode }] : undefined,
      file: given(v.picture ?? "") ? picture(v.picture) : undefined,
      inventoryPolicy: v.madeToOrder === false ? "DENY" : "CONTINUE",
      metafields: given(v.variantCode ?? "") ? [variantCodeMetafield(v.variantCode)] : undefined,
      inventoryItem: {
        tracked: true,
        cost: money(given(v.cost)),
        measurement: given(v.weight) ? { weight: { unit: "KILOGRAMS", value: Number(v.weight) } } : undefined,
      },
    })),
    files: [...new Set(links)].map(picture),
  };
}

/** The collectionCreate input of an automatic collection: every product with the tag is in it. */
export function collectionInput(collection) {
  const tagged = { matchType: "ALL", relation: "TAGGED_WITH", values: [collection.tag] };
  return {
    title: collection.name,
    descriptionHtml: collection.description ? toHtml(collection.description) : undefined,
    image: collection.picture ? { src: collection.picture, altText: collection.name } : undefined,
    sources: [{ source: { title: collection.name, inclusion: { matchType: "ALL", conditions: [{ productTag: tagged }] } } }],
    ...seo(collection),
  };
}

/** The product as loadConfigurableProduct would read it once created, for checking its options. */
export const asShopifyProduct = (product) => ({
  productId: `new:${product.id}`,
  title: product.title,
  handle: "",
  imageUrl: null,
  optionName: product.optionName,
  ordinary: true,
  variants: product.variants.map((v) => ({
    id: `new:${product.id}:${v.sizeId}`,
    sku: v.sku,
    title: v.name,
    price: money(v.price),
    inventoryQuantity: 0,
    inventoryPolicy: v.madeToOrder === false ? "DENY" : "CONTINUE",
    inventoryItem: { tracked: true },
  })),
});
