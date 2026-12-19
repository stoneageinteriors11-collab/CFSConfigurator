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

test("the first new brand is 385 and the next 386", async () => {
  const db = fakeDb();
  assert.deepEqual(await createBrand(db, "s", { name: "Alpha", data: {} }), { brandId: 385 });
  assert.deepEqual(await createBrand(db, "s", { name: "Beta", data: {} }), { brandId: 386 });
});

test("a name that exists, in any capitals, is refused, for CFS brands too", async () => {
  const db = fakeDb();
  await createBrand(db, "s", { name: "Alpha", data: {} });
  await assert.rejects(createBrand(db, "s", { name: " ALPHA ", data: {} }), /"ALPHA" already exists/);
  await assert.rejects(createBrand(db, "s", { name: "rauch", data: {} }), /already exists/);
});

test("when two people save at once the second takes the next ID", async () => {
  const db = fakeDb([], { clash: 1 });
  assert.deepEqual(await createBrand(db, "s", { name: "Gamma", data: {} }), { brandId: 386 });
});

test("it gives up after five clashes", async () => {
  await assert.rejects(createBrand(fakeDb([], { clash: 9 }), "s", { name: "Delta", data: {} }), /try again/);
});

test("the list has the CFS brands first, then the new ones, and their Shopify state", async () => {
  const db = fakeDb();
  await createBrand(db, "s", { name: "Alpha", data: {} });
  await markSynced(db, "s", 385, { error: "Shopify said no" });
  const list = await listBrands(db, "s");
  assert.equal(list[0].fromCfs, true);
  assert.equal(list.length, 176);
  assert.deepEqual(list.at(-1), { brandId: 385, name: "Alpha", shopifyId: null, syncError: "Shopify said no", fromCfs: false });
  await markSynced(db, "s", 385, { shopifyId: "gid://m/1" });
  assert.equal((await listBrands(db, "s")).at(-1).syncError, null);
});
