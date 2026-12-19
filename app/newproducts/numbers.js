// The numbering of new products: Product IDs follow CFS's last one, SKUs are CFS<BRAND>-0001.

/** The last Product ID CFS gave out (highest in its products export). New products start after it. */
export const LAST_CFS_PRODUCT_ID = 1286134;

const pad = (n) => String(n).padStart(4, "0");

/** ("CFSTEST", 1) -> "CFSTEST-0001". */
export const productSku = (prefix, n) => `${prefix}-${pad(n)}`;

/** ("CFSTEST-0001", 2) -> "CFSTEST-0001-0002". */
export const variantSku = (sku, n) => `${sku}-${pad(n)}`;

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The highest product number in skus for this prefix, such as 11638 for CFSRAUCH-11638. 0 if none. */
export function highestSkuNumber(prefix, skus) {
  const pattern = new RegExp(`^${escape(prefix)}-(\\d+)$`);
  let highest = 0;
  for (const sku of skus) {
    const found = pattern.exec(sku ?? "");
    if (found) highest = Math.max(highest, Number(found[1]));
  }
  return highest;
}
