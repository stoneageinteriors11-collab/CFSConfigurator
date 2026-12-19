// What Prepare needs to know from Shopify: the SKUs already used, and each brand's highest number.
import { callShopify } from "../import/shopify-writes.server.js";
import { brandPrefix } from "../brands/rules.js";
import { highestSkuNumber } from "./numbers.js";

const BRAND_PRODUCTS = `#graphql
  query CfsBrandProducts($query: String!, $after: String) {
    products(first: 250, query: $query, after: $after) {
      nodes { metafield(namespace: "custom", key: "cfssku") { value } }
      pageInfo { hasNextPage endCursor }
    }
  }`;

/** The CFS SKUs of a brand's products, found through the product's cfssku field. */
async function brandSkus(graphql, name) {
  const skus = [];
  let after = null;
  do {
    const { products } = await callShopify(graphql, BRAND_PRODUCTS, { query: `vendor:'${name.replace(/'/g, "\\'")}'`, after });
    for (const node of products.nodes) if (node.metafield?.value) skus.push(node.metafield.value);
    after = products.pageInfo.hasNextPage ? products.pageInfo.endCursor : null;
  } while (after);
  return skus;
}

/** brands: the brands the files use, [{ brandId, name }]. Returns { takenSkus, highestByPrefix }. */
export async function loadContext(graphql, brands) {
  const takenSkus = [];
  const highestByPrefix = {};
  for (const brand of brands) {
    const skus = await brandSkus(graphql, brand.name);
    takenSkus.push(...skus);
    const prefix = brandPrefix(brand.name);
    highestByPrefix[prefix] = Math.max(highestByPrefix[prefix] ?? 0, highestSkuNumber(prefix, skus));
  }
  return { takenSkus, highestByPrefix };
}
