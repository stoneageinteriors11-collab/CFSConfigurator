// Which rows and columns of the four files are needed to upload new products. Used in the browser,
// so it imports nothing from the server.

// columns: what a file must have. is: what tells it apart from the others.
export const NEW_FILES = [
  { key: "products", label: "Froogle product file", id: "Product Id", columns: ["Product Id", "Product Name"], is: ["Product Id", "Product Name"] },
  { key: "variants", label: "Froogle variant file", id: "Product Id", columns: ["Product Id", "iProAttrId", "Option"], is: ["Product Id", "iProAttrId"] },
  { key: "shopify", label: "Shopify product export", columns: ["Handle", "Title", "Variant SKU", "Variant Price"], is: ["Handle", "Variant SKU"] },
  { key: "gallery", label: "Gallery file", id: "iProductId", columns: ["iProductId", "Main Image"], is: ["iProductId", "Main Image"] },
];

/** Which of the files this header row belongs to, or undefined. */
export const fileKind = (header) => NEW_FILES.find((f) => f.is.every((column) => header.includes(column)))?.key;

const PRODUCT_COLUMNS = [
  "Product Id", "Product Name", "Brand", "Range", "SKU", "Shopify SKU", "Product Code", "Cost Price", "Sale Price", "Disc Price",
  "Category Name", "GTIN", "Status", "inOutStock", "tShortDesc", "vShortDesc", "Thumb Image",
  // These fill metafields.
  "Assembly", "assemblyYesNo", "Dimension", "Width_1", "Depth_1", "Height_1", "Finish", "Material", "Filter Material Finish",
  "Filter Color", "Shape", "Seat", "Seat Type", "Style", "Features", "Type", "Delivery Time", "DueDate", "colorGroup",
  "material2", "seatHeight", "seatingDepth", "volumeVal", "weightVal", "itemCondition", "iDispOrder", "OnWater",
];
const VARIANT_COLUMNS = ["Product Id", "iProAttrId", "headerTxt", "Option", "Price", "DiscPrice", "CostPrice", "var_code", "vSKU"];

const EXPORT_COLUMNS = [
  "Handle", "Title", "Body (HTML)", "Vendor", "Type", "Tags", "Variant SKU", "Variant Price", "Variant Compare At Price",
  "Variant Barcode", "Variant Grams", "Image Src", "Image Position", "SEO Title", "SEO Description", "Mapped Range Name", "Option1 Value",
  "Option2 Value", "Option3 Value", "Cost per item", "Google Shopping / MPN",
];
const METAFIELD = /\(product\.metafields\.custom\.[\w-]+\)$/;

export const skuProductId = (sku) => /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-\d+)?$/.exec(sku ?? "")?.[1];

const wanted = {
  products: (name) => PRODUCT_COLUMNS.includes(name),
  variants: (name) => VARIANT_COLUMNS.includes(name),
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
        names = Object.keys(row).filter(wanted[key]);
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

/** The active products of the Froogle product file. */
export const activeIds = (rows) => rows.filter((r) => (r.Status ?? "Active") === "Active").map((r) => r["Product Id"]);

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
