import assert from "node:assert/strict";
import { test } from "node:test";
import { isProductKey, parseSku, skuSearch } from "../../app/import/sku.js";

test("old SKU shapes give the numeric product ID and the size", () => {
  assert.deepEqual(parseSku("UD-1286135-2"), { key: "1286135", size: "2" });
  assert.deepEqual(parseSku("CFS-146477-17019159"), { key: "146477", size: "17019159" });
  assert.deepEqual(parseSku("CFS-TYPE-9-4"), { key: "9", size: "4" });
  assert.deepEqual(parseSku("CFS-146477"), { key: "146477", size: undefined });
});

test("brand SKUs give the product SKU as the key and the size without its zeros", () => {
  assert.deepEqual(parseSku("CFSMALIVING-0018-0001"), { key: "CFSMALIVING-0018", size: "1" });
  assert.deepEqual(parseSku("CFSMALIVING-001-0012"), { key: "CFSMALIVING-001", size: "12" });
  assert.deepEqual(parseSku("CFSRAUCH-11638"), { key: "CFSRAUCH-11638", size: undefined });
});

test("anything else is not a CFS SKU", () => {
  for (const sku of ["", null, undefined, "ABC-1-2", "CFS-A-1", "cfsrauch-1-1", "CFSX-1-2-3", "UD-1-2-3"]) assert.equal(parseSku(sku), null);
});

test("a product key is a number or a brand SKU", () => {
  assert.equal(isProductKey("1286135"), true);
  assert.equal(isProductKey("CFSMALIVING-0018"), true);
  assert.equal(isProductKey("CFSMALIVING-0018-0001"), false);
  assert.equal(isProductKey("abc"), false);
});

test("the search for a key finds its sizes in every shape", () => {
  assert.equal(skuSearch("1286135"), "sku:CFS-1286135-* OR sku:UD-1286135-* OR sku:CFS-TYPE-1286135-* OR sku:CFS-1286135 OR sku:UD-1286135");
  assert.equal(skuSearch("CFSMALIVING-0018"), "sku:CFSMALIVING-0018-*");
});
