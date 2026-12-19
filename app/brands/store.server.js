// Brands made in the app, kept in the database. The existing CFS brands are listed from a file.
import { cfsBrands, nextBrandId, sameName } from "./rules.js";

const TRIES = 5;

/** CFS brands first, then the ones made here, each with its Shopify state. */
export async function listBrands(db, shop) {
  const made = await db.brand.findMany({ where: { shop }, orderBy: { brandId: "asc" } });
  return [
    ...cfsBrands.map((b) => ({ brandId: b.id, name: b.name, shopifyId: null, syncError: null, fromCfs: true })),
    ...made
      .sort((a, b) => a.brandId - b.brandId)
      .map((b) => ({ brandId: b.brandId, name: b.name, shopifyId: b.shopifyId ?? null, syncError: b.syncError ?? null, fromCfs: false })),
  ];
}

/** Saves a new brand under the next free ID. Returns { brandId }. */
export async function createBrand(db, shop, { name, data, createdBy = null }) {
  const trimmed = String(name ?? "").trim();
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const existing = await listBrands(db, shop);
    if (existing.some((b) => sameName(b.name, trimmed))) throw new Error(`A brand called "${trimmed}" already exists`);
    const brandId = nextBrandId(existing.map((b) => b.brandId));
    try {
      await db.brand.create({ data: { shop, brandId, name: trimmed, data, createdBy } });
      return { brandId };
    } catch (error) {
      if (error?.code !== "P2002") throw error;
    }
  }
  throw new Error("Another brand was saved at the same moment; try again");
}

/** Records that the brand reached Shopify (shopifyId) or why it did not (error). */
export async function markSynced(db, shop, brandId, { shopifyId = null, error = null }) {
  await db.brand.update({
    where: { shop_brandId: { shop, brandId } },
    data: { shopifyId, syncError: error },
  });
}
