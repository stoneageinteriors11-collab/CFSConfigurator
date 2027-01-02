import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanValue, ensureDefinitions, productMetafields } from "../../app/import/metafields.js";
import { productDiff } from "../../app/import/update.js";

test("a value is shaped to its metafield type, or dropped", () => {
  assert.equal(cleanValue("single_line_text_field", " a\r\nb "), "a b");
  assert.equal(cleanValue("multi_line_text_field", "a\nb"), "a\nb");
  assert.equal(cleanValue("number_integer", "0"), "0");
  assert.equal(cleanValue("number_integer", "2.5"), "");
  assert.equal(cleanValue("url", "not a link"), "");
  assert.equal(cleanValue("list.single_line_text_field", "Oak; Grey"), '["Oak","Grey"]');
  assert.equal(cleanValue("list.single_line_text_field", '["Oak"]'), '["Oak"]');
});

test("the codes and other metafields become Shopify inputs", () => {
  assert.deepEqual(productMetafields({ productCode: "WIN-1", metafields: { shape: "Oval", unknown: "x" } }), [
    { namespace: "custom", key: "product_code", type: "single_line_text_field", value: "WIN-1" },
    { namespace: "custom", key: "shape", type: "single_line_text_field", value: "Oval" },
  ]);
});

test("missing definitions are created, and one that exists is not an error", async () => {
  const asked = [];
  const graphql = async (query, { variables }) => {
    asked.push(variables.definition);
    const userErrors = variables.definition.key === "cfssku" ? [{ code: "TAKEN", message: "taken" }] : [];
    return { json: async () => ({ data: { metafieldDefinitionCreate: { userErrors } } }) };
  };
  await ensureDefinitions(graphql, ["cfssku", "shape"]);
  assert.deepEqual(
    asked.map((d) => [d.ownerType, d.key]),
    [["PRODUCT", "cfssku"], ["PRODUCT", "shape"], ["PRODUCTVARIANT", "variant_code"]],
  );
  assert.deepEqual(asked.at(-1).access, { storefront: "PUBLIC_READ" });
});

const current = {
  title: "Set",
  tags: [],
  options: [{ id: "o", name: "Title", optionValues: [{ id: "v", name: "Default Title" }] }],
  metafields: { nodes: [{ key: "shape", value: "Oval" }] },
  variants: [{ id: "gid://v/1", sku: "UD-5", title: "Default Title", price: "10.00", selectedOptions: [], variantCode: null }],
};
const sheet = {
  id: "5",
  title: "Set",
  description: "",
  vendor: "",
  productType: "",
  tags: [],
  collections: [],
  seoTitle: "",
  seoDescription: "",
  code: "",
  productCode: "WIN-1",
  metafields: { shape: "Oval" },
  optionName: "Title",
  optionNameGiven: "Title",
  variants: [{ sizeId: "1", name: "Default Title", sku: "UD-5", skuGiven: true, price: "10", compareAt: "", cost: "", barcode: "", weight: "", picture: "", madeToOrder: null, variantCode: "WIN-1" }],
};

test("a product already in the shop gets only the codes and metafields it lacks", () => {
  const diff = productDiff(sheet, current);
  assert.deepEqual(diff.fields.metafields.map((m) => m.key), ["product_code"]);
  assert.deepEqual(diff.variants, [
    { id: "gid://v/1", metafields: [{ namespace: "custom", key: "variant_code", type: "single_line_text_field", value: "WIN-1" }] },
  ]);
  const again = productDiff(sheet, {
    ...current,
    metafields: { nodes: [{ key: "shape", value: "Oval" }, { key: "product_code", value: "WIN-1" }] },
    variants: [{ ...current.variants[0], variantCode: { value: "WIN-1" } }],
  });
  assert.deepEqual([again.fields, again.variants], [{}, []]);
});
