import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runPrepare } from "../../app/newproducts/run-prepare.server.js";

const fixture = (name) => readFileSync(new URL(`../fixtures/newproducts/${name}`, import.meta.url), "utf8");
// The sample sheets carry the product numbers CFS gave them; a new product has none yet.
const blankIds = (text) => text.replace(/^1285\d+,/gm, ",");
const texts = { products: fixture("Product.csv"), variants: blankIds(fixture("Variant.csv")), gallery: blankIds(fixture("Gallery.csv")) };

function deps({ found = true } = {}) {
  const calls = { reserve: [], pictures: [], context: [] };
  return {
    calls,
    brands: async () => [{ brandId: 382, name: "MA Living" }, { brandId: null, name: "A vendor" }],
    context: async (used) => (calls.context.push(used), { takenSkus: [], highestByPrefix: {} }),
    pictures: async (names) => (calls.pictures.push(names), new Map(found ? names.map((n) => [n, `https://cdn/${n}`]) : [])),
    reserve: async (count) => (calls.reserve.push(count), { first: 1286135, last: 1286135 + count - 1 }),
  };
}

test("good files give filled files and a workbook, and take IDs once", async () => {
  const d = deps();
  const r = await runPrepare(d, texts);
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.counts, { products: 3, variants: 14, pictures: 15, groups: 0, choices: 0 });
  assert.deepEqual(d.calls.reserve, [3]);
  assert.deepEqual(d.calls.context[0].map((b) => b.brandId), [382]);
  assert.match(r.files.products, /1286135/);
  assert.equal(r.workbook.products[0]["Product ID"], "1286135");
  assert.equal(r.workbook.products[0]["CFS SKU"], "CFSMALIVING-001");
  assert.ok(r.pairings.length === 3);
});

test("preparing the filled files again takes no new IDs", async () => {
  const first = await runPrepare(deps(), texts);
  const d = deps();
  const again = await runPrepare(d, { products: first.files.products, variants: first.files.variants, gallery: first.files.gallery });
  assert.deepEqual(again.problems, []);
  assert.deepEqual(d.calls.reserve, []);
  assert.equal(again.workbook.products[0]["Product ID"], "1286135");
});

test("problems stop it before any ID is taken", async () => {
  const d = deps({ found: false });
  const r = await runPrepare(d, texts);
  assert.ok(r.problems.length > 3);
  assert.match(r.problems[0], /not found in Shopify Files/);
  assert.deepEqual(d.calls.reserve, []);
  assert.equal(r.files, undefined);
});

test("a product number that belongs to no product is refused, with a hint", async () => {
  const r = await runPrepare(deps(), { ...texts, variants: fixture("Variant.csv") });
  assert.match(r.problems.join("|"), /"1285202" is not in the Product file \(leave it empty for a new product\)/);
});

test("a Type 2 file adds groups and choices for the products it names", async () => {
  const options = [
    "iProduct Id,Option,Price,DisplayOrder,CostPrice,vImage_att,headerTxt,steps,iProAttrParentId",
    ",Athina Button-Tufted Upholstered Bed Frame,,,,,,,",
    ",without Ottoman,0,1,0,,Select Ottoman,2,\"1,2\"",
    ",with Ottoman,50,2,20,,Select Ottoman,2,1",
  ].join("\n");
  const r = await runPrepare(deps(), { ...texts, options });
  assert.deepEqual(r.problems, []);
  assert.equal(r.options.groups.length, 1);
  assert.equal(r.options.choices[0]["CFS product ID"], "CFSMALIVING-001");
});

test("a file with a missing column is named", async () => {
  const r = await runPrepare(deps(), { ...texts, products: "a,b\n1,2\n" });
  assert.match(r.problems[0], /Product file: .*"iBrand Id" column/);
});
