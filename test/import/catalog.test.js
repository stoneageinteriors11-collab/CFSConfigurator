import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { checkCatalog, newProductProblems, productInput } from "../../app/import/catalog.js";
import { prepareImport } from "../../app/import/preview.server.js";
import { startImport } from "../../app/import/start-import.server.js";
import { readWorkbook, writeWorkbook } from "../../app/import/spreadsheet.server.js";

const SHOP = "urban-deco-dev.myshopify.com";
const product = (extra = {}) => ({ "Product ID": "900000001", Title: "Oak Chest", ...extra });
const size = (id, name, price, extra = {}) => ({ "Product ID": "900000001", "Size ID": id, Name: name, Price: price, ...extra });
const groups = [{ "CFS product ID": "900000001", Group: "Colour", "Display order": "1", Required: "Yes", Type: "Choose one" }];
const choices = [{ "CFS product ID": "900000001", Group: "Colour", Choice: "Oak", "Price (£)": "0" }];
const book = (catalog, g = [], c = []) => writeWorkbook(g, c, [], catalog);
const read = async (catalog) => checkCatalog(await readWorkbook(await book(catalog)));

test("a workbook with only products needs no option sheets", async () => {
  const sheet = await readWorkbook(await book({ products: [product()], variants: [size("1", "Small", "10")] }));
  assert.deepEqual(sheet.errors, []);
  assert.equal(sheet.products.length, 1);
});

test("a product becomes a draft with its sizes, photos and made-to-order stock rule", async () => {
  const { products, errors } = await read({
    products: [product({ Description: "Solid oak.\n\nWith <2> drawers", Tags: "Oak; Chests", "Photo links": "https://a.test/1.jpg; https://a.test/2.jpg", Collections: "Rauch Aditio Box" })],
    variants: [size("1", "Small", "10", { "Compare at price": "20", "Weight (kg)": "5" }), size("2", "Large", "30", { "Made to order": "No" })],
  });
  assert.deepEqual(errors, []);
  const input = productInput(products.get("900000001"), ["Rauch Aditio Box"]);
  assert.equal(input.status, "DRAFT");
  assert.equal(input.descriptionHtml, "<p>Solid oak.</p><p>With &lt;2&gt; drawers</p>");
  assert.deepEqual(input.tags, ["Oak", "Chests", "Rauch Aditio Box"]);
  assert.deepEqual(input.productOptions, [{ name: "Size", values: [{ name: "Small" }, { name: "Large" }] }]);
  assert.deepEqual(input.variants.map((v) => [v.sku, v.price, v.compareAtPrice, v.inventoryPolicy]), [
    ["UD-900000001-1", "10.00", "20.00", "CONTINUE"],
    ["UD-900000001-2", "30.00", undefined, "DENY"],
  ]);
  assert.equal(input.files.length, 2);
});

test("mistakes are named by sheet and row", async () => {
  const { products, errors: written } = await read({
    products: [product({ "Photo links": "http://a.test/1.jpg" }), product(), { "Product ID": "x", Title: "A" }, { "Product ID": "2", Title: "" }],
    variants: [size("1", "Small", "abc"), size("1", "Small", "5"), { "Product ID": "7", "Size ID": "1", Name: "A", Price: "1" }],
  });
  const errors = [...written, ...[...products.values()].flatMap(newProductProblems)];
  const text = errors.map((e) => `${e.sheet} ${e.row}: ${e.message}`).join("\n");
  for (const part of ["https://", "listed twice", "must be a number", '"Title" is empty', "Price", "not on the Products sheet"])
    assert.match(text, new RegExp(part), part);
});

// A shop that starts empty and remembers what is created in it.
function emptyShop() {
  const made = { products: [], collections: [], added: [] };
  const graphql = async (query, { variables } = {}) => {
    let data;
    if (query.includes("CfsImportVariantsBySku")) {
      const nodes = made.products.flatMap((p) => p.input.variants.map((v) => ({ sku: v.sku, product: { id: p.id } })));
      data = { productVariants: { pageInfo: { hasNextPage: false }, nodes } };
    } else if (query.includes("CfsFindCollection")) data = { collections: { nodes: [] } };
    else if (query.includes("CfsCreateCollection")) {
      made.collections.push(variables.collection);
      data = { collectionCreate: { collection: { id: `c${made.collections.length}` }, userErrors: [] } };
    } else if (query.includes("CfsCreateProduct")) {
      const id = `gid://shopify/Product/${made.products.length + 1}`;
      made.products.push({ id, input: variables.input });
      data = { productSet: { product: { id }, userErrors: [] } };
    } else if (query.includes("CfsSharedOptions")) data = { metaobjects: { pageInfo: { hasNextPage: false }, nodes: [] } };
    else throw new Error(`unexpected query ${query.slice(0, 60)}`);
    return { json: async () => ({ data }) };
  };
  return { made, graphql };
}

const newFile = () =>
  book(
    { products: [product({ Collections: "Rauch Aditio Box" })], variants: [size("1", "Small", "10")], collections: [{ Name: "Rauch Aditio Box" }] },
    groups,
    choices,
  );

test("preview shows a new product with its options and the new collection", async () => {
  const { graphql, made } = emptyShop();
  const { preview, plans } = await prepareImport(graphql, await newFile());
  assert.deepEqual(preview.errors, []);
  assert.equal(preview.importable, true);
  assert.equal(preview.products[0].isNew, true);
  assert.equal(preview.products[0].groups[0].choices[0].label, "Oak");
  assert.deepEqual(preview.collections.map((c) => [c.name, c.exists]), [["Rauch Aditio Box", false]]);
  assert.equal(plans.length, 2);
  assert.equal(made.products.length, 0, "preview creates nothing");
});

let saved;
beforeEach(() => {
  saved = process.env.IMPORT_WRITE_SHOPS;
  process.env.IMPORT_WRITE_SHOPS = SHOP;
});
afterEach(() => {
  if (saved === undefined) delete process.env.IMPORT_WRITE_SHOPS;
  else process.env.IMPORT_WRITE_SHOPS = saved;
});

test("import creates the collection, then the draft product tagged into it", async () => {
  const { graphql, made } = emptyShop();
  const runs = [];
  const db = {
    importRun: {
      updateMany: async ({ data }) => Object.assign(runs.at(-1) ?? {}, data.results ? data : {}),
      create: async ({ data }) => (runs.push({ id: "run-1", ...data }), runs.at(-1)),
      update: async ({ data }) => Object.assign(runs[0], data),
    },
  };
  let work;
  const file = await writeWorkbook([], [], [], {
    products: [product({ Collections: "Rauch Aditio Box" })],
    variants: [size("1", "Small", "10")],
    collections: [{ Name: "Rauch Aditio Box" }],
  });
  const result = await startImport({ db, graphql, shop: SHOP, bytes: file, runInBackground: (w) => (work = w) });
  assert.deepEqual(result, { runId: "run-1" });
  await work(graphql);
  assert.deepEqual(made.collections[0].sources[0].source.inclusion.conditions[0].productTag.values, ["Rauch Aditio Box"]);
  assert.deepEqual(made.products[0].input.tags, ["Rauch Aditio Box"]);
  assert.deepEqual(runs[0].results.done.map((d) => d.status), ["imported", "imported"]);
});
