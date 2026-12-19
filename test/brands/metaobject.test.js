import assert from "node:assert/strict";
import { test } from "node:test";
import { ensureDefinition, syncBrand, uploadImage } from "../../app/brands/metaobject.server.js";

/** A fake graphql that answers by the operation named in the query and records the calls. */
function fake(answers) {
  const calls = [];
  const graphql = async (query, { variables } = {}) => {
    const name = /(?:query|mutation)\s+(\w+)/.exec(query)[1];
    calls.push({ name, variables });
    const data = typeof answers[name] === "function" ? answers[name](variables) : answers[name];
    return { json: async () => ({ data }) };
  };
  return { graphql, calls };
}

test("the definition is made once, and left alone when it exists", async () => {
  const none = fake({ CfsBrandDefinition: { metaobjectDefinitionByType: null }, CfsMakeBrandDefinition: { metaobjectDefinitionCreate: { userErrors: [] } } });
  await ensureDefinition(none.graphql);
  assert.deepEqual(none.calls.map((c) => c.name), ["CfsBrandDefinition", "CfsMakeBrandDefinition"]);
  assert.equal(none.calls[1].variables.definition.type, "$app:cfs_brand");
  assert.equal(none.calls[1].variables.definition.access.storefront, "PUBLIC_READ");
  const keys = none.calls[1].variables.definition.fieldDefinitions.map((f) => f.key);
  for (const key of ["name", "brand_id", "logo", "details", "categories"]) assert.ok(keys.includes(key), key);
  const there = fake({ CfsBrandDefinition: { metaobjectDefinitionByType: { id: "gid://d/1" } } });
  await ensureDefinition(there.graphql);
  assert.deepEqual(there.calls.map((c) => c.name), ["CfsBrandDefinition"]);
});

test("saving twice uses the same handle, and empty values are not sent", async () => {
  const shop = fake({ CfsSaveBrand: { metaobjectUpsert: { metaobject: { id: "gid://m/1" }, userErrors: [] } } });
  const brand = { brandId: 385, shopper: { name: "Alpha", details: "", categories: ["bedroom", "dining"], homePagePopular: true }, images: { logo: "gid://file/9" } };
  assert.deepEqual(await syncBrand(shop.graphql, brand), { shopifyId: "gid://m/1" });
  await syncBrand(shop.graphql, brand);
  assert.equal(shop.calls[0].variables.handle.handle, "brand-385");
  assert.equal(shop.calls[1].variables.handle.handle, "brand-385");
  const fields = Object.fromEntries(shop.calls[0].variables.metaobject.fields.map((f) => [f.key, f.value]));
  assert.equal(fields.name, "Alpha");
  assert.equal(fields.brand_id, "385");
  assert.equal(fields.logo, "gid://file/9");
  assert.equal(fields.categories, JSON.stringify(["bedroom", "dining"]));
  assert.equal(fields.home_page_popular, "true");
  assert.ok(!("details" in fields));
});

test("what Shopify refuses comes back as one error", async () => {
  const shop = fake({ CfsSaveBrand: { metaobjectUpsert: { metaobject: null, userErrors: [{ message: "Name is too long" }, { message: "Bad logo" }] } } });
  await assert.rejects(syncBrand(shop.graphql, { brandId: 1, shopper: { name: "x" }, images: {} }), /Name is too long; Bad logo/);
});

test("only pictures up to 5 MB are taken", async () => {
  const shop = fake({});
  await assert.rejects(uploadImage(shop.graphql, { name: "a.pdf", type: "application/pdf", bytes: new Uint8Array(10) }), /Choose a picture/);
  await assert.rejects(uploadImage(shop.graphql, { name: "a.png", type: "image/png", bytes: new Uint8Array(6 * 1024 * 1024) }), /larger than 5 MB/);
  assert.equal(shop.calls.length, 0);
});

test("a picture is staged, sent, and made a file", async () => {
  const shop = fake({
    CfsStageBrandImage: { stagedUploadsCreate: { stagedTargets: [{ url: "https://up.example/x", resourceUrl: "https://up.example/r.png", parameters: [{ name: "key", value: "k" }] }], userErrors: [] } },
    CfsMakeBrandFile: { fileCreate: { files: [{ id: "gid://file/7" }], userErrors: [] } },
  });
  const sent = [];
  const id = await uploadImage(shop.graphql, { name: "logo.png", type: "image/png", bytes: new Uint8Array([1, 2, 3]) }, { post: async (url, form) => (sent.push([url, [...form.keys()]]), { ok: true }) });
  assert.equal(id, "gid://file/7");
  assert.deepEqual(sent, [["https://up.example/x", ["key", "file"]]]);
  assert.equal(shop.calls[1].variables.files[0].originalSource, "https://up.example/r.png");
});
