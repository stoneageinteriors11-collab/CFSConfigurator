import assert from "node:assert/strict";
import { test } from "node:test";
import { loadDashboard } from "../../app/dashboard/dashboard.server.js";

const NOW = new Date("2026-12-31T12:00:00Z");
const order = (name, placed, totalCents, extra = {}) => ({
  id: name,
  orderName: name,
  matchStatus: "matched",
  financialStatus: "PAID",
  cancelledAt: null,
  specification: { order: { createdAt: placed, currency: "GBP", test: false }, totals: { totalCents } },
  ...extra,
});

function fakeDb({ orders = [], attempts = [], runs = [], attention = 0, baskets = 0 } = {}) {
  const asked = [];
  const answer = (name, value) => async (args) => {
    asked.push({ name, where: args.where });
    return value;
  };
  return {
    asked,
    orderSnapshot: { findMany: answer("orders", orders), count: answer("attention", attention) },
    checkoutAttempt: { findMany: answer("attempts", attempts) },
    basket: { count: answer("baskets", baskets) },
    importRun: { findMany: answer("runs", runs) },
  };
}

test("every read is for this shop only", async () => {
  const db = fakeDb();
  await loadDashboard(db, "ud.myshopify.com", NOW);
  assert.equal(db.asked.length, 5);
  assert.deepEqual([...new Set(db.asked.map((a) => a.where.shop))], ["ud.myshopify.com"]);
});

test("sales count the last 30 days, without test or cancelled orders", async () => {
  const db = fakeDb({
    orders: [
      order("#1", "2026-12-30T10:00:00Z", 10000),
      order("#2", "2026-12-02T10:00:00Z", 5050),
      order("#3", "2026-11-01T10:00:00Z", 99999),
      order("#4", "2026-12-30T11:00:00Z", 7000, { cancelledAt: NOW }),
      order("#5", "2026-12-30T12:00:00Z", 8000, {
        specification: { order: { createdAt: "2026-12-30T12:00:00Z", currency: "GBP", test: true }, totals: { totalCents: 8000 } },
      }),
    ],
  });
  const { sales, recentOrders } = await loadDashboard(db, "s", NOW);
  assert.deepEqual(sales, { orders: 2, totalCents: 15050, currency: "GBP", tests: 1 });
  assert.deepEqual(recentOrders.map((o) => o.orderName), ["#5", "#4", "#1", "#2", "#3"]);
  assert.equal(recentOrders[0].totalCents, 8000);
});

test("checkouts are counted as started, failed and paid", async () => {
  const db = fakeDb({
    attempts: [{ status: "ready", snapshot: { id: "a" } }, { status: "ready", snapshot: null }, { status: "failed", snapshot: null }],
    baskets: 4,
    attention: 2,
  });
  const out = await loadDashboard(db, "s", NOW);
  assert.deepEqual(out.checkouts, { started: 3, failed: 1, paid: 1 });
  assert.equal(out.baskets, 4);
  assert.equal(out.attention, 2);
});

test("recent imports say how many products went in, and a silent run shows as stopped", async () => {
  const db = fakeDb({
    runs: [
      {
        id: "r1", kind: "import", fileName: "options.xlsx", status: "running", total: 3,
        createdAt: new Date("2026-12-30T10:00:00Z"), updatedAt: new Date("2026-12-30T10:00:00Z"),
        results: { planned: [{ cfsProductId: "1" }, { cfsProductId: "2" }, { cfsProductId: "3" }], done: [{ cfsProductId: "1", status: "imported" }] },
      },
    ],
  });
  const { imports } = await loadDashboard(db, "s", NOW);
  assert.deepEqual(imports, [
    { id: "r1", kind: "import", fileName: "options.xlsx", status: "stopped", total: 3, imported: 1, createdAt: "2026-12-30T10:00:00.000Z" },
  ]);
});
