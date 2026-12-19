import assert from "node:assert/strict";
import { test } from "node:test";
import { brandPrefix, mergeBrands, nextBrandId, parseBrandRows, sameName } from "../../app/brands/rules.js";

test("the next brand ID is the highest plus one, and starts after the last CFS brand", () => {
  assert.equal(nextBrandId([1, 6, 384]), 385);
  assert.equal(nextBrandId([]), 385);
  assert.equal(nextBrandId([385, 387]), 388);
});

test("the SKU prefix is CFS and the name in capitals without anything but letters and digits", () => {
  assert.equal(brandPrefix("Furniture & Co."), "CFSFURNITURECO");
  assert.equal(brandPrefix("  Test "), "CFSTEST");
  assert.equal(brandPrefix("Ma Living"), "CFSMALIVING");
  assert.throws(() => brandPrefix("&&"), /no letters or digits/);
});

test("names are the same whatever the capitals and spaces", () => {
  assert.equal(sameName("Rauch", " rauch "), true);
  assert.equal(sameName("Rauch", "Rauch Home"), false);
});

test("brands are the vendors in Shopify plus the brands saved here, each once", () => {
  const merged = mergeBrands(
    [{ brandId: 6, name: "Rauch", shopifyId: "gid://m/6" }],
    [{ brandId: 6, name: "Rauch", shopifyId: null, syncError: "old" }, { brandId: 385, name: "Alpha", shopifyId: null, syncError: "No" }],
    ["rauch", "Unknown Vendor"],
  );
  assert.deepEqual(merged.map((b) => [b.brandId, b.name, b.isVendor, b.syncError]), [
    [null, "Unknown Vendor", true, null],
    [6, "Rauch", true, null],
    [385, "Alpha", false, "No"],
  ]);
});

test("a brands file is read by its iBrandId and vTitle columns", () => {
  const ok = parseBrandRows([{ iBrandId: "1", vTitle: " Baumhaus " }, { iBrandId: 6, vTitle: "Rauch" }, { iBrandId: "", vTitle: "" }]);
  assert.deepEqual(ok, { rows: [{ id: 1, name: "Baumhaus" }, { id: 6, name: "Rauch" }], errors: [] });
  assert.match(parseBrandRows([{ a: 1 }]).errors[0], /iBrandId and vTitle/);
  assert.match(parseBrandRows([{ iBrandId: "1", vTitle: "A" }, { iBrandId: "1", vTitle: "B" }]).errors[0], /Row 3.*listed twice/);
  assert.match(parseBrandRows([{ iBrandId: "x", vTitle: "A" }]).errors[0], /Row 2.*number/);
});
