// Finds the Shopify product for each CFS product ID through its variant SKUs
// ({PREFIX}-{productId}-{sizeId}, or {PREFIX}-{productId} for a product with no sizes). Read only.
import { loadConfigurableProduct } from "../pricing/load-product.server.js";
import { sizeIdOf } from "./build-product.js";
import { callShopify } from "./shopify-writes.server.js";

export const VARIANTS_BY_SKU_QUERY = `#graphql
  query CfsImportVariantsBySku($query: String!) {
    productVariants(first: 250, query: $query) {
      pageInfo { hasNextPage }
      nodes { sku product { id variants(first: 1) { nodes { sku } } } }
    }
  }`;

const PARTIAL =
  "Shopify returned only part of this product (over 250 sizes, or its choices could not all be read)";

async function findOne(graphql, id) {
  const query = `sku:CFS-${id}-* OR sku:UD-${id}-* OR sku:CFS-TYPE-${id}-* OR sku:CFS-${id} OR sku:UD-${id}`;
  const data = await callShopify(graphql, VARIANTS_BY_SKU_QUERY, { query });
  const variants = data?.productVariants;
  if (!variants) return { error: PARTIAL };
  if (variants.pageInfo.hasNextPage) return { error: PARTIAL };

  // Shopify's search matches loosely, so only exact SKU patterns count.
  const mine = (sku) => Boolean(sizeIdOf(sku, id)) || sku === `UD-${id}` || sku === `CFS-${id}`;
  // A colour is also listed on the other colours' pages; its own page is the one it comes first on.
  const productIds = new Set(
    variants.nodes
      .filter((v) => mine(v.sku) && mine(v.product.variants?.nodes[0]?.sku ?? v.sku))
      .map((v) => v.product.id),
  );
  if (productIds.size === 0)
    return {
      error: `No Shopify product has sizes with SKUs like CFS-${id}-<size ID>`,
      missing: true,
    };
  if (productIds.size > 1)
    return {
      error: "Sizes with this product ID are on more than one Shopify product",
    };

  const product = await loadConfigurableProduct(graphql, [...productIds][0]);
  return product ? { product } : { error: PARTIAL };
}

const AT_ONCE = 4;

/** Map of CFS product ID to { product } or { error }, in the order given. */
export async function findProducts(graphql, cfsProductIds) {
  const ids = [...new Set(cfsProductIds)];
  const found = new Map(ids.map((id) => [id, null]));
  const waiting = [...ids];
  const worker = async () => {
    for (let id = waiting.shift(); id !== undefined; id = waiting.shift()) {
      try {
        found.set(id, await findOne(graphql, id));
      } catch {
        // A rate limit or network hiccup affects this product only, not the whole preview.
        found.set(id, { error: "Shopify could not be read for this product just now; try again" });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, ids.length) }, worker));
  return found;
}
