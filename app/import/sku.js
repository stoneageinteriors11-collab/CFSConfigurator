// The shapes of a CFS SKU. Products made with CFS have UD-<product ID>-<size ID>. New products have
// CFS<BRAND>-0018-0001: the product's own SKU, then the size. A product is known by its "key": the
// numeric product ID for the first shape, the product SKU for the second.
const OLD = /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-(\d+))?$/;
const BRAND = /^(CFS[A-Z0-9]+-\d+)(?:-(\d+))?$/;
const KEY = /^(?:\d+|CFS[A-Z0-9]+-\d+)$/;

/** { key, size } for a CFS SKU (size is undefined for a product's own SKU), or null. */
export function parseSku(sku) {
  const text = String(sku ?? "");
  const old = OLD.exec(text);
  if (old) return { key: old[1], size: old[2] };
  const brand = BRAND.exec(text);
  if (brand) return { key: brand[1], size: brand[2] === undefined ? undefined : String(Number(brand[2])) };
  return null;
}

export const isProductKey = (text) => KEY.test(String(text ?? ""));

/** Shopify's search text for the variants of a product key. */
export function skuSearch(key) {
  if (/^\d+$/.test(key)) return `sku:CFS-${key}-* OR sku:UD-${key}-* OR sku:CFS-TYPE-${key}-* OR sku:CFS-${key} OR sku:UD-${key}`;
  return `sku:${key}-*`;
}
