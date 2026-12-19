// The numbering and naming rules for brands. Pure, so they are easy to test.
import { cfsBrands } from "./cfs-brands.js";

export const LAST_CFS_BRAND_ID = Math.max(...cfsBrands.map((b) => b.id));
export { cfsBrands };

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
