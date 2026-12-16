import assert from "node:assert/strict";
import { test } from "node:test";
import { writeWorkbook } from "../../app/import/spreadsheet.server.js";
import { applyStock, planStock } from "../../app/import/stock.server.js";

const HERE = "gid://shopify/Location/1";

const variant = (sku, quantity, tracked = true) => ({
  sku,
  title: "Small",
  product: { title: "Oak" },
  inventoryItem: {
    id: `item:${sku}`,
    tracked,
    inventoryLevel: quantity === null ? null : { quantities: [{ quantity }] },
  },
});

function fakeShop(variants) {
  const calls = [];
  const graphql = async (query, { variables }) => {
    const name = /(productVariants|inventoryItemUpdate|inventoryActivate|inventorySetQuantities)/.exec(query)[1];
    calls.push([name, variables]);
    const data =
      name === "productVariants"
        ? { productVariants: { pageInfo: { hasNextPage: false }, nodes: variants } }
        : { [name]: { userErrors: [] } };
    return { json: async () => ({ data }) };
  };
  return { calls, graphql };
}

const file = (...rows) => writeWorkbook([], [], [], { stock: rows.map(([SKU, Stock]) => ({ SKU, Stock })) });

test("only real differences are planned; unknown SKUs are listed", async () => {
  const shop = fakeShop([variant("UD-1-1", 2), variant("UD-1-2", 5), variant("UD-1-3", null, false)]);
  const plan = await planStock(shop.graphql, await file(["UD-1-1", 2], ["UD-1-2", 7], ["UD-1-3", 1], ["NOPE", 4], ["UD-1-9", ""]), HERE);
  assert.deepEqual(plan.errors, []);
  assert.equal(plan.unchanged, 1);
  assert.deepEqual(plan.unknown, ["NOPE"]);
  assert.deepEqual(plan.changes.map((c) => [c.sku, c.from, c.to]), [["UD-1-2", 5, 7], ["UD-1-3", null, 1]]);
});

test("a quantity that is not a whole number is refused", async () => {
  const plan = await planStock(fakeShop([]).graphql, await file(["UD-1-1", "-3"]), HERE);
  assert.match(plan.errors[0].message, /whole number/);
});

test("stock is set from what was read; a size not stocked here is added first", async () => {
  const shop = fakeShop([]);
  const result = await applyStock(
    shop.graphql,
    [
      { sku: "a", itemId: "1", tracked: true, from: 5, to: 7 },
      { sku: "b", itemId: "2", tracked: false, from: null, to: 1 },
    ],
    HERE,
  );
  assert.deepEqual(result, { updated: 2, problems: [] });
  assert.deepEqual(shop.calls.map((c) => c[0]), ["inventoryItemUpdate", "inventoryActivate", "inventorySetQuantities"]);
  assert.deepEqual(shop.calls[2][1].input.quantities, [{ inventoryItemId: "1", locationId: HERE, quantity: 7, changeFromQuantity: 5 }]);
});
