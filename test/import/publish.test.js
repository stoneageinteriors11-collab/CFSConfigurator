import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { runPlans } from "../../app/import/import-run.server.js";
import { publish, publishChoice } from "../../app/import/publish.server.js";

const PRODUCT = "gid://shopify/Product/1";
const CHANNEL = "gid://shopify/Publication/9";

function fakeShop() {
  const calls = [];
  const graphql = async (query, { variables }) => {
    const name = /(productUpdate|publishablePublish)\(/.exec(query)[1];
    calls.push([name, variables]);
    return { json: async () => ({ data: { [name]: { userErrors: [] } } }) };
  };
  return { calls, graphql };
}

const fakeDb = () => {
  const saved = {};
  return {
    saved,
    importRun: {
      update: async ({ data }) => Object.assign(saved, data),
      updateMany: async ({ data }) => Object.assign(saved, data),
    },
  };
};

let before;
beforeEach(() => {
  before = process.env.IMPORT_WRITE_SHOPS;
});
afterEach(() => {
  process.env.IMPORT_WRITE_SHOPS = before;
});

test("the choice is read from the form, and is null when nothing is ticked", () => {
  const form = new FormData();
  assert.equal(publishChoice(form), null);
  form.append("active", "1");
  form.append("channel", CHANNEL);
  form.append("channel", "junk");
  assert.deepEqual(publishChoice(form), { active: true, channels: [CHANNEL] });
});

test("a collection is published but has no status to set", async () => {
  const shop = fakeShop();
  await publish(shop.graphql, "gid://shopify/Collection/2", { active: true, channels: [CHANNEL] });
  assert.deepEqual(shop.calls.map((c) => c[0]), ["publishablePublish"]);
});

test("a product with nothing else to change is made active and published", async () => {
  const shop = fakeShop();
  const db = fakeDb();
  const plan = { cfsProductId: "7", productId: PRODUCT, title: "Oak", publishOnly: true, publish: { active: true, channels: [CHANNEL] } };
  await runPlans({ db, graphql: shop.graphql, run: { id: "r", results: { planned: [plan] } }, plans: [plan] });
  assert.deepEqual(shop.calls.map((c) => c[0]), ["productUpdate", "publishablePublish"]);
  assert.equal(db.saved.results.done[0].message, "Made active, published to 1 sales channel");
});
