// Fresh CFS-style product IDs for products made after CFS has stopped. They start well above the
// IDs CFS used, and are counted in the shop itself, so nobody can be given the same one twice.
import { LAST_CFS_PRODUCT_ID } from "../newproducts/numbers.js";
import { callShopify } from "./shopify-writes.server.js";

export const FIRST_NEW_ID = LAST_CFS_PRODUCT_ID + 1;
export const MAX_IDS_AT_ONCE = 5000;
const TRIES = 5;

const READ = `#graphql
  query CfsNextProductId {
    shop { id metafield(key: "next_product_id") { value compareDigest } }
  }`;

const WRITE = `#graphql
  mutation CfsSaveNextProductId($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) { userErrors { message code } }
  }`;

/** Reserves count IDs. Returns { first, last }. */
export async function reserveProductIds(graphql, count) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_IDS_AT_ONCE)
    throw new Error(`Ask for 1 to ${MAX_IDS_AT_ONCE} IDs`);
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const { shop } = await callShopify(graphql, READ, {});
    const first = Math.max(FIRST_NEW_ID, Number(shop.metafield?.value) || 0);
    const last = first + count - 1;
    const { metafieldsSet } = await callShopify(graphql, WRITE, {
      metafields: [
        {
          ownerId: shop.id,
          key: "next_product_id",
          type: "number_integer",
          value: String(last + 1),
          // Refused when someone else took IDs since it was read; then it is read again.
          compareDigest: shop.metafield?.compareDigest ?? null,
        },
      ],
    });
    if (!metafieldsSet.userErrors.length) return { first, last };
    if (attempt === TRIES) throw new Error(metafieldsSet.userErrors.map((e) => e.message).join("; "));
  }
  throw new Error("Could not reserve IDs");
}
