// Stock quantities: the Stock sheet's rows are matched to variants by SKU, compared, and set at one
// location. Needs the read_locations and write_inventory scopes.
import { randomUUID } from "node:crypto";
import { callShopify } from "./shopify-writes.server.js";
import { readWorkbook } from "./spreadsheet.server.js";
import { cfsStockRows, readCsvRows } from "./stock-file.js";

export const MAX_STOCK_ROWS = 2000;
const SKUS_AT_ONCE = 40;
const PRODUCTS_AT_ONCE = 10;
const SETS_AT_ONCE = 250;

const LOCATIONS = `#graphql
  query CfsLocations { locations(first: 50) { nodes { id name } } }`;

const VARIANT = `#graphql
  fragment CfsStockVariant on ProductVariant {
    id
    sku
    title
    product { title }
    metafields(first: 10, namespace: "custom") { nodes { key value } }
    inventoryItem { id tracked inventoryLevel(locationId: $location) { quantities(names: ["available"]) { quantity } } }
  }`;

const PRODUCT_CODES = `#graphql
  query CfsProductCodes($after: String) {
    products(first: 250, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { id code: metafield(namespace: "custom", key: "cfssku") { value } }
    }
  }`;

const BY_PRODUCT = `#graphql
  ${VARIANT}
  query CfsStockByProduct($ids: [ID!]!, $location: ID!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        metafields(first: 10, namespace: "custom") { nodes { key value } }
        variants(first: 30) { nodes { ...CfsStockVariant } }
      }
    }
  }`;

const DEFINITIONS = `#graphql
  query CfsStockDefinitions($ownerType: MetafieldOwnerType!) {
    metafieldDefinitions(first: 100, ownerType: $ownerType, namespace: "custom") { nodes { key type { name } } }
  }`;

const SET_DETAILS = `#graphql
  mutation CfsSetStockDetails($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) { userErrors { message } }
  }`;

const BY_SKU = `#graphql
  ${VARIANT}
  query CfsStockBySku($query: String!, $location: ID!, $after: String) {
    productVariants(first: 50, query: $query, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { ...CfsStockVariant }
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

/** Map CFS product code -> [{ product, variant }]: the products carrying it, and their only variant. */
async function productsByCode(graphql, codes, location) {
  const wanted = new Set(codes);
  const ids = new Map();
  let after = null;
  do {
    const { products: page } = await callShopify(graphql, PRODUCT_CODES, { after });
    for (const node of page.nodes) if (wanted.has(node.code?.value)) ids.set(node.id, node.code.value);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  const found = new Map(codes.map((code) => [code, []]));
  const all = [...ids.keys()];
  for (let at = 0; at < all.length; at += PRODUCTS_AT_ONCE) {
    const { nodes } = await callShopify(graphql, BY_PRODUCT, { ids: all.slice(at, at + PRODUCTS_AT_ONCE), location });
    for (const product of nodes.filter(Boolean)) found.get(ids.get(product.id)).push(product);
  }
  return found;
}

/** The sheet's or CSV file's rows. Returns { rows, errors } or { refused }. */
async function readRows(bytes) {
  // An .xlsx file is a zip; anything else is read as CSV.
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    const csv = readCsvRows(bytes.toString("utf8"));
    if (csv.length > MAX_STOCK_ROWS) return { refused: `The file has more than ${MAX_STOCK_ROWS} rows; split it` };
    return cfsStockRows(csv) ?? { refused: "This is not one of the two CFS stock files" };
  }
  const sheet = await readWorkbook(bytes);
  if (sheet.errors.length) return { rows: [], errors: sheet.errors };
  if (!sheet.stock.length) return { refused: "The file has no Stock sheet rows" };
  if (sheet.stock.length > MAX_STOCK_ROWS) return { refused: `The file has more than ${MAX_STOCK_ROWS} rows; split it` };
  const { rows, errors } = checkStockRows(sheet.stock);
  return { rows: rows.map((r) => ({ ...r, label: r.sku, skus: [r.sku], info: {} })), errors };
}

/** The details of a row that differ from what the variant or product holds. */
function detailChanges(owner, info) {
  const now = new Map((owner.metafields?.nodes ?? []).map((m) => [m.key, m.value]));
  return Object.entries(info)
    .filter(([key, value]) => now.get(key) !== value)
    .map(([key, value]) => ({ ownerId: owner.id, key, value }));
}

/** What the file would change. Returns { errors, changes, unchanged, unknown }. */
export async function planStock(graphql, bytes, location) {
  const empty = { errors: [], changes: [], unchanged: 0, unknown: [] };
  const refused = (message) => ({ ...empty, errors: [{ sheet: null, row: null, message }] });
  if (!location) return refused("Choose a location first");
  const read = await readRows(bytes);
  if (read.refused) return refused(read.refused);
  const plan = { ...empty, errors: [...read.errors] };
  const skus = read.rows.flatMap((r) => r.skus ?? []);
  const codes = read.rows.flatMap((r) => (r.productCode ? [r.productCode] : []));
  const byCode = codes.length ? await productsByCode(graphql, codes, location) : new Map();

  // A product code names one product: its own variant is the one like its first, not another colour.
  const ownSku = new Map();
  const refusedCodes = new Set();
  for (const { row, productCode } of read.rows.filter((r) => r.productCode)) {
    const products = byCode.get(productCode);
    const fail = (message) => {
      refusedCodes.add(productCode);
      plan.errors.push({ sheet: "Stock", row, message });
    };
    if (products.length > 1) fail(`${productCode} is on ${products.length} products in the shop`);
    else if (products.length) {
      const variants = products[0].variants.nodes;
      const owner = (sku) => /-(\d+)/.exec(sku ?? "")?.[1];
      const own = variants.filter((v) => owner(v.sku) === owner(variants[0].sku));
      if (own.length > 1) fail(`${productCode} has several sizes; use the variant stock file for it`);
      else ownSku.set(productCode, own[0].sku);
    }
  }

  const bySku = await variantsBySku(graphql, [...new Set([...skus, ...ownSku.values()])], location);

  for (const { row, label, skus: wanted, productCode, quantity, info } of read.rows) {
    if (productCode && refusedCodes.has(productCode)) continue;
    // A SKU is on every colour's page, and all of them hold the same stock.
    const variants = (productCode ? [ownSku.get(productCode)] : wanted).flatMap((sku) => bySku.get(sku) ?? []);
    if (!variants.length) {
      plan.unknown.push(label);
      continue;
    }
    if (!productCode && new Set(variants.map((v) => v.sku)).size > 1) {
      plan.errors.push({ sheet: "Stock", row, message: `${label} matches more than one SKU in the shop` });
      continue;
    }
    for (const [at, variant] of variants.entries()) {
      const item = variant.inventoryItem;
      // null: the variant is not stocked at this location yet.
      const current = item.inventoryLevel?.quantities[0]?.quantity ?? null;
      const stocking = quantity !== null && (current !== quantity || !item.tracked);
      // Product details belong to the product named by the code, so they are saved once.
      const owner = productCode ? byCode.get(productCode)[0] : variant;
      const details = productCode && at > 0 ? [] : detailChanges(owner, info);
      if (!stocking && !details.length) plan.unchanged += 1;
      else
        plan.changes.push({
          sku: label,
          title: `${variant.product.title}: ${variant.title}`,
          itemId: item.id,
          tracked: item.tracked,
          from: current,
          to: stocking ? quantity : null,
          details,
          detailOwner: productCode ? "PRODUCT" : "PRODUCTVARIANT",
        });
    }
  }
  return plan;
}

/** Saves delivery time and the like, 25 at a time, in the type the shop's definition asks for. */
async function writeDetails(graphql, changes, problems) {
  for (const ownerType of ["PRODUCT", "PRODUCTVARIANT"]) {
    const all = changes.filter((c) => c.detailOwner === ownerType).flatMap((c) => c.details ?? []);
    if (!all.length) continue;
    const { metafieldDefinitions } = await callShopify(graphql, DEFINITIONS, { ownerType });
    const types = new Map(metafieldDefinitions.nodes.map((d) => [d.key, d.type.name]));
    for (let at = 0; at < all.length; at += 25) {
      const metafields = all
        .slice(at, at + 25)
        .map((m) => ({ ...m, namespace: "custom", type: types.get(m.key) ?? "single_line_text_field" }));
      try {
        await write(graphql, SET_DETAILS, { metafields }, "metafieldsSet");
      } catch (error) {
        problems.push(`Delivery and status details were not all saved: ${error.message}`);
      }
    }
  }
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
  for (const change of changes.filter((c) => c.to !== null)) {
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
  const failed = problems.length;
  await writeDetails(graphql, changes, problems);
  // Products or sizes whose only change was a detail count as updated too.
  if (problems.length === failed) updated += changes.filter((c) => c.to === null).length;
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

/** Stock sheet rows for every variant with a SKU, of one brand or all. */
export async function stockRows(graphql, { brand, location }) {
  const query = brand ? `vendor:"${brand.replace(/["\\]/g, "\\$&")}"` : "";
  const rows = [];
  const listed = new Set();
  let after = null;
  do {
    const { productVariants: page } = await callShopify(graphql, EXPORT, { query, location, after });
    for (const v of page.nodes) {
      if (!v.sku || listed.has(v.sku)) continue;
      listed.add(v.sku);
      const quantity = v.inventoryItem.inventoryLevel?.quantities[0]?.quantity;
      rows.push({ SKU: v.sku, Product: v.product.title, Size: v.title, Stock: quantity ?? "" });
    }
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return rows;
}
