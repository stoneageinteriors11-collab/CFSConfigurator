// Copies option and size pictures into Shopify's Files, so the shop does not depend on the old
// picture server. A copy is named after its source link, so it is made once and found again.
// Needs the read_files and write_files scopes.
import { createHash } from "node:crypto";
import { callShopify } from "./shopify-writes.server.js";

const FIND = `#graphql
  query CfsFindFiles($query: String!) {
    files(first: 100, query: $query) {
      nodes { ... on MediaImage { id fileStatus image { url } } }
    }
  }`;

const CREATE = `#graphql
  mutation CfsCopyPictures($files: [FileCreateInput!]!) {
    fileCreate(files: $files) { files { id } userErrors { message } }
  }`;

const STATUS = `#graphql
  query CfsFileStatus($ids: [ID!]!) {
    nodes(ids: $ids) { ... on MediaImage { id fileStatus image { url } } }
  }`;

const CHUNK = 25;
const POLLS = 60;
const realSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chunks = (items) =>
  Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, i) => items.slice(i * CHUNK, (i + 1) * CHUNK));

const inShopify = (url) => /^https:\/\/cdn\.shopify\.com\//i.test(url);
const baseName = (url) => url.split("?")[0].split("/").pop();

/** The file name a copy of this link gets. */
export function copyName(url) {
  const extension = /\.(png|gif|webp|jpe?g)$/i.exec(url.split("?")[0])?.[1].toLowerCase() ?? "jpg";
  return `cfs-${createHash("sha1").update(url).digest("hex").slice(0, 20)}.${extension}`;
}

/** The same for a picture and for its copy, so the two compare as one picture. */
export function imageKey(url) {
  if (!url) return "";
  if (!inShopify(url)) return copyName(url);
  const name = baseName(url);
  return /^cfs-[0-9a-f]{20}\./.test(name) ? name : url;
}

/** The links a product's choices and size cards still load from outside Shopify. */
export function outsidePictures(product) {
  const urls = [
    ...(product.options ?? []).map((o) => o.imageUrl),
    ...Object.values(product.modelCards ?? {}).map((card) => card?.image),
  ];
  return [...new Set(urls.filter((url) => url && !inShopify(url)))];
}

export function withCopies(product, copies) {
  const swap = (url) => copies.get(url) ?? url;
  return {
    ...product,
    options: (product.options ?? []).map((o) => (o.imageUrl ? { ...o, imageUrl: swap(o.imageUrl) } : o)),
    modelCards: Object.fromEntries(
      Object.entries(product.modelCards ?? {}).map(([sku, card]) => [
        sku,
        card?.image ? { ...card, image: swap(card.image) } : card,
      ]),
    ),
  };
}

const ready = (file) => file?.fileStatus === "READY" && file.image?.url;

/** Map link -> Shopify link for those already copied, or null when Files may not be read. */
export async function findCopies(graphql, urls, { sleep } = {}) {
  const copies = new Map();
  try {
    for (const chunk of chunks(urls)) {
      const byName = new Map(chunk.map((url) => [copyName(url), url]));
      const query = [...byName.keys()].map((name) => `filename:${name}`).join(" OR ");
      const data = await callShopify(graphql, FIND, { query }, { sleep });
      for (const file of data.files.nodes) {
        const source = ready(file) && byName.get(baseName(file.image.url));
        if (source) copies.set(source, file.image.url);
      }
    }
  } catch {
    return null;
  }
  return copies;
}

/**
 * Copies every link not copied yet. Returns { copies: Map link -> Shopify link, problem }, where
 * problem is a sentence for staff when some links stay as they were.
 */
export async function copyPictures(graphql, urls, { sleep = realSleep, tick } = {}) {
  const copies = await findCopies(graphql, urls, { sleep });
  if (!copies) return { copies: new Map(), problem: "Pictures were not copied into Shopify: the app cannot read Files" };
  try {
    for (const chunk of chunks(urls.filter((url) => !copies.has(url)))) {
      const files = chunk.map((url) => ({
        originalSource: url,
        contentType: "IMAGE",
        filename: copyName(url),
        duplicateResolutionMode: "REPLACE",
      }));
      const data = await callShopify(graphql, CREATE, { files }, { sleep });
      const { userErrors } = data.fileCreate;
      if (userErrors.length) throw new Error(userErrors.map((e) => e.message).join("; "));
      const sourceOf = new Map(data.fileCreate.files.map((file, i) => [file.id, chunk[i]]));
      // Shopify fetches each picture afterwards, so wait for its own link.
      for (let poll = 0; sourceOf.size && poll < POLLS; poll += 1) {
        if (poll) await sleep(1000);
        await tick?.();
        const state = await callShopify(graphql, STATUS, { ids: [...sourceOf.keys()] }, { sleep });
        for (const file of state.nodes) {
          if (ready(file)) copies.set(sourceOf.get(file.id), file.image.url);
          if (ready(file) || file?.fileStatus === "FAILED") sourceOf.delete(file.id);
        }
      }
    }
  } catch (error) {
    return { copies, problem: `Pictures were not all copied into Shopify (${error.message})` };
  }
  const left = urls.filter((url) => !copies.has(url)).length;
  return {
    copies,
    problem: left ? `${left} picture${left === 1 ? " was" : "s were"} not copied into Shopify; upload the file again` : null,
  };
}
