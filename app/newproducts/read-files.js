// Reads the files the team uploads to CFS today: Product, Variant and Gallery (CSV text).
// Row numbers are the line in the file, the header being line 1.
import { readCsvRows } from "../import/stock-file.js";

const clean = (text) => String(text ?? "").replace(/^\uFEFF/, "");
const text = (value) => String(value ?? "").trim();
const isBlank = (row) => Object.values(row).every((v) => text(v) === "");

function parse(csv, required) {
  const rows = readCsvRows(clean(csv));
  const missing = required.filter((name) => !(name in (rows[0] ?? {})));
  return { rows, errors: missing.map((name) => `The file has no "${name}" column`) };
}

/** Product file -> { rows, errors }. */
export function readProductRows(csv) {
  const { rows: raw, errors } = parse(csv, ["iBrand Id", "Product Name", "Price"]);
  if (errors.length) return { rows: [], errors };
  const rows = [];
  raw.forEach((values, index) => {
    if (isBlank(values)) return;
    const row = index + 2;
    const brand = text(values["iBrand Id"]);
    if (!/^\d+$/.test(brand)) return errors.push(`Row ${row}: the brand ID "${brand}" is not a number`);
    if (!text(values["Product Name"])) return errors.push(`Row ${row}: the product has no name`);
    rows.push({
      row,
      brandId: Number(brand),
      productId: text(values["Product ID"] ?? values["Product Id"]),
      title: text(values["Product Name"]),
      sku: text(values.SKU),
      code: text(values["Product Code"]),
      price: text(values.Price),
      cost: text(values["Cost Price"]),
      thumb: text(values["Thumb Image"]),
      description: text(values.vShortDesc),
      type: text(values.Type),
      delivery: text(values["Delivery Time"]),
      extra: values,
    });
  });
  return { rows, errors };
}

/**
 * Rows under title rows. A block is a title row (text in Option, no ID, no price) and the rows under
 * it. Rows with no title row above make a block of their own, and a different product ID or SKU
 * starts a new block. A blank row ends a block.
 */
function readBlocks(csv, required, shape, what) {
  const { rows: raw, errors } = parse(csv, required);
  if (errors.length) return { blocks: [], errors };
  const blocks = [];
  let current = null;
  raw.forEach((values, index) => {
    const row = index + 2;
    if (isBlank(values)) return void (current = null);
    const product = text(values["iProduct Id"]);
    const name = text(values.Option);
    const price = text(values.Price);
    if (!product && !price) {
      current = { title: name, titleRow: row, titleRaw: values, rows: [] };
      return void blocks.push(current);
    }
    if (!current || (product && current.rows.length && current.rows[0].product && current.rows[0].product !== product)) {
      current = { title: "", titleRow: null, titleRaw: null, rows: [] };
      blocks.push(current);
    }
    if (!product && !current.titleRow) {
      errors.push(`Row ${row}: this ${what} has no product (no title row above it and no product ID or SKU)`);
      return;
    }
    current.rows.push({ row, product, name, price, cost: text(values.CostPrice), order: text(values.DisplayOrder), ...shape(values), raw: values });
  });
  return { blocks: blocks.filter((b) => b.rows.length || b.title), errors };
}

/** Variant file -> { blocks: [{ title, titleRow, rows }], errors }. */
export const readVariantRows = (csv) =>
  readBlocks(csv, ["iProduct Id", "Option", "Price"], (values) => ({ sku: text(values.vSKU) }), "size");

/** Type 2 file (ottoman, fabric and other choices) -> the same kind of blocks. */
export const readOptionRows = (csv) =>
  readBlocks(
    csv,
    ["iProduct Id", "Option", "Price", "headerTxt"],
    (values) => ({ group: text(values.headerTxt), step: text(values.steps), parents: text(values.iProAttrParentId), image: text(values.vImage_att) }),
    "choice",
  );

/** Gallery file -> { blocks: [{ rows: [{ row, product, image }] }], errors }, a blank row ending a block. */
export function readGalleryRows(csv) {
  const { rows: raw, errors } = parse(csv, ["ProductId", "Image"]);
  if (errors.length) return { blocks: [], errors };
  const blocks = [];
  let current = null;
  raw.forEach((values, index) => {
    if (isBlank(values)) return void (current = null);
    if (!current) {
      current = { rows: [] };
      blocks.push(current);
    }
    current.rows.push({ row: index + 2, product: text(values.ProductId), image: text(values.Image), raw: values });
  });
  return { blocks, errors };
}
