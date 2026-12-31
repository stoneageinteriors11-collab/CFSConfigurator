import assert from "node:assert/strict";
import { test } from "node:test";
import { convertFroogle } from "../../app/convert/froogle.js";
import { csvParser } from "../../app/convert/csv.js";
import { froogleRows, pickFroogle } from "../../app/convert/froogle-pick.js";
import { buildProduct } from "../../app/import/build-product.js";
import { checkRows } from "../../app/import/check-rows.js";
import { readWorkbook } from "../../app/import/spreadsheet.server.js";
import { backupCsv, removeExtras } from "../../app/convert/froogle-remove.js";

const PHOTOS = "https://images.example/images2/Bedrooms/Wardrobe";
const product = (id) => ({ "Product Id": id, "Product Name": `Product ${id}`, "Thumb Image": `${PHOTOS}/main.jpg` });
const row = (id, choice, header, name, price, extra = {}) => ({
  "Product Id": id,
  iProAttrId: choice,
  headerTxt: header,
  Option: name,
  Price: price,
  CostPrice: "0.00",
  DisplayOrder: choice,
  steps: "1",
  iProAttrParentId: "0",
  ...extra,
});

const wardrobe = [
  row("500", "1", "Select Door", "2 Door", "899.99"),
  row("500", "2", "Select Door", "3 Door", "1359.99"),
  row("500", "3", "Select Accessories", "3 Drawers Unit", "249.99", { steps: "2", CostPrice: "122.00" }),
];
const shop = (entries) => async (id) => entries[id] ?? [];
const sold = (id, choice, price) => ({ sku: `UD-${id}-${choice}`, price });
const wardrobeShop = { 500: [sold("500", "1", "949.99"), sold("500", "2", "1429.99"), sold("500", "3", "259.99")] };

async function convert(variants, shopRows, ids = ["500"]) {
  const out = await convertFroogle(
    { products: ids.map(product), variants },
    { shopVariants: shop(shopRows), works: async () => true },
  );
  const sheet = out.files.length ? await readWorkbook(out.files[0].bytes) : null;
  return { ...out, sheet };
}

test("only products with a second heading are picked, so no product ID is typed", () => {
  const rows = [...wardrobe, row("600", "9", "Select Option", "A", "10.00")];
  assert.deepEqual(pickFroogle(rows).map((r) => r["Product Id"]), ["500", "500", "500"]);
});

test("accessories become add-ons at the shop's own price, on the product's own sizes", async () => {
  const { problems, files, written, sheet } = await convert(wardrobe, wardrobeShop);
  assert.deepEqual(problems, []);
  assert.equal(written, 1);
  assert.deepEqual(files.map((f) => f.name), ["options.xlsx"]);
  const read = checkRows(sheet);
  assert.deepEqual([...sheet.errors, ...read.errors], []);
  const data = read.products.get("500");
  assert.deepEqual(data.groups.map((g) => [g.name, g.required, g.kind, g.maxQuantity]), [["Accessories", false, "accessory", 5]]);
  assert.deepEqual(data.choices.map((c) => [c.label, c.cents ?? c.price, c.cfsId]).map((c) => [c[0], c[2]]), [["3 Drawers Unit", "3"]]);
  const built = buildProduct(
    { cfsProductId: "500", ...data },
    { id: "gid://shopify/Product/1", title: "T", variants: wardrobeShop[500].slice(0, 2).map((v, i) => ({ id: `v${i}`, sku: v.sku, title: "s", price: v.price })) },
  );
  assert.deepEqual(built.errors ?? [], []);
});

test("the sheet carries the shop price, cost price and picture links", async () => {
  const out = await convertFroogle(
    { products: [product("500")], variants: wardrobe },
    { shopVariants: shop(wardrobeShop), works: async () => true },
  );
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(out.files[0].bytes);
  const table = (name) => {
    const [head, ...rows] = book.getWorksheet(name).getSheetValues().filter(Boolean).map((r) => r.slice(1));
    return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
  };
  const [choice] = table("Choices");
  assert.deepEqual([choice["Price (£)"], choice["Cost price"], choice["Image URL"]], ["259.99", "122.00", `${PHOTOS}/V-500-3-Drawers-Unit.jpg`]);
  assert.deepEqual(table("Sizes").map((s) => s["Size ID"]), ["1", "2"]);
});

test("a free fabric stays free even when its shop variant has a full price, and never becomes the size", async () => {
  const set = [
    row("700", "1", "Select Seat Fabric", "Nabuk 11", "0.00"),
    row("700", "2", "Select Option", "160cm Table", "3389.99", { steps: "2" }),
  ];
  const { problems, sheet } = await convert(set, { 700: [sold("700", "1", "3389.99"), sold("700", "2", "3389.99")] }, ["700"]);
  assert.deepEqual(problems, []);
  const data = checkRows(sheet).products.get("700");
  assert.deepEqual(data.groups.map((g) => [g.name, g.required, g.kind]), [["Seat Fabric", true, "option"]]);
  assert.deepEqual(data.choices.map((c) => c.label), ["Nabuk 11"]);
});

test("choice variants still on the product are named, to be removed before importing", async () => {
  const { warnings } = await convert(wardrobe, wardrobeShop);
  assert.match(warnings.join("\n"), /500: remove these variants before importing.*3 Drawers Unit/);
});

test("a trial copy (99 before the ID) is converted instead of the live product, at the live prices", async () => {
  const copy = { 99500: [sold("99500", "1", "949.99"), sold("99500", "2", "1429.99")] };
  const { problems, warnings, sheet } = await convert(wardrobe, { ...wardrobeShop, ...copy });
  assert.deepEqual(problems, []);
  assert.deepEqual([...checkRows(sheet).products.keys()], ["99500"]);
  assert.match(warnings.join("\n"), /trial copy/);
  assert.doesNotMatch(warnings.join("\n"), /remove these variants|Froogle price/);
});

test("an accessory with no variant in the shop takes the Froogle price, and says so", async () => {
  const { warnings } = await convert(wardrobe, { 500: wardrobeShop[500].slice(0, 2) });
  assert.match(warnings.join("\n"), /3 Drawers Unit.*Froogle price/);
});

test("a product that is not in the shop is left out with the reason", async () => {
  const { problems, files } = await convert(wardrobe, {});
  assert.equal(files.length, 0);
  assert.match(problems[0].reason, /not in this shop/);
});

test("the file reader can feed the picker rows, and a file without a needed column is refused", () => {
  const picker = froogleRows({ label: "Froogle variant file", columns: ["Product Id", "Option"] });
  const parser = csvParser(picker.add);
  parser.write("Product Id,Option,Extra\n500,2 Door,x\n");
  parser.end();
  assert.deepEqual(picker.rows, [{ "Product Id": "500", Option: "2 Door", iDimensions: "" }]);
  assert.throws(() => froogleRows({ label: "Froogle variant file", columns: ["headerTxt"] }).add({}), /no "headerTxt" column/);
});

test("while a trial copy exists, the file holds only trial copies, so no live product is written", async () => {
  const two = [...wardrobe, row("700", "8", "Select Seat Fabric", "Nabuk 11", "0.00"), row("700", "9", "Select Option", "160cm Table", "3389.99")];
  const copy = { 99500: [sold("99500", "1", "949.99")] };
  const { written, warnings, sheet } = await convert(two, { ...wardrobeShop, ...copy, 700: [sold("700", "9", "3389.99")] }, ["500", "700"]);
  assert.equal(written, 1);
  assert.deepEqual([...checkRows(sheet).products.keys()], ["99500"]);
  assert.match(warnings.join("\n"), /1 product left out while trial copies exist/);
});

const variant = (id, choice, price, product = "gid://shopify/Product/1") => ({
  id: `gid://shopify/ProductVariant/${choice}`,
  sku: `UD-${id}-${choice}`,
  price,
  title: `Title ${choice}`,
  product: { id: product },
});
const fullShop = { 500: [variant("500", "1", "949.99"), variant("500", "2", "1429.99"), variant("500", "3", "259.99")] };

test("the variants that are really choices are listed for removal, and the sizes are not", async () => {
  const { removals } = await convert(wardrobe, fullShop);
  assert.deepEqual(removals, [
    {
      number: "500",
      name: "Product 500",
      productId: "gid://shopify/Product/1",
      variants: [{ id: "gid://shopify/ProductVariant/3", sku: "UD-500-3", title: "Title 3", price: "259.99" }],
    },
  ]);
});

test("a product already tidied has nothing to remove", async () => {
  const { removals } = await convert(wardrobe, { 500: fullShop[500].slice(0, 2) });
  assert.deepEqual(removals, []);
});

const removals = [
  { number: "500", name: "P", productId: "gid://shopify/Product/1", variants: [{ id: "v3" }, { id: "v4" }] },
  { number: "600", name: "Q", productId: "gid://shopify/Product/2", variants: [{ id: "v9" }] },
];

test("only confirmed variants that are on the removal list are deleted", async () => {
  const calls = [];
  const out = await removeExtras(removals, ["v3", "v9", "a-real-size"], async (product, ids) => calls.push([product, ids]));
  assert.deepEqual(calls, [["gid://shopify/Product/1", ["v3"]], ["gid://shopify/Product/2", ["v9"]]]);
  assert.deepEqual(out, { deleted: 2, failed: [] });
});

test("a product Shopify refuses is reported and the others still go", async () => {
  const out = await removeExtras(removals, ["v3", "v4", "v9"], async (product) => {
    if (product.endsWith("/1")) throw new Error("no access");
  });
  assert.deepEqual(out, { deleted: 1, failed: [{ name: "P", reason: "no access" }] });
});

test("the backup holds each variant's details, with quotes kept safe", () => {
  const csv = backupCsv([
    {
      id: "v3", sku: "UD-500-3", title: 'Unit "A", tall', price: "259.99", compareAtPrice: "300.00", barcodes: { nodes: [{ value: "123" }] },
      inventoryQuantity: 4, inventoryPolicy: "DENY", taxable: true,
      selectedOptions: [{ name: "Size", value: "Unit" }],
      inventoryItem: { unitCost: { amount: "122.0" }, measurement: { weight: { value: 5, unit: "KILOGRAMS" } } },
      media: { nodes: [{ preview: { image: { url: "https://cdn/x.jpg" } } }] },
      product: { handle: "wardrobe", title: "Wardrobe" },
    },
  ]);
  const [head, row] = csv.split("\r\n");
  assert.match(head, /^"Handle","Product","Variant ID","SKU","Variant"/);
  assert.equal(
    row,
    '"wardrobe","Wardrobe","v3","UD-500-3","Unit ""A"", tall","Size: Unit","259.99","300.00","122.0","123","4","DENY","true","5 KILOGRAMS","https://cdn/x.jpg"',
  );
});

test("extras on two products are listed against their own product", async () => {
  const two = [...fullShop[500], variant("500", "3", "259.99", "gid://shopify/Product/2")];
  two[3].id = "gid://shopify/ProductVariant/33";
  const { removals } = await convert(wardrobe, { 500: two });
  assert.deepEqual(removals.map((r) => [r.productId, r.variants.map((v) => v.id)]), [
    ["gid://shopify/Product/1", ["gid://shopify/ProductVariant/3"]],
    ["gid://shopify/Product/2", ["gid://shopify/ProductVariant/33"]],
  ]);
});
