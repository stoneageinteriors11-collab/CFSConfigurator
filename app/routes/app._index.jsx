// The Home page: what needs looking at, then the last 30 days, orders and imports.
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import db from "../db.server";
import { loadDashboard } from "../dashboard/dashboard.server.js";
import { dateTime, matchBadge, money, paymentLabel } from "../orders/format.js";
import Button from "../ui/button.jsx";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  return loadDashboard(db, session.shop);
};

const RUN_TONE = { done: "success", running: "info", stopped: "critical" };

function Figure({ label, value, note, accent }) {
  return (
    <div style={{ borderTop: `4px solid ${accent}`, borderRadius: "8px", background: "#f6f8fa", padding: "12px" }}>
      <s-stack direction="block" gap="small-200">
        <s-text color="subdued">{label}</s-text>
        <s-heading>{value}</s-heading>
        <s-text color="subdued">{note}</s-text>
      </s-stack>
    </div>
  );
}

export default function Home() {
  const { attention, sales, checkouts, baskets, recentOrders, imports } = useLoaderData();

  return (
    <s-page heading="CFS Configurator">
      {attention > 0 && (
        <s-banner tone="critical" heading={`${attention} order${attention === 1 ? "" : "s"} to check before fulfilling`}>
          <s-paragraph>The price or choices differ from what the app priced.</s-paragraph>
          <Button href="/app/orders?view=attention">See them</Button>
        </s-banner>
      )}

      <s-section heading="Last 30 days">
        <s-grid gridTemplateColumns="repeat(auto-fit, minmax(180px, 1fr))" gap="base">
          <Figure
            accent="#2e7d46"
            label="Sales through the configurator"
            value={money(sales.totalCents, sales.currency)}
            note={`${sales.orders} paid order${sales.orders === 1 ? "" : "s"}${sales.tests ? `, ${sales.tests} test left out` : ""}`}
          />
          <Figure accent="#2f4560" label="Checkouts started" value={checkouts.started} note={`${checkouts.paid} became an order`} />
          <Figure accent="#b9444f" label="Checkouts that failed" value={checkouts.failed} note="Shopper could not reach payment" />
          <Figure accent="#e0bf63" label="Baskets with items" value={baskets} note="Changed in this period" />
        </s-grid>
      </s-section>

      <s-section padding="none" heading="Recent orders">
        {recentOrders.length === 0 ? (
          <s-box padding="base">
            <s-paragraph>No orders in the last 30 days. Paid orders appear here a few seconds after payment.</s-paragraph>
          </s-box>
        ) : (
          <s-table>
            <s-table-header-row>
              <s-table-header listSlot="primary">Order</s-table-header>
              <s-table-header listSlot="inline">Check</s-table-header>
              <s-table-header listSlot="labeled">Date</s-table-header>
              <s-table-header listSlot="labeled">Payment</s-table-header>
              <s-table-header listSlot="labeled" format="currency">Total</s-table-header>
            </s-table-header-row>
            <s-table-body>
              {recentOrders.map((order) => {
                const match = matchBadge(order.matchStatus);
                return (
                  <s-table-row key={order.id}>
                    <s-table-cell>
                      <s-link href={`/app/orders/${order.id}`}>{order.orderName}</s-link>
                    </s-table-cell>
                    <s-table-cell>
                      <s-badge tone={match.tone}>{match.label}</s-badge>
                    </s-table-cell>
                    <s-table-cell>{dateTime(order.orderedAt)}</s-table-cell>
                    <s-table-cell>
                      {order.cancelledAt ? "Cancelled" : paymentLabel(order.financialStatus)}
                      {order.test ? " (test)" : ""}
                    </s-table-cell>
                    <s-table-cell>{money(order.totalCents, order.currency)}</s-table-cell>
                  </s-table-row>
                );
              })}
            </s-table-body>
          </s-table>
        )}
      </s-section>

      <s-section heading="Recent imports">
        <s-stack direction="block" gap="base">
          {imports.length === 0 && <s-paragraph>Nothing has been imported yet.</s-paragraph>}
          {imports.map((run) => (
            <s-stack key={run.id} direction="inline" gap="base">
              <s-badge tone={RUN_TONE[run.status]}>{paymentLabel(run.status)}</s-badge>
              <s-text>{run.fileName || paymentLabel(run.kind)}</s-text>
              <s-text color="subdued">
                {run.imported} of {run.total} products · {dateTime(run.createdAt)}
              </s-text>
            </s-stack>
          ))}
          <s-stack direction="inline" gap="base">
            <Button href="/app/import">Import and export</Button>
            <Button href="/app/import/history">Import history</Button>
            <Button href="/app/products">Product check</Button>
          </s-stack>
        </s-stack>
      </s-section>
    </s-page>
  );
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
