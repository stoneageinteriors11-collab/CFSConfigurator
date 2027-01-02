import assert from "node:assert/strict";
import { test } from "node:test";
import { BULK_BATCH, bulkUpload } from "../../app/convert/bulk.js";

const noWait = async () => {};

/** A shop that refuses the options of product "2" and takes everything else. */
function fakeApi() {
  const calls = [];
  return {
    calls,
    convert: async (ids, done) => {
      calls.push(["convert", ids.length, done.length]);
      return {
        problems: [],
        collections: ["Rauch Oslo"],
        files: ["1-collections.xlsx", "2-products.xlsx", "3-options.xlsx"].map((name) => ({ name, ids })),
      };
    },
    start: async (file, tab, publish) => {
      if (tab === "options" && file.ids.includes("2"))
        return { errors: ["not ready"], problems: [{ product: "2", message: "bad code" }] };
      calls.push(["start", tab, publish?.active ?? null]);
      return { runId: tab };
    },
    run: async () => ({ status: "done", results: [] }),
  };
}

test("a product the shop refuses is left out and the rest still upload", async () => {
  const api = fakeApi();
  const result = await bulkUpload(api, ["1", "2", "3"], { wait: noWait });
  assert.equal(result.uploaded, 2);
  assert.deepEqual(result.problems, [{ id: "2", name: "", reason: "bad code" }]);
});

test("it says which step it is on and how many are done", async () => {
  const api = fakeApi();
  api.run = async () => ({ status: "done", total: 3, results: [{ status: "imported" }] });
  const steps = [];
  await bulkUpload(api, ["1", "3"], { wait: noWait, onStep: (step) => steps.push(step) });
  assert.ok(steps.includes("Products 1 to 2. Uploading products: 1 of 3 done"));
});

test("products are made active only after their options, and collections are made once", async () => {
  const api = fakeApi();
  const ids = Array.from({ length: BULK_BATCH + 1 }, (_, i) => `x${i}`);
  await bulkUpload(api, ids, { publish: { active: true, channels: [] }, wait: noWait });
  assert.deepEqual(
    api.calls.filter((c) => c[0] === "start").slice(0, 4).map((c) => [c[1], c[2]]),
    [["collections", null], ["products", null], ["options", null], ["products", true]],
  );
  assert.deepEqual(api.calls.filter((c) => c[0] === "convert").map((c) => c[2]), [0, 1]);
});

test("with no options to add, products are published as they are uploaded, in one pass", async () => {
  const api = fakeApi();
  const convert = api.convert;
  api.convert = async (...args) => {
    const out = await convert(...args);
    return { ...out, files: out.files.slice(0, 2) };
  };
  await bulkUpload(api, ["1", "2", "3"], { publish: { active: true, channels: [] }, wait: noWait, batchSize: 2 });
  assert.deepEqual(
    api.calls.filter((c) => c[0] === "start").map((c) => [c[1], c[2]]),
    [["collections", null], ["products", true], ["collections", null], ["products", true]],
  );
});
