// The variants of a shop product that are really choices (fabrics, accessories): backing them up
// and removing them. Runs in the browser and on the server.

const COLUMNS = [
  ["Handle", (v) => v.product?.handle],
  ["Product", (v) => v.product?.title],
  ["Variant ID", (v) => v.id],
  ["SKU", (v) => v.sku],
  ["Variant", (v) => v.title],
  ["Options", (v) => (v.selectedOptions ?? []).map((o) => `${o.name}: ${o.value}`).join("; ")],
  ["Price", (v) => v.price],
  ["Compare at price", (v) => v.compareAtPrice],
  ["Cost price", (v) => v.inventoryItem?.unitCost?.amount],
  ["Barcode", (v) => (v.barcodes?.nodes ?? []).map((b) => b.value).join("; ")],
  ["Quantity", (v) => v.inventoryQuantity],
  ["When sold out", (v) => v.inventoryPolicy],
  ["Taxable", (v) => v.taxable],
  ["Weight", (v) => {
    const weight = v.inventoryItem?.measurement?.weight;
    return weight ? `${weight.value} ${weight.unit}` : "";
  }],
  ["Image", (v) => v.media?.nodes[0]?.preview?.image?.url],
];

const cell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

/** CSV text of full variant records, one row each. */
export function backupCsv(variants) {
  const rows = [COLUMNS.map(([head]) => head), ...variants.map((v) => COLUMNS.map(([, read]) => read(v)))];
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

/**
 * removals: what convertFroogle listed. Deletes only variants that are both on that list and
 * confirmed. deleteVariants(productId, variantIds) throws when Shopify refuses.
 */
export async function removeExtras(removals, confirmed, deleteVariants) {
  const wanted = new Set(confirmed);
  let deleted = 0;
  const failed = [];
  for (const removal of removals) {
    const ids = removal.variants.map((v) => v.id).filter((id) => wanted.has(id));
    if (!ids.length) continue;
    try {
      await deleteVariants(removal.productId, ids);
      deleted += ids.length;
    } catch (error) {
      failed.push({ name: removal.name, reason: error.message });
    }
  }
  return { deleted, failed };
}
