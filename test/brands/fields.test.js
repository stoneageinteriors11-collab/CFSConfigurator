import assert from "node:assert/strict";
import { test } from "node:test";
import { SECTIONS, splitBrand, validateBrand } from "../../app/brands/fields.js";

const valid = {
  name: "Alpha", originalName: "Alpha Ltd", details: "About", homeText: "Home", logo: "gid://file/1",
  categories: ["bedroom"], displayVariantsIn: "normalDropDown",
};

test("an empty brand names every missing required field", () => {
  const messages = validateBrand({}).join("|");
  for (const label of ["Brand Name", "Original Name", "Details", "Home Page Text", "Brand Logo", "Categories", "Display Variants In"])
    assert.match(messages, new RegExp(label));
});

test("a complete brand has no problems", () => {
  assert.deepEqual(validateBrand(valid), []);
});

test("blank spaces do not count as a name, and no category does not count as one", () => {
  assert.match(validateBrand({ ...valid, name: "   " }).join(), /Brand Name/);
  assert.match(validateBrand({ ...valid, categories: [] }).join(), /Categories/);
});

test("internal fields never go to Shopify", () => {
  const { shopper, internal } = splitBrand({ ...valid, paymentTerms: "30 days", creditProforma: "credit", vatNo: "GB1", regularDisc: "4", email: "a@b.c" });
  for (const key of ["paymentTerms", "creditProforma", "vatNo", "regularDisc", "email"]) {
    assert.ok(key in internal, key);
    assert.ok(!(key in shopper), key);
  }
  for (const key of ["name", "details", "categories"]) {
    assert.ok(key in shopper, key);
    assert.ok(!(key in internal), key);
  }
});

test("every field is in exactly one place and named once", () => {
  const names = SECTIONS.flatMap((s) => s.fields.map((f) => f.name));
  assert.equal(new Set(names).size, names.length);
  const { shopper, internal } = splitBrand(Object.fromEntries(names.map((n) => [n, "x"])));
  assert.equal(Object.keys(shopper).length + Object.keys(internal).length, names.length);
});
