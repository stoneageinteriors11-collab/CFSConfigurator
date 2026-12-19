import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import { listShopBrands, loadCfsBrands, readBrandFile } from "../../app/brands/shop-brands.server.js";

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

test("the brands in Shopify are read from the cfs_brand entries, all pages", async () => {
  const pages = [
    { metaobjects: { nodes: [{ id: "gid://m/1", fields: [{ key: "name", value: "Rauch" }, { key: "brand_id", value: "6" }] }], pageInfo: { hasNextPage: true, endCursor: "c1" } } },
    { metaobjects: { nodes: [{ id: "gid://m/2", fields: [{ key: "name", value: "Baumhaus" }, { key: "brand_id", value: "1" }] }], pageInfo: { hasNextPage: false, endCursor: null } } },
  ];
  const shop = fake({ CfsListBrands: () => pages.shift() });
  assert.deepEqual(await listShopBrands(shop.graphql), [
    { brandId: 6, name: "Rauch", shopifyId: "gid://m/1" },
    { brandId: 1, name: "Baumhaus", shopifyId: "gid://m/2" },
  ]);
});

test("a shop with no cfs_brand definition has no brands yet", async () => {
  const graphql = async () => ({ json: async () => ({ errors: [{ message: "No metaobject definition exists for type cfs_brand" }] }) });
  assert.deepEqual(await listShopBrands(graphql), []);
});

test("loading the CFS brands makes one entry each, and is safe to run again", async () => {
  const shop = fake({
    CfsBrandDefinition: { metaobjectDefinitionByType: { id: "gid://d/1" } },
    CfsSaveBrand: (v) => ({ metaobjectUpsert: { metaobject: { id: `gid://m/${v.handle.handle}` }, userErrors: [] } }),
  });
  const done = await loadCfsBrands(shop.graphql, [{ id: 1, name: "Baumhaus" }, { id: 6, name: "Rauch" }]);
  assert.deepEqual(done, { made: 2, failed: [] });
  const saves = shop.calls.filter((c) => c.name === "CfsSaveBrand");
  assert.deepEqual(saves.map((c) => c.variables.handle.handle), ["brand-1", "brand-6"]);
  const fields = Object.fromEntries(saves[0].variables.metaobject.fields.map((f) => [f.key, f.value]));
  assert.deepEqual(fields, { name: "Baumhaus", brand_id: "1" });
});

test("one brand failing does not stop the others", async () => {
  const shop = fake({
    CfsBrandDefinition: { metaobjectDefinitionByType: { id: "gid://d/1" } },
    CfsSaveBrand: (v) => ({ metaobjectUpsert: { metaobject: v.handle.handle === "brand-1" ? null : { id: "gid://m/x" }, userErrors: v.handle.handle === "brand-1" ? [{ message: "Nope" }] : [] } }),
  });
  assert.deepEqual(await loadCfsBrands(shop.graphql, [{ id: 1, name: "A" }, { id: 2, name: "B" }]), { made: 1, failed: ["1 (A): Nope"] });
});

test("an xlsx brands export is read", async () => {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("Brands");
  sheet.addRow(["iBrandId", "vTitle", "other"]);
  sheet.addRow([1, "Baumhaus", "x"]);
  sheet.addRow([6, "Rauch", "y"]);
  const bytes = Buffer.from(await book.xlsx.writeBuffer());
  assert.deepEqual(await readBrandFile(bytes, "brands.xlsx"), { rows: [{ id: 1, name: "Baumhaus" }, { id: 6, name: "Rauch" }], errors: [] });
  assert.deepEqual(await readBrandFile(Buffer.from("iBrandId,vTitle\n3,Quirky Barn\n"), "b.csv"), { rows: [{ id: 3, name: "Quirky Barn" }], errors: [] });
  assert.match((await readBrandFile(Buffer.from("junk"), "b.xlsx")).errors[0], /could not be read/);
});
