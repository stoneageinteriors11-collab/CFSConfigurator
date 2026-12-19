// The numbering and naming rules for brands. Pure, so they are easy to test.

/** The last brand ID CFS gave out (its brands export ends here). New brands start after it. */
export const LAST_CFS_BRAND_ID = 384;

/** The ID for a new brand: one more than the highest there is, or than the last CFS brand. */
export function nextBrandId(ids) {
  return Math.max(LAST_CFS_BRAND_ID, ...ids) + 1;
}

/** "Furniture & Co." -> "CFSFURNITURECO", the start of the SKUs of that brand's products. */
export function brandPrefix(name) {
  const letters = String(name ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!letters) throw new Error("Brand name has no letters or digits");
  return `CFS${letters}`;
}

const squash = (name) => String(name ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export function sameName(a, b) {
  return squash(a) === squash(b);
}

/**
 * The brands: shopBrands are the cfs_brand entries in Shopify, dbBrands the ones saved here (some
 * may not have reached Shopify yet), vendors the vendor names on products. Each brand once.
 * Returns [{ brandId, name, shopifyId, syncError, isVendor }], vendors with no ID first, then by ID.
 */
export function mergeBrands(shopBrands, dbBrands, vendors) {
  const byId = new Map();
  for (const b of shopBrands) byId.set(b.brandId, { brandId: b.brandId, name: b.name, shopifyId: b.shopifyId ?? null, syncError: null, isVendor: false });
  for (const b of dbBrands)
    if (!byId.has(b.brandId))
      byId.set(b.brandId, { brandId: b.brandId, name: b.name, shopifyId: b.shopifyId ?? null, syncError: b.syncError ?? null, isVendor: false });
  const items = [...byId.values()];
  for (const vendor of vendors) {
    const match = items.find((b) => sameName(b.name, vendor));
    if (match) match.isVendor = true;
    else items.push({ brandId: null, name: vendor, shopifyId: null, syncError: null, isVendor: true });
  }
  return items.sort((a, b) => (a.brandId ?? -1) - (b.brandId ?? -1));
}

/** Rows read from a CFS brands export (columns iBrandId and vTitle) -> { rows: [{ id, name }], errors }. */
export function parseBrandRows(objects) {
  const first = objects[0] ?? {};
  if (!("iBrandId" in first) || !("vTitle" in first))
    return { rows: [], errors: ["The file needs the columns iBrandId and vTitle, as in the CFS brands export"] };
  const rows = [];
  const errors = [];
  const seen = new Set();
  objects.forEach((o, index) => {
    const line = index + 2;
    const rawId = String(o.iBrandId ?? "").trim();
    const name = String(o.vTitle ?? "").trim();
    if (!rawId && !name) return;
    if (!/^\d+$/.test(rawId)) return errors.push(`Row ${line}: the brand ID "${rawId}" is not a number`);
    const id = Number(rawId);
    if (!name) return errors.push(`Row ${line}: brand ${id} has no name`);
    if (seen.has(id)) return errors.push(`Row ${line}: brand ID ${id} is listed twice`);
    seen.add(id);
    rows.push({ id, name });
  });
  return { rows, errors };
}
