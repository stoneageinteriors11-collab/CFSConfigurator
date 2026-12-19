import assert from "node:assert/strict";
import { test } from "node:test";
import { filledFiles, prepare } from "../../app/newproducts/prepare.js";
import { readGalleryRows, readProductRows, readVariantRows } from "../../app/newproducts/read-files.js";

const brands = [{ brandId: 382, name: "MA Living" }];
const product = (title, extra = "") => `382,${title},100,50,${extra}`;
const files = ({ products, variants, gallery = "ProductId,Image\n" }) => ({
  products: readProductRows(`iBrand Id,Product Name,Price,Cost Price,SKU,Thumb Image\n${products}`).rows,
  variantBlocks: readVariantRows(`iProduct Id,Option,Price,DisplayOrder,CostPrice\n${variants}`).blocks,
  galleryBlocks: readGalleryRows(gallery).blocks,
});
const run = (input, over = {}) => {
  let id = 1286134;
  return prepare({ ...input, brands, takenSkus: [], highestByPrefix: {}, nextId: () => ++id, pictures: new Map(), ...over });
};
const two = files({
  products: `${product("Bed One", ",")}\n${product("Bed Two", ",")}\n`,
  variants: ",Bed One title,,,\n,Single,10,1,5\n,Double,20,2,8\n,,,,\n,Bed Two title,,,\n,Single,30,1,9\n",
});

test("new products get the next IDs and SKUs, and their sizes get variant SKUs", () => {
  const r = run(two, { highestByPrefix: { CFSMALIVING: 17 } });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.products.map((p) => [p.productId, p.sku]), [["1286135", "CFSMALIVING-0018"], ["1286136", "CFSMALIVING-0019"]]);
  assert.deepEqual(r.variants.map((v) => [v.productId, v.name, v.variantSku]), [
    ["1286135", "Single", "CFSMALIVING-0018-0001"],
    ["1286135", "Double", "CFSMALIVING-0018-0002"],
    ["1286136", "Single", "CFSMALIVING-0019-0001"],
  ]);
  assert.equal(r.pairings.every((p) => p.how === "by order"), true);
  assert.deepEqual(r.counts, { products: 2, variants: 3, pictures: 0, groups: 0, choices: 0 });
});

test("a typed SKU is kept and its variants follow it", () => {
  const r = run(files({ products: `${product("Bed One", "CFSMALIVING-001")}\n`, variants: ",x,,,\n,Single,10,1,5\n" }), { highestByPrefix: { CFSMALIVING: 17 } });
  assert.deepEqual(r.problems, []);
  assert.equal(r.products[0].sku, "CFSMALIVING-001");
  assert.equal(r.variants[0].variantSku, "CFSMALIVING-001-0001");
});

test("preparing the filled files again changes no number", () => {
  const first = run(two);
  const text = filledFiles(first);
  const again = run({
    products: readProductRows(text.products).rows,
    variantBlocks: readVariantRows(text.variants).blocks,
    galleryBlocks: readGalleryRows(text.gallery).blocks,
  });
  assert.deepEqual(again.problems, []);
  assert.deepEqual(again.products.map((p) => [p.productId, p.sku]), first.products.map((p) => [p.productId, p.sku]));
  assert.deepEqual(again.variants.map((v) => v.variantSku), first.variants.map((v) => v.variantSku));
  assert.equal(again.pairings.every((p) => p.how === "by ID"), true);
});

test("a title row equal to a SKU pairs with that product whatever the order", () => {
  const r = run(files({
    products: `${product("Bed One", "CFSA-001")}\n${product("Bed Two", "CFSA-002")}\n`,
    variants: ",CFSA-002,,,\n,Single,30,1,9\n,,,,\n,CFSA-001,,,\n,Single,10,1,5\n",
  }));
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.variants.map((v) => [v.title, v.price]), [["Bed Two", "30"], ["Bed One", "10"]]);
  assert.equal(r.pairings[0].how, "by title");
});

test("it refuses to guess when blocks and products differ in number", () => {
  const r = run(files({ products: `${product("Bed One", ",")}\n${product("Bed Two", ",")}\n`, variants: ",x,,,\n,Single,10,1,5\n" }));
  assert.match(r.problems.join("|"), /could not be paired/);
  assert.match(r.problems.join("|"), /Bed Two.*has no sizes/);
});

test("problems name the row", () => {
  const dup = run(files({ products: `${product("A", "CFSA-001")}\n${product("B", "CFSA-001")}\n`, variants: ",x,,,\n,S,1,1,1\n,,,,\n,y,,,\n,S,1,1,1\n" }));
  assert.match(dup.problems.join("|"), /CFSA-001.*rows 2 and 3/);
  assert.match(run(files({ products: `${product("A", "CFSA-001")}\n`, variants: ",x,,,\n,S,1,1,1\n" }), { takenSkus: ["CFSA-001"] }).problems.join("|"), /Row 2.*already used in the shop/);
  assert.match(run(two, { brands: [] }).problems.join("|"), /Row 2.*Brand 382 is not known/);
  const sizes = run(files({ products: `${product("A", ",")}\n`, variants: ",x,,,\n,Single,1,1,1\n,single,2,2,1\n" }));
  assert.match(sizes.problems.join("|"), /Row 4.*"single" is listed twice/);
  assert.match(run(files({ products: `${product("A", ",")}\n`, variants: ",x,,,\n,Single,abc,1,1\n" })).problems.join("|"), /Row 3.*price/);
});

test("pictures come from the gallery in order, after the thumb, and missing ones are named", () => {
  const input = files({
    products: "382,A,10,5,CFSA-001,thumb.jpg\n",
    variants: ",x,,,\n,S,1,1,1\n",
    gallery: "ProductId,Image\nCFSA-001,a-01.jpg\nCFSA-001,a-02.jpg\n",
  });
  const pictures = new Map([["thumb.jpg", "https://cdn/t.jpg"], ["a-01.jpg", "https://cdn/1.jpg"]]);
  const r = run(input, { pictures });
  assert.match(r.problems.join("|"), /a-02\.jpg.*not found in Shopify Files/);
  assert.equal(r.workbook.products[0]["Photo links"], "https://cdn/t.jpg;https://cdn/1.jpg");
  assert.equal(r.counts.pictures, 2);
});

test("the workbook rows match the importer's columns", () => {
  const r = run(two, { highestByPrefix: {} });
  const w = r.workbook;
  assert.deepEqual([w.products[0]["Product ID"], w.products[0].Title, w.products[0].Brand, w.products[0]["CFS SKU"], w.products[0]["Option name"]], ["1286135", "Bed One", "MA Living", "CFSMALIVING-0001", "Size"]);
  assert.deepEqual([w.variants[1]["Product ID"], w.variants[1]["Size ID"], w.variants[1].Name, w.variants[1].Price, w.variants[1]["Cost price"], w.variants[1].SKU], ["1286135", "2", "Double", "20.00", "8.00", "CFSMALIVING-0001-0002"]);
});

import { readOptionRows } from "../../app/newproducts/read-files.js";

const OPTION_HEAD = "iProduct Id,Option,Price,DisplayOrder,CostPrice,vImage_att,headerTxt,steps,iProAttrParentId\n";
const withOptions = (rows) => ({ ...two, optionBlocks: readOptionRows(OPTION_HEAD + rows).blocks });

test("Type 2 rows become groups and choices on the product SKU, sizes by ID or name", () => {
  const r = run(
    withOptions(
      [
        ",Bed One title,,,,,,,",
        ',without Ottoman,0,1,0,,Select Ottoman,2,"1,2"',
        ",with Ottoman,50,2,20,,Select Ottoman,2,1",
        ",with Ottoman,80,3,30,,Select Ottoman,2,Double",
        ",Grey,0,1,0,grey.jpg,Select Fabric,3,",
      ].join("\n") + "\n",
    ),
    { pictures: new Map([["grey.jpg", "https://cdn/grey.jpg"]]) },
  );
  assert.deepEqual(r.problems.filter((p) => !/not found in Shopify Files/.test(p)), []);
  assert.deepEqual(r.options.groups, [
    { "CFS product ID": "CFSMALIVING-0001", Group: "Select Ottoman", "Display order": 1, Required: "Yes", "Choose after": "", Type: "Choose one", "Max quantity": "" },
    { "CFS product ID": "CFSMALIVING-0001", Group: "Select Fabric", "Display order": 2, Required: "Yes", "Choose after": "Select Ottoman", Type: "Choose one", "Max quantity": "" },
  ]);
  const [none, with_, grey] = r.options.choices;
  assert.deepEqual([none.Choice, none["Price (£)"], none.Sizes, none["Size prices"]], ["without Ottoman", "0.00", "1;2", ""]);
  assert.deepEqual([with_.Choice, with_["Price (£)"], with_.Sizes, with_["Size prices"], with_["Cost price"], with_["Size cost prices"]], ["with Ottoman", "50.00", "1;2", "1=50.00;2=80.00", "20.00", "1=20.00;2=30.00"]);
  assert.deepEqual([grey.Group, grey.Sizes, grey["Image URL"]], ["Select Fabric", "", "https://cdn/grey.jpg"]);
  assert.equal(r.counts.groups, 2);
  assert.equal(r.counts.choices, 3);
});

test("Type 2 problems name the row", () => {
  const head = ",Bed One title,,,,,,,\n";
  const bad = (row) => run(withOptions(head + row + "\n")).problems.join("|");
  assert.match(bad(",x,5,1,0,,Select Ottoman,2,Triple"), /Row 3.*size "Triple".*Bed One/);
  assert.match(bad(",x,abc,1,0,,Select Ottoman,2,1"), /Row 3.*price/);
  assert.match(bad(",x,5,1,0,,,2,1"), /Row 3.*no group/);
  assert.match(bad(",x,5,1,0,,Select Ottoman,2,1\n,x,6,2,0,,Select Ottoman,2,1"), /Row 4.*"x" is listed twice for size 1/);
});

test("a typed SKU that cannot name sizes is refused", () => {
  const r = run(files({ products: `${product("A", "bed-1")}\n`, variants: ",x,,,\n,S,1,1,1\n" }));
  assert.match(r.problems.join("|"), /Row 2.*"bed-1".*like CFSMALIVING-001/);
});

test("the filled Variant file gives each size its ID for the Type 2 file", () => {
  const text = filledFiles(run(two)).variants;
  const header = text.split("\n")[0].split(",");
  const at = header.indexOf("iProAttrId");
  assert.ok(at > 0);
  const sizes = text.split("\n").filter((l) => /,(Single|Double),/.test(l));
  assert.deepEqual(sizes.map((l) => l.split(",")[at]), ["1", "2", "1"]);
});
