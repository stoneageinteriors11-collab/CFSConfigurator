import assert from "node:assert/strict";
import { test } from "node:test";
import { productDiff } from "../../app/import/update.js";

const sheet = (optionName, ...variants) => ({
  id: "7", title: "", description: "", vendor: "", productType: "", tags: [], seoTitle: "", seoDescription: "",
  optionName, optionNameGiven: optionName, code: "",
  variants: variants.map(([name, sku], at) => ({
    sizeId: String(at + 1), name, sku, skuGiven: true, price: "10.00", compareAt: "", cost: "", barcode: "", weight: "", picture: "", madeToOrder: null,
  })),
});
const shop = {
  title: "Oak", descriptionHtml: "", vendor: "", productType: "", tags: [], seo: {},
  options: [{ id: "o", name: "Color", optionValues: [{ id: "v", name: "Oak" }] }],
  variants: [{ id: "1", sku: "UD-7-1", title: "Oak", price: "10.00", inventoryPolicy: "CONTINUE", selectedOptions: [{ name: "Color", value: "Oak" }] }],
};

test("another colour is added, and a variant with an older SKU takes the new one", () => {
  const diff = productDiff(sheet("Color", ["Oak", "UD-7"], ["White", "UD-9"]), shop);
  assert.deepEqual(diff.problems, []);
  assert.deepEqual(diff.variants, [{ id: "1", inventoryItem: { sku: "UD-7" } }]);
  assert.deepEqual(diff.added.map((v) => [v.inventoryItem.sku, v.optionValues]), [["UD-9", [{ optionName: "Color", name: "White" }]]]);
});

test("a second option is added for the new variants", () => {
  const diff = productDiff(sheet("Color; Size", ["Oak / Small", "UD-7-1"], ["Oak / Large", "UD-7-2"]), shop);
  assert.deepEqual(diff.problems, []);
  assert.deepEqual(diff.newOptions, [{ name: "Size", values: [{ name: "Small" }] }]);
  assert.equal(diff.added.length, 1);
});
