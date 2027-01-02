import assert from "node:assert/strict";
import { test } from "node:test";
import { buildNewProducts } from "../../app/convert/new-products.js";
import { checkCatalog, newProductProblems, productInput } from "../../app/import/catalog.js";
import { readWorkbook } from "../../app/import/spreadsheet.server.js";

const shop = (more) => ({
  Handle: "", Title: "", "Body (HTML)": "", Vendor: "", Type: "", Tags: "", "Variant SKU": "", "Variant Price": "",
  "Variant Compare At Price": "", "Variant Barcode": "", "Variant Grams": "", "Image Src": "", "Image Position": "",
  "SEO Title": "", "SEO Description": "", "Mapped Range Name": "", "Option1 Value": "", ...more,
});

const data = {
  ids: ["5", "6", "9"],
  products: [
    { "Product Id": "5", "Product Name": "Oak Set", SKU: "CFSMR-1", "Product Code": "WIN-1", "Cost Price": "40.00", inOutStock: "OUT OF STOCK" },
    { "Product Id": "6", "Product Name": "Table", SKU: "CFSMR-2", "Product Code": "SIC-1", "Cost Price": "50.00", inOutStock: "IN STOCK" },
  ],
  variants: [
    { "Product Id": "6", iProAttrId: "61", headerTxt: "Select Option", Option: "210cm", CostPrice: "60.00", DisplayOrder: "1", var_code: "SIC-210", vSKU: "" },
    { "Product Id": "6", iProAttrId: "62", headerTxt: "Select Option", Option: "240cm", CostPrice: "70.00", DisplayOrder: "2", var_code: "SIC-240", vSKU: "" },
  ],
  shopify: [
    shop({ Handle: "oak", Title: "Oak Set", Vendor: "Maze", "Variant SKU": "UD-5", "Variant Price": "80.00", "Variant Compare At Price": "100.00", "Variant Barcode": "'505", "Image Src": "https://cdn.test/old.jpg", "Image Position": "1", "Mapped Range Name": "Maze Oak", "shape (product.metafields.custom.shape)": "Oval", "x (product.metafields.custom.mystery)": "y" }),
    shop({ Handle: "table", Title: "Table", "Variant SKU": "UD-6-61", "Variant Price": "90.00", "Image Src": "https://cdn.test/t.jpg", "Image Position": "1" }),
    shop({ Handle: "table", "Variant SKU": "UD-6-62", "Variant Price": "95.00" }),
  ],
  gallery: [{ iProductId: "5", "Main Image": "https://cdn.test/a b.jpg", "Gallery Image1": "https://cdn.test/gone.jpg", "Gallery Image2": "https://cdn.test/c.jpg" }],
};

test("makes collections and products with codes, metafields, stock rule and gallery", async () => {
  const out = await buildNewProducts(data, { works: async (url) => !url.includes("gone") });
  assert.deepEqual(out.problems, [{ id: "9", name: "", reason: "it is not in the files" }]);
  assert.deepEqual(out.files.map((f) => f.name), ["1-collections.xlsx", "2-products.xlsx"]);
  assert.deepEqual(out.collections, ["Maze Oak"]);
  const read = await readWorkbook(out.files[1].bytes);
  const catalog = checkCatalog(read);
  assert.deepEqual([...read.errors, ...catalog.errors], []);
  const set = catalog.products.get("5");
  assert.deepEqual(newProductProblems(set), []);
  assert.deepEqual(set.photos, ["https://cdn.test/a%20b.jpg", "https://cdn.test/c.jpg"]);
  const input = productInput(set);
  assert.deepEqual(input.metafields.map((m) => [m.key, m.value]), [["cfssku", "CFSMR-1"], ["product_code", "WIN-1"], ["shape", "Oval"]]);
  const [only] = input.variants;
  assert.deepEqual([only.sku, only.price, only.compareAtPrice, only.inventoryPolicy], ["UD-5", "80.00", "100.00", "DENY"]);
  assert.deepEqual([only.barcodes, only.inventoryItem.cost, only.metafields[0].value], [[{ value: "505" }], "40.00", "WIN-1"]);

  const table = productInput(catalog.products.get("6"));
  assert.deepEqual(table.variants.map((v) => [v.sku, v.optionValues[0].name, v.metafields[0].value, v.inventoryPolicy]), [
    ["UD-6-61", "210cm", "SIC-210", "CONTINUE"],
    ["UD-6-62", "240cm", "SIC-240", "CONTINUE"],
  ]);
  assert.ok(out.warnings.some((w) => w.includes("gone.jpg")));
  assert.ok(out.warnings.some((w) => w.includes("mystery")));
});

test("a size with no name, and a product with options, are reported", async () => {
  const noName = await buildNewProducts({ ...data, ids: ["6"], variants: [data.variants[0]] }, { works: async () => true });
  assert.match(noName.problems[0].reason, /no name/);
  const extra = { ...data.variants[0], iProAttrId: "63", headerTxt: "Accessories", Option: "Cover" };
  const options = await buildNewProducts({ ...data, ids: ["6"], variants: [...data.variants, extra] }, { works: async () => true });
  assert.ok(options.warnings.some((w) => w.startsWith("6: ") && w.includes("Options for products already in the shop")));
});

test("either source makes products on its own", async () => {
  const opened = async (more) => {
    const out = await buildNewProducts({ ...data, ...more }, { works: async () => true });
    assert.deepEqual(out.problems, []);
    const catalog = checkCatalog(await readWorkbook(out.files.at(-1).bytes));
    return [...catalog.products.values()].map((p) => productInput(p));
  };

  const froogle = {
    ids: ["5", "6"],
    shopify: [],
    gallery: [],
    products: [
      { "Product Id": "5", "Product Name": "Oak Set", "Shopify SKU": "UD-5", "Product Code": "WIN-1", "Sale Price": "100.00", "Disc Price": "80.00", Range: "Maze Oak", Shape: "Oval", "Thumb Image": "https://cdn.test/thumb.jpg" },
      { "Product Id": "6", "Product Name": "Table", "Product Code": "SIC-1" },
    ],
    variants: data.variants.map((v) => ({ ...v, Price: "100", DiscPrice: "84.999" })),
  };
  const [set, table] = await opened(froogle);
  assert.deepEqual([set.title, set.variants[0].sku, set.variants[0].price, set.variants[0].compareAtPrice], ["Oak Set", "UD-5", "80.00", "100.00"]);
  assert.deepEqual([set.files.length, set.metafields.map((m) => m.key)], [1, ["product_code", "iproductid", "shape"]]);
  assert.deepEqual(table.variants.map((v) => [v.sku, v.price, v.metafields[0].value]), [["UD-6-61", "85.00", "SIC-210"], ["UD-6-62", "85.00", "SIC-240"]]);

  const code = "Product Code (product.metafields.custom.product_code)";
  const [only, sized] = await opened({
    ids: ["5", "6"],
    products: [],
    variants: [],
    shopify: [
      { ...data.shopify[0], [code]: "WIN-1" },
      { ...data.shopify[1], "Option1 Value": "Default", "Option2 Value": "210cm", "Google Shopping / MPN": "SIC-210" },
      { ...data.shopify[2], "Option1 Value": "Default", "Option2 Value": "240cm", "Google Shopping / MPN": "SIC-240" },
    ],
  });
  assert.equal(only.variants[0].metafields[0].value, "WIN-1");
  assert.deepEqual(sized.variants.map((v) => [v.optionValues[0].name, v.metafields[0].value]), [["210cm", "SIC-210"], ["240cm", "SIC-240"]]);
});
