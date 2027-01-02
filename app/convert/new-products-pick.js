// Which rows and columns of the four files are needed to upload new products. Used in the browser,
// so it imports nothing from the server.

export const NEW_FILES = [
  { key: "products", label: "Froogle product file", id: "Product Id", columns: ["Product Id", "Product Name", "SKU", "Product Code", "Cost Price", "inOutStock"] },
  { key: "variants", label: "Froogle variant file", id: "Product Id", columns: ["Product Id", "iProAttrId", "headerTxt", "Option", "CostPrice", "var_code", "vSKU"] },
  { key: "shopify", label: "Shopify product export", columns: ["Handle", "Title", "Variant SKU", "Variant Price"] },
  { key: "gallery", label: "Gallery file", id: "iProductId", columns: ["iProductId", "Main Image"] },
];

const EXPORT_COLUMNS = [
  "Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Variant SKU", "Variant Price", "Variant Compare At Price",
  "Variant Barcode", "Variant Grams", "Image Src", "Image Position", "SEO Title", "SEO Description", "Mapped Range Name", "Option1 Value",
];
const METAFIELD = /\(product\.metafields\.custom\.[\w-]+\)$/;

export const skuProductId = (sku) => /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-\d+)?$/.exec(sku ?? "")?.[1];

const wanted = {
  shopify: (name) => EXPORT_COLUMNS.includes(name) || METAFIELD.test(name),
  gallery: (name) => name === "iProductId" || name === "Main Image" || /^Gallery Image\d+$/.test(name),
};

/**
 * add(row) for every row of a file; rows holds what is kept. ids: the product IDs to keep, or null
 * to keep every product.
 */
export function newRowPicker(key, ids) {
  const file = NEW_FILES.find((f) => f.key === key);
  const rows = [];
  const handles = new Set();
  let names = null;
  return {
    rows,
    add(row) {
      if (!names) {
        const missing = file.columns.filter((c) => !(c in row));
        if (missing.length) throw new Error(`${file.label}: this file has no "${missing[0]}" column`);
        names = Object.keys(row).filter(wanted[key] ?? ((name) => file.columns.includes(name)));
      }
      if (key === "shopify") {
        // A product's photo rows carry only its handle, after the first row with its SKU.
        const id = skuProductId(row["Variant SKU"]);
        if (id && (!ids || ids.has(id))) handles.add(row.Handle);
        if (!handles.has(row.Handle)) return;
      } else if (ids && !ids.has(row[file.id])) return;
      // Empty cells are left out: the export has hundreds of columns.
      rows.push(Object.fromEntries(names.filter((name) => row[name]).map((name) => [name, row[name]])));
    },
  };
}

/** The product IDs the export holds, in its order. */
export const exportIds = (rows) => [...new Set(rows.map((r) => skuProductId(r["Variant SKU"])).filter(Boolean))];

/** The rows of one batch of products. */
export function newRowsFor(data, ids) {
  const chosen = new Set(ids);
  const handles = new Set(data.shopify.filter((r) => chosen.has(skuProductId(r["Variant SKU"]))).map((r) => r.Handle));
  const byKey = (key) => data[key].filter((r) => chosen.has(r[NEW_FILES.find((f) => f.key === key).id]));
  return {
    ids,
    products: byKey("products"),
    variants: byKey("variants"),
    gallery: byKey("gallery"),
    shopify: data.shopify.filter((r) => handles.has(r.Handle)),
  };
}
