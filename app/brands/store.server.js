// Brands made in the app, kept in the database until Shopify has them. The list of brands as a
// whole comes from Shopify (see shop-brands.server.js).
import { nextBrandId, sameName } from "./rules.js";

const TRIES = 5;

/** The brands saved here, each with its Shopify state. */
export async function listBrands(db, shop) {
  const made = await db.brand.findMany({ where: { shop }, orderBy: { brandId: "asc" } });
  return made
    .sort((a, b) => a.brandId - b.brandId)
    .map((b) => ({ brandId: b.brandId, name: b.name, shopifyId: b.shopifyId ?? null, syncError: b.syncError ?? null }));
}

/**
 * Saves a new brand under the next free ID. known: the brands already in Shopify, [{ brandId, name }],
 * so the ID follows them and the name is not taken twice. Returns { brandId }.
 */
export async function createBrand(db, shop, { name, data, createdBy = null, known = [] }) {
  const trimmed = String(name ?? "").trim();
  if (known.some((b) => sameName(b.name, trimmed))) throw new Error(`A brand called "${trimmed}" already exists`);
  for (let attempt = 1; attempt <= TRIES; attempt += 1) {
    const saved = await listBrands(db, shop);
    if (saved.some((b) => sameName(b.name, trimmed))) throw new Error(`A brand called "${trimmed}" already exists`);
    const ids = [...known, ...saved].map((b) => b.brandId).filter((id) => id !== null);
    const brandId = nextBrandId(ids);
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
