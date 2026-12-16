import assert from "node:assert/strict";
import { test } from "node:test";
import { copyName, copyPictures, imageKey, outsidePictures, withCopies } from "../../app/import/files.server.js";

const SOURCE = "https://images.test/V-1-Oak.jpg";
const COPY = `https://cdn.shopify.com/s/files/1/files/${copyName(SOURCE)}?v=1`;

test("a picture and its copy compare as the same picture", () => {
  assert.equal(imageKey(COPY), imageKey(SOURCE));
  assert.notEqual(imageKey(SOURCE), imageKey("https://images.test/other.jpg"));
});

test("choice and size pictures are swapped for their copies", () => {
  const product = { options: [{ imageUrl: SOURCE }, { imageUrl: null }], modelCards: { "UD-1-2": { image: SOURCE } } };
  assert.deepEqual(outsidePictures(product), [SOURCE]);
  const copied = withCopies(product, new Map([[SOURCE, COPY]]));
  assert.equal(copied.options[0].imageUrl, COPY);
  assert.equal(copied.modelCards["UD-1-2"].image, COPY);
  assert.deepEqual(outsidePictures(copied), []);
});

test("a picture not yet in Files is created and waited for", async () => {
  const calls = [];
  const graphql = async (query) => {
    const name = /(CfsFindFiles|CfsCopyPictures|CfsFileStatus)/.exec(query)[1];
    calls.push(name);
    const data = {
      CfsFindFiles: { files: { nodes: [] } },
      CfsCopyPictures: { fileCreate: { files: [{ id: "f1" }], userErrors: [] } },
      CfsFileStatus: { nodes: [{ id: "f1", fileStatus: "READY", image: { url: COPY } }] },
    }[name];
    return { json: async () => ({ data }) };
  };
  const { copies, problem } = await copyPictures(graphql, [SOURCE], { sleep: async () => {} });
  assert.equal(problem, null);
  assert.equal(copies.get(SOURCE), COPY);
  assert.deepEqual(calls, ["CfsFindFiles", "CfsCopyPictures", "CfsFileStatus"]);
});
