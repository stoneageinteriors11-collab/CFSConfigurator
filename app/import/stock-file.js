// Turns the CFS team's two stock files into the app's stock rows. No Shopify calls here.
//   Product stock: vSKU, Item Number, Next Available Date, inOutStock, OnHand, Delivery Time
//   Variant stock: iProAttrId, iProductId, vOnHand, vOnWater, vDueDate, vinOutStock, Delivery Time
import { csvParser } from "../convert/csv.js";

// Details saved beside the quantity, under the metafield names the shop already uses.
const PRODUCT_DETAILS = {
  "Delivery Time": ["delivery_time"],
  inOutStock: ["inoutstock", "stock_status"],
  "Next Available Date": ["next_available_date"],
};
const VARIANT_DETAILS = {
  "Delivery Time": ["delivery_time"],
  vinOutStock: ["inoutstock", "stock_status"],
  vDueDate: ["next_available_date"],
  vOnWater: ["on_water_stock"],
};

export const readCsvRows = (text) => {
  const rows = [];
  const parser = csvParser((row) => rows.push(row));
  parser.write(text);
  parser.end();
  return rows;
};

/** Returns { rows, errors }, or null when the columns are neither CFS file's. */
export function cfsStockRows(csv) {
  const columns = Object.keys(csv[0] ?? {});
  const byVariant = columns.includes("iProAttrId") && columns.includes("iProductId");
  if (!byVariant && !columns.includes("vSKU")) return null;
  const [quantityColumn, details] = byVariant ? ["vOnHand", VARIANT_DETAILS] : ["OnHand", PRODUCT_DETAILS];

  const rows = [];
  const errors = [];
  const seen = new Set();
  csv.forEach((values, index) => {
    const row = index + 2;
    const text = (name) => String(values[name] ?? "").trim();
    const fail = (message) => errors.push({ sheet: "Stock", row, message });
    const id = byVariant ? [text("iProductId"), text("iProAttrId")] : [text("vSKU")];
    if (id.some((part) => !part)) return fail(byVariant ? "The product or option ID is empty" : '"vSKU" is empty');
    const label = id.join("-");
    if (seen.has(label)) return fail(`${label} is listed twice`);
    seen.add(label);
    const quantity = text(quantityColumn);
    if (quantity && !/^\d{1,6}$/.test(quantity)) return fail(`"${quantityColumn}" must be a whole number, 0 or more`);
    const info = {};
    for (const [column, keys] of Object.entries(details))
      if (text(column)) for (const key of keys) info[key] = text(column);
    if (!quantity && !Object.keys(info).length) return undefined;
    return rows.push({
      row,
      label,
      ...(byVariant
        ? { skus: ["UD", "CFS", "CFS-TYPE"].map((prefix) => `${prefix}-${label}`) }
        : { productCode: id[0] }),
      quantity: quantity ? Number(quantity) : null,
      info,
    });
  });
  return { rows, errors };
}
