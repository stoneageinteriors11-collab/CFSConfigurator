import assert from "node:assert/strict";
import { test } from "node:test";
import { planStock } from "../../app/import/stock.server.js";
import { cfsStockRows, readCsvRows } from "../../app/import/stock-file.js";

const PRODUCT_FILE = "vSKU,Item Number,Next Available Date,inOutStock,OnHand,Delivery Time\nCFS-001,TF-905-WH,16-May,OUT OF STOCK,1,3-4 Week\n";
const VARIANT_FILE = "iProAttrId,iProductId,vOnHand,vOnWater,vDueDate,vinOutStock,Delivery Time\n22,7,4,1,28-May-19,IN STOCK,3-4 Weeks\n";

test("both CFS files are read", () => {
  const [product] = cfsStockRows(readCsvRows(PRODUCT_FILE)).rows;
  assert.deepEqual([product.productCode, product.quantity, product.info.inoutstock], ["CFS-001", 1, "OUT OF STOCK"]);
  const [variant] = cfsStockRows(readCsvRows(VARIANT_FILE)).rows;
  assert.deepEqual([variant.skus[0], variant.quantity, variant.info.on_water_stock], ["UD-7-22", 4, "1"]);
  assert.equal(cfsStockRows(readCsvRows("a,b\n1,2\n")), null);
});

test("the variant file changes the variant with that product and option ID", async () => {
  const variant = {
    id: "v1", sku: "UD-7-22", title: "Small", product: { title: "Oak" }, metafields: { nodes: [] },
    inventoryItem: { id: "i1", tracked: true, inventoryLevel: { quantities: [{ quantity: 4 }] } },
  };
  const graphql = async () => ({
    json: async () => ({ data: { productVariants: { pageInfo: { hasNextPage: false }, nodes: [variant] } } }),
  });
  const plan = await planStock(graphql, Buffer.from(VARIANT_FILE), "loc");
  assert.deepEqual(plan.errors, []);
  assert.equal(plan.changes[0].to, null, "the quantity is already right");
  assert.ok(plan.changes[0].details.some((d) => d.key === "delivery_time" && d.ownerId === "v1"));
});
