// Stock quantities: the Stock sheet's rows are matched to variants by SKU, compared, and set at one
// location. Needs the read_locations and write_inventory scopes.
import { randomUUID } from "node:crypto";
import { listCollections } from "./details.server.js";
import { callShopify } from "./shopify-writes.server.js";
import { readWorkbook } from "./spreadsheet.server.js";

export const MAX_STOCK_ROWS = 2000;
const SKUS_AT_ONCE = 40;
const SETS_AT_ONCE = 250;

const LOCATIONS = `#graphql
  query CfsLocations { locations(first: 50) { nodes { id name } } }`;

const BY_SKU = `#graphql
  query CfsStockBySku($query: String!, $location: ID!, $after: String) {
    productVariants(first: 100, query: $query, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        sku
        title
        product { title }
        inventoryItem { id tracked inventoryLevel(locationId: $location) { quantities(names: ["available"]) { quantity } } }
      }
    }
  }`;

const TRACK = `#graphql
  mutation CfsTrackStock($id: ID!) {
    inventoryItemUpdate(id: $id, input: { tracked: true }) { userErrors { message } }
  }`;

const ACTIVATE = `#graphql
  mutation CfsStockHere($inventoryItemId: ID!, $locationId: ID!, $available: Int, $key: String!) {
    inventoryActivate(inventoryItemId: $inventoryItemId, locationId: $locationId, available: $available) @idempotent(key: $key) {
      userErrors { message }
    }
  }`;

const SET = `#graphql
  mutation CfsSetStock($input: InventorySetQuantitiesInput!, $key: String!) {
    inventorySetQuantities(input: $input) @idempotent(key: $key) { userErrors { message } }
  }`;

/** [{ id, name }], or null when the app may not read them. */
export async function listLocations(graphql) {
  try {
    return (await callShopify(graphql, LOCATIONS, {})).locations.nodes;
  } catch {
    return null;
  }
}

/** Sheet rows as { row, sku, quantity }; a blank quantity leaves the size as it is. */
export function checkStockRows(rows) {
  const errors = [];
  const good = [];
  const seen = new Set();
  const fail = (row, message) => errors.push({ sheet: "Stock", row, message });
  for (const { row, values } of rows) {
    const { SKU: sku, Stock: stock } = values;
    if (stock === "") continue;
    if (!sku) fail(row, '"SKU" is empty');
    else if (!/^\d{1,6}$/.test(stock)) fail(row, '"Stock" must be a whole number, 0 or more');
    else if (seen.has(sku)) fail(row, `SKU ${sku} is listed twice`);
    else good.push({ row, sku, quantity: Number(stock) });
    seen.add(sku);
  }
  return { rows: good, errors };
}

/** Map SKU -> the variants carrying exactly that SKU. */
async function variantsBySku(graphql, skus, location) {
  const found = new Map(skus.map((sku) => [sku, []]));
  for (let at = 0; at < skus.length; at += SKUS_AT_ONCE) {
    const query = skus
      .slice(at, at + SKUS_AT_ONCE)
      .map((sku) => `sku:"${sku.replace(/["\\]/g, "\\$&")}"`)
      .join(" OR ");
    let after = null;
    do {
      const { productVariants: page } = await callShopify(graphql, BY_SKU, { query, location, after });
      for (const variant of page.nodes) found.get(variant.sku)?.push(variant);
      after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
    } while (after);
  }
  return found;
}

/** What the file would change. Returns { errors, changes, unchanged, unknown }. */
export async function planStock(graphql, bytes, location) {
  const empty = { errors: [], changes: [], unchanged: 0, unknown: [] };
  const refused = (message) => ({ ...empty, errors: [{ sheet: null, row: null, message }] });
  const sheet = await readWorkbook(bytes);
  if (sheet.errors.length) return { ...empty, errors: sheet.errors };
  if (!sheet.stock.length) return refused("The file has no Stock sheet rows");
  if (sheet.stock.length > MAX_STOCK_ROWS) return refused(`The file has more than ${MAX_STOCK_ROWS} rows; split it`);
  if (!location) return refused("Choose a location first");
  const { rows, errors } = checkStockRows(sheet.stock);
  const plan = { ...empty, errors };
  const found = await variantsBySku(graphql, rows.map((r) => r.sku), location);
  for (const { row, sku, quantity } of rows) {
    const variants = found.get(sku);
    if (!variants.length) plan.unknown.push(sku);
    else if (variants.length > 1)
      plan.errors.push({ sheet: "Stock", row, message: `SKU ${sku} is on ${variants.length} variants in the shop` });
    else {
      const [variant] = variants;
      const item = variant.inventoryItem;
      // null: the variant is not stocked at this location yet.
      const current = item.inventoryLevel?.quantities[0]?.quantity ?? null;
      if (current === quantity && item.tracked) plan.unchanged += 1;
      else
        plan.changes.push({
          sku,
          title: `${variant.product.title}: ${variant.title}`,
          itemId: item.id,
          tracked: item.tracked,
          from: current,
          to: quantity,
        });
    }
  }
  return plan;
}

async function write(graphql, mutation, variables, name) {
  const errors = (await callShopify(graphql, mutation, variables))[name].userErrors;
  if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
}

/** Writes a plan's changes. Returns { updated, problems }. */
export async function applyStock(graphql, changes, location) {
  const problems = [];
  let updated = 0;
  const sets = [];
  for (const change of changes) {
    try {
      if (!change.tracked) await write(graphql, TRACK, { id: change.itemId }, "inventoryItemUpdate");
      if (change.from === null) {
        const variables = { inventoryItemId: change.itemId, locationId: location, available: change.to, key: randomUUID() };
        await write(graphql, ACTIVATE, variables, "inventoryActivate");
        updated += 1;
      } else sets.push(change);
    } catch (error) {
      problems.push(`${change.sku}: ${error.message}`);
    }
  }
  for (let at = 0; at < sets.length; at += SETS_AT_ONCE) {
    const chunk = sets.slice(at, at + SETS_AT_ONCE);
    const input = {
      name: "available",
      reason: "correction",
      // changeFromQuantity: refused if the stock moved since it was read, such as by a new order.
      quantities: chunk.map((c) => ({ inventoryItemId: c.itemId, locationId: location, quantity: c.to, changeFromQuantity: c.from })),
    };
    try {
      await write(graphql, SET, { input, key: randomUUID() }, "inventorySetQuantities");
      updated += chunk.length;
    } catch (error) {
      problems.push(`${chunk[0].sku} to ${chunk.at(-1).sku} were not changed: ${error.message}. Upload the file again.`);
    }
  }
  return { updated, problems };
}

const EXPORT = `#graphql
  query CfsStockExport($query: String, $location: ID!, $after: String) {
    productVariants(first: 250, query: $query, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        sku
        title
        product { id title }
        inventoryItem { inventoryLevel(locationId: $location) { quantities(names: ["available"]) { quantity } } }
      }
    }
  }`;

/** Stock sheet rows for every variant with a SKU, of one brand or all, or of one collection. */
export async function stockRows(graphql, { brand, collection, location }) {
  let query = brand ? `vendor:"${brand.replace(/["\\]/g, "\\$&")}"` : "";
  if (collection) {
    const wanted = collection.toLowerCase();
    const found = (await listCollections(graphql)).find((c) => c.title.toLowerCase() === wanted);
    if (!found) return null;
    query = [query, `collection:${found.id.split("/").pop()}`].filter(Boolean).join(" AND ");
  }
  const rows = [];
  let after = null;
  do {
    const { productVariants: page } = await callShopify(graphql, EXPORT, { query, location, after });
    for (const v of page.nodes) {
      if (!v.sku) continue;
      const quantity = v.inventoryItem.inventoryLevel?.quantities[0]?.quantity;
      rows.push({ SKU: v.sku, Product: v.product.title, Size: v.title, Stock: quantity ?? "" });
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return rows;
}
