// Pictures live in Shopify's Files. Staff drop them in the app (or in Shopify's Files page) with
// their exact file names; Prepare finds them by name. Needs the read_files and write_files scopes.
import { callShopify } from "../import/shopify-writes.server.js";

const FIND_CHUNK = 50;
const COMMIT_CHUNK = 25;
const MAX_BYTES = 20 * 1024 * 1024;

const FIND = `#graphql
  query CfsFindPictures($query: String!) {
    files(first: 250, query: $query) {
      nodes { id fileStatus ... on MediaImage { image { url } } }
      pageInfo { hasNextPage endCursor }
    }
  }`;

const STAGE = `#graphql
  mutation CfsStagePictures($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets { url resourceUrl parameters { name value } }
      userErrors { message }
    }
  }`;

const MAKE = `#graphql
  mutation CfsMakePictures($files: [FileCreateInput!]!) {
    fileCreate(files: $files) { files { id } userErrors { message } }
  }`;

const chunks = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
const baseName = (url) => decodeURIComponent(url.split("?")[0].split("/").pop());

/** Name -> URL for the pictures in Shopify Files whose file name is exactly that name and are ready. */
export async function findPictures(graphql, names) {
  const wanted = new Map(names.map((n) => [n.toLowerCase(), n]));
  const found = new Map();
  for (const group of chunks([...wanted.values()], FIND_CHUNK)) {
    const query = group.map((n) => `filename:${n.replace(/["\\]/g, "")}`).join(" OR ");
    const { files } = await callShopify(graphql, FIND, { query });
    for (const node of files.nodes) {
      const url = node.image?.url;
      if (!url || node.fileStatus !== "READY") continue;
      const name = wanted.get(baseName(url).toLowerCase());
      if (name) found.set(name, url);
    }
  }
  return found;
}

/** Upload targets for pictures: [{ name, url, parameters, resourceUrl }]. The browser sends the bytes. */
export async function stagePictures(graphql, files) {
  for (const f of files) {
    if (!/^image\//.test(f.type ?? "")) throw new Error(`${f.name} is not a picture (JPG, PNG or WebP)`);
    if (f.size > MAX_BYTES) throw new Error(`${f.name} is larger than 20 MB`);
  }
  const { stagedUploadsCreate } = await callShopify(graphql, STAGE, {
    input: files.map((f) => ({ filename: f.name, mimeType: f.type, resource: "IMAGE", httpMethod: "POST", fileSize: String(f.size) })),
  });
  if (stagedUploadsCreate.userErrors.length) throw new Error(stagedUploadsCreate.userErrors.map((e) => e.message).join("; "));
  return stagedUploadsCreate.stagedTargets.map((t, i) => ({ name: files[i].name, ...t }));
}

/** Makes the uploaded pictures into files. Returns { made, failed: ["name: reason"] }; a failed batch does not stop the rest. */
export async function commitPictures(graphql, items) {
  let made = 0;
  const failed = [];
  for (const group of chunks(items, COMMIT_CHUNK)) {
    try {
      const { fileCreate } = await callShopify(graphql, MAKE, {
        files: group.map((i) => ({ originalSource: i.resourceUrl, contentType: "IMAGE", filename: i.name, duplicateResolutionMode: "RAISE_ERROR" })),
      });
      if (fileCreate.userErrors.length) throw new Error(fileCreate.userErrors.map((e) => e.message).join("; "));
      made += group.length;
    } catch (error) {
      failed.push(...group.map((i) => `${i.name}: ${error.message}`));
    }
  }
  return { made, failed };
}
