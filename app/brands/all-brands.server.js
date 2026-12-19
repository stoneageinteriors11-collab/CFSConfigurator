// The brands as Shopify has them, for the page and for saving.
import prisma from "../db.server";
import { listVendors } from "../import/details.server.js";
import { mergeBrands } from "./rules.js";
import { listShopBrands } from "./shop-brands.server.js";
import { listBrands } from "./store.server.js";

/** The brands as Shopify has them (its vendors and cfs_brand entries) plus the ones saved here. */
export async function allBrands(admin, shop) {
  const [inShopify, saved, vendors] = await Promise.all([
    listShopBrands(admin.graphql),
    listBrands(prisma, shop),
    listVendors(admin.graphql),
  ]);
  return { inShopify, brands: mergeBrands(inShopify, saved, vendors), vendors };
}
