import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { readGalleryRows, readProductRows, readVariantRows } from "../../app/newproducts/read-files.js";

const fixture = (name) => readFileSync(new URL(`../fixtures/newproducts/${name}`, import.meta.url), "utf8");

test("the Product file is read with its brand, title, SKU and prices", () => {
  const { rows, errors } = readProductRows(fixture("Product.csv"));
  assert.deepEqual(errors, []);
  assert.equal(rows.length, 3);
  assert.deepEqual([rows[0].row, rows[0].brandId, rows[0].sku, rows[0].price, rows[0].cost], [2, 382, "CFSMALIVING-001", "1329.99", "605"]);
  assert.match(rows[1].title, /^Atlanta Teal Blue/);
  assert.ok(rows[0].thumb.endsWith(".jpg"));
});

test("a missing column or a bad brand ID is named", () => {
  assert.match(readProductRows("iBrand Id,Price\n382,10\n").errors.join(), /Product Name/);
  const bad = readProductRows("iBrand Id,Product Name,Price\nabc,Bed,10\n");
  assert.match(bad.errors.join(), /Row 2.*brand ID/);
});

test("the Variant file reads as one block per title row", () => {
  const { blocks, errors } = readVariantRows(fixture("Variant.csv"));
  assert.deepEqual(errors, []);
  assert.deepEqual(blocks.map((b) => b.rows.length), [5, 4, 5]);
  assert.equal(blocks[0].title, "Athina Button-Tufted Upholstered Bed Frame");
  assert.deepEqual(blocks[0].rows.map((r) => [r.name, r.price, r.order, r.product]), [
    ["3ft Single", "1329.99", "1", "1285202"],
    ["4ft Small Double", "1639.99", "2", "1285202"],
    ["4ft 6in Double", "1639.99", "3", "1285202"],
    ["5ft King Size", "1759.99", "4", "1285202"],
    ["6ft Queen Size", "1999.99", "5", "1285202"],
  ]);
});

test("size rows without a title row start their own block, and a changed ID starts another", () => {
  const text = "iProduct Id,Option,Price,DisplayOrder,CostPrice\n,Bed A,,,\n,Single,10,1,5\n,Double,20,2,8\n,,,,\nCFSX-001,Single,30,1,9\nCFSX-002,Single,40,1,9\n";
  const { blocks, errors } = readVariantRows(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(blocks.map((b) => [b.title, b.rows.length, b.rows[0].product]), [["Bed A", 2, ""], ["", 1, "CFSX-001"], ["", 1, "CFSX-002"]]);
  assert.match(readVariantRows("iProduct Id,Option,Price\n,Single,10\n").errors.join(), /Row 2.*no product/);
});

test("the Gallery file reads as one block per product, split by blank rows", () => {
  const { blocks, errors } = readGalleryRows(fixture("Gallery.csv"));
  assert.deepEqual(errors, []);
  assert.deepEqual(blocks.map((b) => b.rows.length), [4, 4, 4]);
  assert.match(blocks[0].rows[0].image, /-01\.jpg$/);
  assert.equal(blocks[0].rows[0].product, "1285202");
});

test("a byte order mark and Windows line endings read the same", () => {
  const clean = readProductRows("iBrand Id,Product Name,Price\n382,Bed,10\n");
  const odd = readProductRows("\uFEFFiBrand Id,Product Name,Price\r\n382,Bed,10\r\n");
  assert.deepEqual(odd.rows, clean.rows);
});

import { readOptionRows } from "../../app/newproducts/read-files.js";

test("the Type 2 file reads as blocks of choices with their group, step and sizes", () => {
  const text = [
    "iProduct Id,Option,Price,DisplayOrder,CostPrice,vImage_att,headerTxt,steps,iProAttrParentId",
    ",Bed One title,,,,,,,",
    ',without Ottoman,0,1,0,,Select Ottoman,2,"1,2"',
    "CFSA-001,with Ottoman,50,2,20,,Select Ottoman,2,1",
    ",,,,,,,,",
    ",Bed Two title,,,,,,,",
    ",Grey,0,1,0,grey.jpg,Select Fabric,3,",
  ].join("\n");
  const { blocks, errors } = readOptionRows(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(blocks.map((b) => [b.title, b.rows.length]), [["Bed One title", 2], ["Bed Two title", 1]]);
  const { raw, ...first } = blocks[0].rows[0];
  assert.deepEqual(first, { row: 3, product: "", name: "without Ottoman", price: "0", cost: "0", order: "1", group: "Select Ottoman", step: "2", parents: "1,2", image: "" });
  assert.equal(blocks[0].rows[1].product, "CFSA-001");
  assert.equal(blocks[1].rows[0].image, "grey.jpg");
});
