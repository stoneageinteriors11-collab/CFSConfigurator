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
    preview: async (file, tab) =>
      tab === "options" && file.ids.includes("2")
        ? { importable: false, errors: [{ product: "2", message: "bad code" }] }
        : { importable: true, errors: [] },
    start: async (file, tab, publish) => {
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
