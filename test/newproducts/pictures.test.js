import assert from "node:assert/strict";
import { test } from "node:test";
import { commitPictures, findPictures, stagePictures } from "../../app/newproducts/pictures.server.js";
import { loadContext } from "../../app/newproducts/prepare.server.js";

function fake(answers) {
  const calls = [];
  const graphql = async (query, { variables } = {}) => {
    const name = /(?:query|mutation)\s+(\w+)/.exec(query)[1];
    calls.push({ name, variables });
    const data = typeof answers[name] === "function" ? answers[name](variables, calls.filter((c) => c.name === name).length) : answers[name];
    return { json: async () => ({ data }) };
  };
  return { graphql, calls };
}
const url = (name) => `https://cdn.shopify.com/s/files/1/0/files/${name}?v=1`;

test("pictures are looked up in chunks, and only exact, ready names count", async () => {
  const names = Array.from({ length: 120 }, (_, i) => `p-${i}.jpg`);
  const shop = fake({
    CfsFindPictures: (v) => ({
      files: {
        nodes: names
          .filter((n) => v.query.includes(`filename:${n}`))
          .filter((n) => n !== "p-5.jpg")
          .map((n) => ({ id: `gid://f/${n}`, fileStatus: n === "p-7.jpg" ? "PROCESSING" : "READY", image: { url: url(n === "p-9.jpg" ? "P-9.JPG" : n) } })),
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    }),
  });
  const found = await findPictures(shop.graphql, names);
  assert.equal(shop.calls.length, 3);
  assert.equal(found.size, 118 - 0);
  assert.ok(!found.has("p-5.jpg"));
  assert.ok(!found.has("p-7.jpg"));
  assert.equal(found.get("p-9.jpg"), url("P-9.JPG"));
});

test("pictures are staged only if they are pictures under 20 MB", async () => {
  const shop = fake({
    CfsStagePictures: (v) => ({ stagedUploadsCreate: { stagedTargets: v.input.map((f) => ({ url: "https://up/x", resourceUrl: `https://up/${f.filename}`, parameters: [{ name: "key", value: f.filename }] })), userErrors: [] } }),
  });
  const targets = await stagePictures(shop.graphql, [{ name: "a.jpg", type: "image/jpeg", size: 100 }]);
  assert.deepEqual(targets.map((t) => [t.name, t.resourceUrl]), [["a.jpg", "https://up/a.jpg"]]);
  await assert.rejects(stagePictures(shop.graphql, [{ name: "a.pdf", type: "application/pdf", size: 1 }]), /a\.pdf.*picture/);
  await assert.rejects(stagePictures(shop.graphql, [{ name: "big.jpg", type: "image/jpeg", size: 21 * 1024 * 1024 }]), /big\.jpg.*20 MB/);
});

test("committing keeps going after a failed batch and names the failed files", async () => {
  const items = Array.from({ length: 60 }, (_, i) => ({ name: `p-${i}.jpg`, resourceUrl: `https://up/p-${i}.jpg` }));
  const shop = fake({
    CfsMakePictures: (v, n) =>
      n === 2
        ? { fileCreate: { files: [], userErrors: [{ message: "Bad file" }] } }
        : { fileCreate: { files: v.files.map((f) => ({ id: f.originalSource })), userErrors: [] } },
  });
  const done = await commitPictures(shop.graphql, items);
  assert.equal(done.made, 35);
  assert.equal(done.failed.length, 25);
  assert.match(done.failed[0], /p-25\.jpg.*Bad file/);
});

test("the context has the brands, taken SKUs and each brand's highest number", async () => {
  const shop = fake({
    CfsBrandProducts: (v) => ({
      products: {
        nodes: v.query.includes("MA Living")
          ? [{ metafield: { value: "CFSMALIVING-0017" } }, { metafield: { value: "CFSMALIVING-0009" } }, { metafield: null }]
          : [],
        pageInfo: { hasNextPage: false, endCursor: null },
      },
    }),
  });
  const ctx = await loadContext(shop.graphql, [{ brandId: 382, name: "MA Living" }]);
  assert.deepEqual(ctx.takenSkus.sort(), ["CFSMALIVING-0009", "CFSMALIVING-0017"]);
  assert.deepEqual(ctx.highestByPrefix, { CFSMALIVING: 17 });
});
