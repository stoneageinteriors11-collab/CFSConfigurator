import assert from "node:assert/strict";
import { test } from "node:test";
import { checkCatalog } from "../../app/import/catalog.js";
import { prepareImport } from "../../app/import/preview.server.js";
import { readWorkbook, writeWorkbook } from "../../app/import/spreadsheet.server.js";
import { collectionDiff, exportRows, productDiff } from "../../app/import/update.js";

const variant = (id, sku, title, price, extra = {}) => ({
  id,
  sku,
  title,
  price,
  compareAtPrice: null,
  inventoryPolicy: "CONTINUE",
  barcodes: { nodes: [] },
  inventoryItem: { unitCost: null, measurement: { weight: { value: 0, unit: "KILOGRAMS" } } },
  selectedOptions: [{ name: "Size", value: title }],
  ...extra,
});

const shopProduct = () => ({
  id: "gid://shopify/Product/1",
  title: "Oak Chest",
  descriptionHtml: "<p>Solid <b>oak</b>.</p>\n<ul><li>Two drawers</li></ul>",
  vendor: "Rauch",
  productType: "Chest",
  tags: ["Bedroom", "Oak"],
  seo: { title: null, description: null },
  options: [{ id: "o1", name: "Size", optionValues: [{ id: "v1", name: "Small" }, { id: "v2", name: "Large" }] }],
  media: { nodes: [{ image: { url: "https://cdn.test/1.jpg" } }] },
  variants: [
    variant("gid://v/1", "UD-7-1", "Small", "100.00", { compareAtPrice: "130.00" }),
    variant("gid://v/2", "UD-7-2", "Large", "200.00"),
  ],
});

/** The export of the shop product, read back as the upload would, after change() edits the rows. */
async function roundTrip(change = () => {}) {
  const rows = exportRows([shopProduct()]);
  change(rows);
  const sheet = await readWorkbook(await writeWorkbook([], [], [], rows));
  assert.deepEqual(sheet.errors, []);
  const catalog = checkCatalog(sheet);
  assert.deepEqual(catalog.errors, []);
  return catalog.products.get("7");
}

test("uploading an export unchanged changes nothing", async () => {
  const diff = productDiff(await roundTrip(), shopProduct());
  assert.deepEqual(diff.changes, []);
  assert.deepEqual(diff.problems, []);
});

test("changed prices and text are listed and become the update", async () => {
  const product = await roundTrip((rows) => {
    rows.products[0].Title = "Oak Chest of Drawers";
    rows.variants[0].Price = "90";
    rows.variants[1].Name = "Extra Large";
  });
  const diff = productDiff(product, shopProduct());
  assert.deepEqual(diff.changes.map((c) => [c.label, c.from, c.to]), [
    ["Title", "Oak Chest", "Oak Chest of Drawers"],
    ["Small: Price", "100.00", "90.00"],
    ["Large: Name", "Large", "Extra Large"],
  ]);
  assert.deepEqual(diff.fields, { title: "Oak Chest of Drawers" });
  assert.deepEqual(diff.variants, [{ id: "gid://v/1", price: "90.00" }]);
  assert.deepEqual(diff.option, { id: "o1", values: [{ id: "v2", name: "Extra Large" }] });
});

test('a blank cell leaves the value and "-" clears it', async () => {
  const product = await roundTrip((rows) => {
    rows.products[0].Description = "";
    rows.products[0].Tags = "-";
    rows.variants[0]["Compare at price"] = "-";
    rows.variants[0].Price = "";
  });
  const diff = productDiff(product, shopProduct());
  assert.deepEqual(diff.fields, { tags: [] });
  assert.deepEqual(diff.variants, [{ id: "gid://v/1", compareAtPrice: null }]);
});

test("a size that is not in the shop is added as a new variant", async () => {
  const product = await roundTrip((rows) => {
    rows.variants.push({ "Product ID": "7", "Size ID": "9", Name: "Huge", Price: "300" });
  });
  const diff = productDiff(product, shopProduct());
  assert.deepEqual(diff.problems, []);
  assert.deepEqual(diff.added.map((v) => [v.price, v.optionValues.map((o) => o.name)]), [["300.00", ["Huge"]]]);
});

test("a collection named for an existing product adds its tag", () => {
  const product = { id: "7", tags: [], variants: [], collectionTags: ["Rauch Oslo"] };
  const diff = productDiff(product, shopProduct());
  assert.deepEqual(diff.fields, { tags: ["Bedroom", "Oak", "Rauch Oslo"] });
  assert.deepEqual(productDiff({ ...product, collectionTags: ["oak"] }, shopProduct()).changes, []);
});

test("collection text is compared the same way", () => {
  const current = { id: "c1", title: "Rauch Oslo", descriptionHtml: "<p>Old</p>", seo: { title: null, description: null } };
  assert.deepEqual(collectionDiff({ name: "Rauch Oslo", description: "", seoTitle: "", seoDescription: "" }, current).changes, []);
  const diff = collectionDiff({ name: "Rauch Oslo", description: "New words", seoTitle: "Oslo", seoDescription: "" }, current);
  assert.deepEqual(diff.fields, { descriptionHtml: "<p>New words</p>", seo: { title: "Oslo" } });
});

test("preview shows the changes of an existing product and plans an update", async () => {
  const detail = shopProduct();
  const graphql = async (query) => {
    let data;
    if (query.includes("CfsImportVariantsBySku"))
      data = { productVariants: { pageInfo: { hasNextPage: false }, nodes: detail.variants.map((v) => ({ sku: v.sku, product: { id: detail.id } })) } };
    else if (query.includes("CfsProductDetail"))
      data = { product: { ...detail, variants: { pageInfo: { hasNextPage: false }, nodes: detail.variants } } };
    else if (query.includes("CfsConfigurableProduct"))
      data = { product: { id: detail.id, title: detail.title, handle: "oak", variants: { pageInfo: { hasNextPage: false }, nodes: detail.variants } } };
    else throw new Error(`unexpected ${query.slice(0, 50)}`);
    return { json: async () => ({ data }) };
  };
  const rows = exportRows([shopProduct()]);
  rows.variants[0].Price = "90";
  const { preview, plans } = await prepareImport(graphql, await writeWorkbook([], [], [], rows), { only: "products" });
  assert.deepEqual(preview.errors, []);
  assert.equal(preview.products[0].changes[0].to, "90.00");
  assert.equal(plans.length, 1);
  assert.ok(plans[0].update);
  const wrong = await prepareImport(graphql, await writeWorkbook([], [], [], rows), { only: "collections" });
  assert.match(wrong.preview.errors[0].message, /Products tab/);
});
