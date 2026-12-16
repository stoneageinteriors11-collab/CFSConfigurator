import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFiles } from "../../app/convert/build.js";
import { csvParser } from "../../app/convert/csv.js";
import { FILES, rowPicker } from "../../app/convert/pick.js";
import { checkCatalog, productInput } from "../../app/import/catalog.js";
import { readWorkbook } from "../../app/import/spreadsheet.server.js";

test("the parser reads quoted cells split anywhere between chunks", () => {
  const rows = [];
  const parser = csvParser((row) => rows.push(row));
  for (const chunk of ['\uFEFFa,b\r\n1,"x ', '""y""', '\nz"\r\n2,', ""]) parser.write(chunk);
  parser.end();
  assert.deepEqual(rows, [{ a: "1", b: 'x "y"\nz' }, { a: "2", b: "" }]);
});

test("only the rows of the chosen products are kept, image rows included", () => {
  const picked = rowPicker("shopify", { ids: new Set(["7"]) });
  for (const row of [
    { Handle: "a", "Variant SKU": "UD-7-1" },
    { Handle: "a", "Variant SKU": "", "Image Src": "u" },
    { Handle: "b", "Variant SKU": "UD-8-1" },
  ])
    picked.add(row);
  assert.equal(picked.rows.length, 2);
  assert.ok(FILES.some((f) => f.key === "attrs"));
});

const data = {
  ids: ["7", "8"],
  mode: "sale",
  products: [{ iProductId: "7", vProductName: "Oak Chest", eStatus: "Active" }],
  attrs: [
    { iProductId: "7", iProAttrId: "11", headerTxt: "Select Option", vOptions: "Small", fPrice: "100", iProAttrParentId: "0", steps: "1", iDispOrder: "1", iDimensions: "" },
    { iProductId: "7", iProAttrId: "12", headerTxt: "Select Color", vOptions: "Oak", fPrice: "0", iProAttrParentId: "11", steps: "0", iDispOrder: "1", iDimensions: "" },
  ],
  accessories: [],
  prices: [{ "Product Id": "7", Price: "100", DiscPrice: "80" }],
  shopify: [
    { Handle: "oak", Title: "Oak Chest", "Body (HTML)": "<p>Oak.</p>", Vendor: "Rauch", Type: "Chest", Tags: "Bedroom", "Variant SKU": "UD-7-11", "Image Src": "https://cdn.test/a b.jpg", "Image Position": "1", "Mapped Range Name": "Rauch Oslo" },
  ],
  ranges: [{ vTitle: "Rauch Oslo", vImage: "o.jpg", iBrandId: "6", eStatus: "Active", tDescription: "<p>Browse at CFS.</p>" }],
};

test("builds the three upload files the Import tabs read", async () => {
  const out = await buildFiles(data, { works: async () => true });
  assert.deepEqual(out.problems, [{ id: "8", name: "", reason: "it is not an active product" }]);
  assert.deepEqual(out.files.map((f) => f.name), ["1-collections.xlsx", "2-products.xlsx", "3-options.xlsx"]);
  const [collections, products, options] = await Promise.all(out.files.map((f) => readWorkbook(f.bytes)));
  const catalog = checkCatalog(products);
  assert.deepEqual([...collections.errors, ...products.errors, ...options.errors, ...catalog.errors], []);
  const product = catalog.products.get("7");
  assert.deepEqual([product.title, product.collections, product.photos], ["Oak Chest", ["Rauch Oslo"], ["https://cdn.test/a%20b.jpg"]]);
  assert.deepEqual([product.variants[0].price, product.variants[0].compareAt], ["80.00", "100.00"]);
  assert.equal(collections.collections[0].values.Description, "", "text naming CFS is not copied");
  assert.match(collections.collections[0].values["Picture link"], /images\/6\/3-o\.jpg$/);
  assert.equal(options.choices[0].values.Choice, "Oak");
});

test("a normal product keeps the other colours as variants, its own first, under their SKUs", async () => {
  const row = (sku, title, value) => ({ Handle: "oak", Title: title, Tags: "", "Variant SKU": sku, "Option1 Name": "Color", "Option1 Value": value, "Variant Price": "10.00" });
  const out = await buildFiles(
    { ...data, ids: ["7"], attrs: [], shopify: [row("UD-7-1", "Oak Chest", "Oak"), row("UD-9-1", "", "White")], ranges: [] },
    { works: async () => true },
  );
  assert.deepEqual(out.problems, []);
  const read = await readWorkbook(out.files[0].bytes);
  assert.deepEqual(read.variants.map((v) => [v.values.Name, v.values.SKU]), [["Oak", "UD-7-1"], ["White", "UD-9-1"]]);
});

test("colour and size become two options; a configurator product keeps only its own", async () => {
  const row = (sku, title, colour, size) => ({ Handle: "oak", Title: title, Tags: "", "Variant SKU": sku, "Option1 Name": "Color", "Option2 Name": "Size", "Option1 Value": colour, "Option2 Value": size, "Variant Price": "10.00" });
  const shopify = [row("UD-7-1", "Oak Table", "Oak", "160cm"), row("UD-9-2", "", "White", "160cm")];
  const normal = await buildFiles({ ...data, ids: ["7"], attrs: [], shopify, ranges: [] }, { works: async () => true });
  const product = checkCatalog(await readWorkbook(normal.files[0].bytes)).products.get("7");
  const input = productInput(product);
  assert.deepEqual(input.productOptions.map((o) => [o.name, o.values.map((v) => v.name)]), [["Color", ["Oak", "White"]], ["Size", ["160cm"]]]);
  assert.deepEqual(input.variants.map((v) => v.sku), ["UD-7-1", "UD-9-2"]);

  const configurator = await buildFiles({ ...data, ids: ["7"], shopify: [...data.shopify, row("UD-9-2", "", "White", "")].map((r) => ({ ...r, Handle: "oak" })) }, { works: async () => true });
  const read = await readWorkbook(configurator.files.find((f) => f.name.startsWith("2-")).bytes);
  assert.deepEqual(read.variants.map((v) => v.values.SKU), [""]);
});

test("unnamed handle choices become the Handle variants", async () => {
  const handle = (id, name) => ({ iProductId: "7", iProAttrId: id, headerTxt: "", vOptions: name, fPrice: "100", iProAttrParentId: "0", steps: "0", iDispOrder: "0", iDimensions: "" });
  const out = await buildFiles(
    { ...data, ids: ["7"], attrs: [handle("1", "Aluminium Handle"), handle("2", "Grey Handle")] },
    { works: async () => true },
  );
  assert.deepEqual(out.problems, []);
  const read = await readWorkbook(out.files[1].bytes);
  assert.equal(read.products[0].values["Option name"], "Handle");
});
