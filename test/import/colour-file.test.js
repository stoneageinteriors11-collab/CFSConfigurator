import assert from "node:assert/strict";
import { test } from "node:test";
import { colourRows, parseColours } from "../../app/import/colour-file.server.js";
import { reserveProductIds } from "../../app/import/product-ids.server.js";
import { productDiff } from "../../app/import/update.js";

const detail = (id, title, sizes) => ({
  title,
  options: [{ name: "Size" }],
  variants: sizes.map(([size, price], at) => ({ sku: `UD-${id}-${at + 1}`, title: size, price, compareAtPrice: null, inventoryPolicy: "CONTINUE", media: { nodes: [] } })),
});

test("colours and ids are read, and bad ones are refused", () => {
  assert.deepEqual(parseColours("500=White, 501 = Grey").pairs, [{ id: "500", colour: "White" }, { id: "501", colour: "Grey" }]);
  assert.match(parseColours("500=White").error, /at least two/);
  assert.match(parseColours("500=White, 501=white").error, /same colour/);
  assert.match(parseColours("500 White, 501=Grey").error, /500=White/);
});

test("each page lists its own colour first, then the others, under their SKUs", () => {
  const pairs = [{ id: "500", colour: "White" }, { id: "501", colour: "Grey" }];
  const made = colourRows(pairs, [detail("500", "Milan White", [["160cm", "10"], ["180cm", "12"]]), detail("501", "Milan Grey", [["160cm", "11"]])]);
  assert.deepEqual(made.products.map((p) => p["Option name"]), ["Color; Size", "Color; Size"]);
  const grey = made.variants.filter((v) => v["Product ID"] === "501");
  assert.deepEqual(grey.map((v) => [v.Name, v.SKU, v.Price]), [["Grey / 160cm", "UD-501-1", "11.00"], ["White / 160cm", "UD-500-1", "10.00"], ["White / 180cm", "UD-500-2", "12.00"]]);
  assert.equal(made.variants.filter((v) => v["Product ID"] === "500").length, 3);
});

test("the file adds the colour option to a product that has only sizes, and renames nothing", () => {
  const pairs = [{ id: "500", colour: "White" }, { id: "501", colour: "Grey" }];
  const made = colourRows(pairs, [detail("500", "Milan White", [["160cm", "10"]]), detail("501", "Milan Grey", [["160cm", "11"]])]);
  const rows = made.variants.filter((v) => v["Product ID"] === "500");
  const product = {
    id: "500", title: "", description: "", vendor: "", productType: "", tags: [], seoTitle: "", seoDescription: "",
    optionName: "Color; Size", optionNameGiven: "Color; Size", code: "",
    variants: rows.map((r) => ({ sizeId: r["Size ID"], name: r.Name, sku: r.SKU, skuGiven: true, price: r.Price, compareAt: "", cost: "", barcode: "", weight: "", picture: "", madeToOrder: null })),
  };
  const shop = {
    title: "Milan White", descriptionHtml: "", vendor: "", productType: "", tags: [], seo: {},
    options: [{ id: "o", name: "Size", optionValues: [{ id: "v", name: "160cm" }] }],
    variants: [{ id: "1", sku: "UD-500-1", title: "160cm", price: "10.00", inventoryPolicy: "CONTINUE", selectedOptions: [{ name: "Size", value: "160cm" }] }],
  };
  const diff = productDiff(product, shop);
  assert.deepEqual(diff.problems, []);
  assert.equal(diff.option, null);
  assert.deepEqual(diff.newOptions, [{ name: "Color", values: [{ name: "White" }] }]);
  assert.deepEqual(diff.added.map((v) => v.inventoryItem.sku), ["UD-501-1"]);
});

test("ids start above the CFS ones and are handed out in turn", async () => {
  let stored = null;
  const graphql = async (query, { variables }) => {
    const data = query.includes("metafieldsSet")
      ? ((stored = variables.metafields[0].value), { metafieldsSet: { userErrors: [] } })
      : { shop: { id: "gid://shop", metafield: stored ? { value: stored, compareDigest: "d" } : null } };
    return { json: async () => ({ data }) };
  };
  assert.deepEqual(await reserveProductIds(graphql, 3), { first: 1286135, last: 1286137 });
  assert.deepEqual(await reserveProductIds(graphql, 1), { first: 1286138, last: 1286138 });
  await assert.rejects(reserveProductIds(graphql, 0), /1 to 5000/);
});
