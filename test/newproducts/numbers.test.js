import assert from "node:assert/strict";
import { test } from "node:test";
import { highestSkuNumber, LAST_CFS_PRODUCT_ID, productSku, variantSku } from "../../app/newproducts/numbers.js";
import { FIRST_NEW_ID } from "../../app/import/product-ids.server.js";

test("product and variant SKUs are padded to four digits and grow past them", () => {
  assert.equal(productSku("CFSTEST", 1), "CFSTEST-0001");
  assert.equal(productSku("CFSRAUCH", 11639), "CFSRAUCH-11639");
  assert.equal(variantSku("CFSTEST-0001", 2), "CFSTEST-0001-0002");
});

test("the highest number counts only that brand's product SKUs", () => {
  const skus = ["CFSRAUCH-9199", "CFSRAUCH-11638", "CFSRF-520", "CFSRAUCH-11638-0002"];
  assert.equal(highestSkuNumber("CFSRAUCH", skus), 11638);
  assert.equal(highestSkuNumber("CFSNEW", []), 0);
  assert.equal(highestSkuNumber("CFSBED", ["CFSBEDS-0009"]), 0);
});

test("new product IDs start after the last CFS one", () => {
  assert.equal(LAST_CFS_PRODUCT_ID, 1286134);
  assert.equal(FIRST_NEW_ID, 1286135);
});
