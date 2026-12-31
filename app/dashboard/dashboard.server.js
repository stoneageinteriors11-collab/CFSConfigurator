// The Home page's numbers, all from the app's own records of one shop. Read only.
import { runView } from "../import/import-run.server.js";
import { countNeedingAttention } from "../orders/order-list.server.js";

const DAYS = 30;
const RECENT = 5;
// Enough for a month of configurator orders; the totals would be short above this.
const MOST = 2000;

export async function loadDashboard(db, shop, now = new Date()) {
  const since = new Date(now.getTime() - DAYS * 24 * 60 * 60 * 1000);
  const [attention, rows, attempts, baskets, runs] = await Promise.all([
    countNeedingAttention(db, shop),
    // An order is saved at or after it is placed, so this holds every order placed since then.
    db.orderSnapshot.findMany({
      where: { shop, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: MOST,
      select: { id: true, orderName: true, matchStatus: true, financialStatus: true, cancelledAt: true, specification: true },
    }),
    db.checkoutAttempt.findMany({
      where: { shop, createdAt: { gte: since } },
      take: MOST,
      select: { status: true, snapshot: { select: { id: true } } },
    }),
    db.basket.count({ where: { shop, updatedAt: { gte: since }, lines: { some: {} } } }),
    db.importRun.findMany({ where: { shop }, orderBy: { createdAt: "desc" }, take: RECENT }),
  ]);

  const orders = rows
    .map(({ specification, ...row }) => ({
      ...row,
      orderedAt: specification.order.createdAt,
      currency: specification.order.currency,
      test: Boolean(specification.order.test),
      totalCents: specification.totals.totalCents,
    }))
    .sort((a, b) => new Date(b.orderedAt) - new Date(a.orderedAt));
  const inPeriod = orders.filter((o) => new Date(o.orderedAt) >= since);
  const sold = inPeriod.filter((o) => !o.test && !o.cancelledAt);

  return {
    attention,
    sales: {
      orders: sold.length,
      totalCents: sold.reduce((sum, o) => sum + o.totalCents, 0),
      currency: sold[0]?.currency ?? "GBP",
      tests: inPeriod.filter((o) => o.test).length,
    },
    recentOrders: orders.slice(0, RECENT),
    checkouts: {
      started: attempts.length,
      failed: attempts.filter((a) => a.status === "failed").length,
      paid: attempts.filter((a) => a.snapshot).length,
    },
    baskets,
    imports: runs.map((run) => {
      const view = runView(run, now);
      return {
        id: view.id,
        kind: view.kind,
        fileName: view.fileName,
        status: view.status,
        total: view.total,
        imported: view.results.filter((r) => r.status === "imported" || r.status === "restored").length,
        createdAt: view.createdAt.toISOString(),
      };
    }),
  };
}
