import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { exportRows, sheetValues } from "../../app/import/export-rows.js";
import { prepareImport } from "../../app/import/preview.server.js";
import { addVariantPictures } from "../../app/import/size-pictures.server.js";
import { readWorkbook, writeWorkbook } from "../../app/import/spreadsheet.server.js";
import { fakeShop } from "./fake-shop.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), "utf8"));
const naturalGold = { ...load("natural-gold"), title: "Natural Gold" };
const NG = "146477";
const [first, second] = naturalGold.variants;
const sizeOf = (variant) => naturalGold.modelCards[variant.sku].source_id;
const DRAWING = "https://example.com/drawing.jpg";
const PHOTO = "https://example.com/photo.jpg";
const inspect = async (url) => {
  if (url.endsWith("broken.jpg")) throw new Error("the link answered 404");
  return url === DRAWING;
};

const row = (size, url, show = "") => ({ "CFS product ID": NG, "Size ID": size, "Image URL": url, "Show in gallery": show });
const sheet = (sizes) => {
  const rows = sheetValues(NG, exportRows(NG, naturalGold));
  return writeWorkbook(rows.groups, rows.choices, sizes);
};
const run = async (sizes, products = [naturalGold]) =>
  prepareImport(fakeShop(products), await sheet(sizes), { inspect });

test("a sheet without a Sizes sheet reads as before", async () => {
  const read = await readWorkbook(await sheet());
  assert.deepEqual(read.errors, []);
  assert.deepEqual(read.sizes, []);
});

test("a drawing goes on the size card only; a photo also goes in the gallery", async () => {
  const { preview, plans } = await run([row(sizeOf(first), DRAWING), row(sizeOf(second), PHOTO)]);
  assert.deepEqual(preview.errors, []);
  const [product] = preview.products;
  assert.deepEqual(product.pictures.map((p) => [p.sizeId, p.drawing, p.gallery]), [
    [sizeOf(first), true, false],
    [sizeOf(second), false, true],
  ]);
  assert.equal(product.unchanged, false);
  assert.equal(plans[0].product.modelCards[first.sku].image, DRAWING);
  assert.equal(plans[0].product.modelCards[second.sku].image, PHOTO);
  assert.deepEqual(plans[0].pictures, [{ variantId: second.id, url: PHOTO }]);
});

test('"Show in gallery" overrides the picture check', async () => {
  const { plans } = await run([row(sizeOf(first), DRAWING, "Yes"), row(sizeOf(second), PHOTO, "no")]);
  assert.deepEqual(plans[0].pictures, [{ variantId: first.id, url: DRAWING }]);
});

test("a size that already has a picture in Shopify keeps it", async () => {
  const products = [
    {
      ...naturalGold,
      variants: naturalGold.variants.map((v) => (v.id === second.id ? { ...v, media: { nodes: [{ id: "m1" }] } } : v)),
    },
  ];
  const { preview, plans } = await run([row(sizeOf(second), PHOTO)], products);
  assert.deepEqual(plans[0].pictures, []);
  assert.equal(preview.products[0].pictures[0].kept, true);
});

test("bad size rows are errors and block the import", async () => {
  const { preview, plans } = await run([
    row("999", PHOTO),
    row(sizeOf(first), "https://example.com/broken.jpg"),
    row(sizeOf(second), PHOTO, "maybe"),
    row(sizeOf(second), ""),
    { ...row(sizeOf(first), PHOTO), "CFS product ID": "5" },
  ]);
  assert.equal(preview.importable, false);
  assert.deepEqual(plans, []);
  const messages = preview.errors.map((e) => `${e.row}: ${e.message}`).join("\n");
  assert.match(messages, /2: Size 999 is not a size of this product/);
  assert.match(messages, /3: Picture not usable: the link answered 404/);
  assert.match(messages, /4: "Show in gallery" must be Yes, No or blank/);
  assert.match(messages, /5: "Image URL" is empty/);
  assert.match(messages, /6: Product 5 is not on the Groups or Choices sheet/);
});

test("pictures are added to their sizes in one call", async () => {
  const calls = [];
  const graphql = async (query, { variables }) => {
    calls.push(variables);
    return { json: async () => ({ data: { productVariantsBulkUpdate: { userErrors: [] } } }) };
  };
  const items = [{ variantId: "v1", url: PHOTO }, { variantId: "v2", url: PHOTO }];
  assert.deepEqual(await addVariantPictures(graphql, "p1", items), []);
  assert.deepEqual(calls, [
    {
      productId: "p1",
      media: [{ originalSource: PHOTO, mediaContentType: "IMAGE" }],
      variants: [{ id: "v1", mediaSrc: [PHOTO] }, { id: "v2", mediaSrc: [PHOTO] }],
    },
  ]);
  const refusing = async () => ({ json: async () => ({ data: { productVariantsBulkUpdate: { userErrors: [{ message: "no" }] } } }) });
  assert.deepEqual(await addVariantPictures(refusing, "p1", items), ["Size pictures were not added: no"]);
});

test("a new product is labelled after its Shopify option, such as Handle", async () => {
  const fresh = { ...naturalGold, ordinary: true, variantOptions: [{ name: "Handle" }] };
  const { plans } = await run(undefined, [fresh]);
  assert.equal(plans[0].product.workflow.model_label, "Handle");
});
