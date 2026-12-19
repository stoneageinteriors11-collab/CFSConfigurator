import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkCatalog } from "../../app/import/catalog.js";
import { readWorkbook, writeWorkbook } from "../../app/import/spreadsheet.server.js";
import { runPrepare } from "../../app/newproducts/run-prepare.server.js";

const fixture = (name) => readFileSync(new URL(`../fixtures/newproducts/${name}`, import.meta.url), "utf8");
const blank = (text) => text.replace(/^1285\d+,/gm, ",");

test("the workbook Prepare makes is accepted by the importer's own checks", async () => {
  const result = await runPrepare(
    {
      brands: async () => [{ brandId: 382, name: "MA Living" }],
      context: async () => ({ takenSkus: [], highestByPrefix: {} }),
      pictures: async (names) => new Map(names.map((n) => [n, `https://cdn.shopify.com/${n}`])),
      reserve: async (count) => ({ first: 1286135, last: 1286135 + count - 1 }),
    },
    { products: fixture("Product.csv"), variants: blank(fixture("Variant.csv")), gallery: blank(fixture("Gallery.csv")) },
  );
  assert.deepEqual(result.problems, []);
  const bytes = await writeWorkbook([], [], [], result.workbook);
  const book = await readWorkbook(bytes);
  assert.deepEqual(book.errors, []);
  const { products, errors } = checkCatalog({ products: book.products, variants: book.variants });
  assert.deepEqual(errors, []);
  const first = products.get("1286135");
  assert.equal(first.code, "CFSMALIVING-001");
  assert.deepEqual(first.variants.slice(0, 2).map((v) => v.sku), ["CFSMALIVING-001-0001", "CFSMALIVING-001-0002"]);
});

import { checkRows } from "../../app/import/check-rows.js";
import { buildProduct } from "../../app/import/build-product.js";

test("the options Prepare makes are accepted for a product known by its SKU", async () => {
  const options = [
    "iProduct Id,Option,Price,DisplayOrder,CostPrice,vImage_att,headerTxt,steps,iProAttrParentId",
    ",Athina Button-Tufted Upholstered Bed Frame,,,,,,,",
    ",without Ottoman,0,1,0,,Select Ottoman,2,\"1,2\"",
    ",with Ottoman,50,2,20,,Select Ottoman,2,1",
    ",with Ottoman,80,3,30,,Select Ottoman,2,2",
  ].join("\n");
  const result = await runPrepare(
    {
      brands: async () => [{ brandId: 382, name: "MA Living" }],
      context: async () => ({ takenSkus: [], highestByPrefix: {} }),
      pictures: async (names) => new Map(names.map((n) => [n, `https://cdn.shopify.com/${n}`])),
      reserve: async (count) => ({ first: 1286135, last: 1286135 + count - 1 }),
    },
    { products: fixture("Product.csv"), variants: blank(fixture("Variant.csv")), gallery: blank(fixture("Gallery.csv")), options },
  );
  assert.deepEqual(result.problems, []);
  const book = await readWorkbook(await writeWorkbook(result.options.groups, result.options.choices, []));
  assert.deepEqual(book.errors, []);
  const checked = checkRows({ groups: book.groups, choices: book.choices });
  assert.deepEqual(checked.errors, []);
  assert.deepEqual([...checked.products.keys()], ["CFSMALIVING-001"]);
  const sheet = { cfsProductId: "CFSMALIVING-001", ...checked.products.get("CFSMALIVING-001") };
  const live = {
    variants: [1, 2].map((n) => ({ id: `v${n}`, title: `Size ${n}`, sku: `CFSMALIVING-001-000${n}`, price: "100.00" })),
    options: [],
  };
  const built = buildProduct(sheet, live);
  assert.deepEqual(built.errors, []);
});
