import assert from "node:assert/strict";
import { test } from "node:test";
import { cfsBrands as cfs } from "../../app/brands/cfs-brands.js";
import { brandPrefix, nextBrandId, sameName } from "../../app/brands/rules.js";


test("the next brand ID is the highest plus one, and starts after the CFS brands", () => {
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

test("the existing brands are listed", () => {
  assert.equal(cfs.length, 175);
  assert.equal(Math.max(...cfs.map((b) => b.id)), 384);
  assert.equal(cfs.find((b) => b.id === 382).name, "MA Living");
});
