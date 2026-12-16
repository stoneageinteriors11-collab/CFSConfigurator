// Which CFS files the converter takes, and which of their rows and columns it needs. The browser
// reads the files and sends the app only these.

export const FILES = [
  { key: "products", label: "products.csv", columns: ["iProductId", "vProductName", "eStatus"], keep: ["vSKU"], id: "iProductId" },
  {
    key: "attrs",
    label: "product_attributes.csv",
    columns: ["iProductId", "iProAttrId", "headerTxt", "vOptions", "fPrice", "iProAttrParentId", "steps", "iDispOrder", "iDimensions"],
    id: "iProductId",
  },
  {
    key: "accessories",
    label: "accessories.csv",
    columns: ["iProductId", "iProAttrId", "iFlag", "accessDesc", "accessOption", "accessPrice", "accessImg", "accessDim", "insideColor", "iDisplayOrder"],
    id: "iProductId",
  },
  { key: "prices", label: "Froogle variant file (for the sale price)", columns: ["Product Id", "Price", "DiscPrice"], id: "Product Id" },
  {
    key: "shopify",
    label: "Shopify product export (titles, text, photos)",
    columns: ["Handle", "Variant SKU"],
    keep: ["Title", "Body (HTML)", "Vendor", "Type", "Tags", "Image Src", "Image Position", "SEO Title", "SEO Description", "Mapped Range Name",
      "Option1 Name", "Option2 Name", "Option3 Name", "Option1 Value", "Option2 Value", "Option3 Value", "Variant Price", "Variant Compare At Price", "Variant Image"],
  },
  { key: "ranges", label: "Ranges export (optional, for collections)", columns: ["vTitle", "vImage"], keep: ["iBrandId", "eStatus", "tDescription"], optional: true },
];

const skuId = (sku) => /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-\d+)?$/.exec(sku ?? "")?.[1];

/** The picked rows of one group of products, for converting a long list a part at a time. */
export function rowsFor(data, ids) {
  const chosen = new Set(ids);
  const handles = new Set(data.shopify.filter((r) => chosen.has(skuId(r["Variant SKU"]))).map((r) => r.Handle));
  const byKey = (key) => data[key].filter((r) => chosen.has(r[FILES.find((f) => f.key === key).id]));
  return {
    ...data,
    ids,
    products: byKey("products"),
    attrs: byKey("attrs"),
    accessories: byKey("accessories"),
    prices: byKey("prices"),
    shopify: data.shopify.filter((r) => handles.has(r.Handle)),
  };
}

/**
 * add(row) for every row of a file; rows holds what is kept. ids: the chosen product IDs.
 * titles: the range names of the chosen products (ranges file only).
 */
export function rowPicker(key, { ids, titles }) {
  const file = FILES.find((f) => f.key === key);
  const wanted = [...file.columns, ...(file.keep ?? [])];
  const handles = new Set();
  const rows = [];
  const keep = (row) => rows.push(Object.fromEntries(wanted.map((c) => [c, row[c] ?? ""])));
  let checked = false;
  return {
    rows,
    add(row) {
      if (!checked) {
        const missing = file.columns.filter((c) => !(c in row));
        if (missing.length) throw new Error(`${file.label}: this file has no "${missing[0]}" column`);
        checked = true;
      }
      if (key === "shopify") {
        // A product's photo rows carry only its handle, after the first row with its SKU.
        if (ids.has(skuId(row["Variant SKU"]))) handles.add(row.Handle);
        if (handles.has(row.Handle)) keep(row);
      } else if (key === "ranges") {
        if (titles.has(row.vTitle)) keep(row);
      } else if (ids.has(row[file.id])) keep(row);
    },
  };
}
