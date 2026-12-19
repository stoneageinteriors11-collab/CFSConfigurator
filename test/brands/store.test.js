import assert from "node:assert/strict";
import { test } from "node:test";
import { createBrand, listBrands, markSynced } from "../../app/brands/store.server.js";

function fakeDb(rows = [], { clash = 0 } = {}) {
  let clashes = clash;
  return {
    rows,
    brand: {
      findMany: async () => rows.map((r) => ({ ...r })),
      create: async ({ data }) => {
        if (clashes > 0) {
          clashes -= 1;
          rows.push({ shop: data.shop, brandId: data.brandId, name: "taken by someone else" });
          throw Object.assign(new Error("Unique constraint"), { code: "P2002" });
        }
        const row = { shopifyId: null, syncError: null, ...data };
        rows.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = rows.find((r) => r.shop === where.shop_brandId.shop && r.brandId === where.shop_brandId.brandId);
        Object.assign(row, data);
        return row;
      },
    },
  };
}

const shopBrands = [{ brandId: 6, name: "Rauch" }, { brandId: 400, name: "Far Ahead" }];

test("a new brand takes the next ID after the brands in Shopify and the ones saved here", async () => {
  const db = fakeDb();
  assert.deepEqual(await createBrand(db, "s", { name: "Alpha", data: {}, known: shopBrands }), { brandId: 401 });
  assert.deepEqual(await createBrand(db, "s", { name: "Beta", data: {}, known: shopBrands }), { brandId: 402 });
  assert.deepEqual(await createBrand(fakeDb(), "s", { name: "First", data: {}, known: [] }), { brandId: 385 });
});

test("a name that exists, in any capitals, is refused", async () => {
  const db = fakeDb();
  await createBrand(db, "s", { name: "Alpha", data: {}, known: [] });
  await assert.rejects(createBrand(db, "s", { name: " ALPHA ", data: {}, known: [] }), /"ALPHA" already exists/);
  await assert.rejects(createBrand(db, "s", { name: "rauch", data: {}, known: shopBrands }), /already exists/);
});

test("when two people save at once the second takes the next ID", async () => {
  const db = fakeDb([], { clash: 1 });
  assert.deepEqual(await createBrand(db, "s", { name: "Gamma", data: {}, known: [] }), { brandId: 386 });
});

test("it gives up after five clashes", async () => {
  await assert.rejects(createBrand(fakeDb([], { clash: 9 }), "s", { name: "Delta", data: {}, known: [] }), /try again/);
});

test("the saved brands are listed with their Shopify state", async () => {
  const db = fakeDb();
  await createBrand(db, "s", { name: "Alpha", data: {}, known: [] });
  await markSynced(db, "s", 385, { error: "Shopify said no" });
  assert.deepEqual(await listBrands(db, "s"), [{ brandId: 385, name: "Alpha", shopifyId: null, syncError: "Shopify said no" }]);
  await markSynced(db, "s", 385, { shopifyId: "gid://m/1" });
  assert.equal((await listBrands(db, "s"))[0].syncError, null);
});
