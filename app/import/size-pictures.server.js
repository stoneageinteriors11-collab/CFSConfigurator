// The "Sizes" sheet: one picture per size. Every picture goes on the size card; a photo also
// becomes the size's Shopify picture, so it shows in the product gallery, and a drawing does not.
import { sizeIdOf } from "./build-product.js";
import { downloadPicture, isDrawing } from "./picture-check.server.js";
import { callShopify } from "./shopify-writes.server.js";

// Each row is one download, made while the preview request waits.
export const MAX_SIZE_ROWS = 1000;
const DOWNLOADS_AT_ONCE = 6;

const MEDIA_QUERY = `#graphql
  query CfsSizeMedia($id: ID!) {
    product(id: $id) {
      variants(first: 250) { nodes { id media(first: 1) { nodes { id } } } }
    }
  }`;

const ADD_MUTATION = `#graphql
  mutation CfsSizePictures($productId: ID!, $media: [CreateMediaInput!], $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, media: $media, variants: $variants) {
      userErrors { message }
    }
  }`;

const inspectUrl = async (url) => isDrawing(await downloadPicture(url));

/** Checks each link once, a few at a time. inspect(url) resolves true for a drawing. */
export function pictureChecker(inspect = inspectUrl) {
  const seen = new Map();
  return async function check(urls) {
    const waiting = [...new Set(urls)].filter((url) => !seen.has(url));
    const worker = async () => {
      while (waiting.length) {
        const url = waiting.shift();
        try {
          seen.set(url, { drawing: await inspect(url) });
        } catch (error) {
          seen.set(url, { error: error.message });
        }
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS_AT_ONCE }, worker));
    return seen;
  };
}

const SHOW = { "": null, yes: true, no: false };

/** Sheet rows as { row, cfsProductId, sizeId, url, show }, with every problem found in the text itself. */
export function sizeRows(rows, knownProducts) {
  const errors = [];
  const good = [];
  const taken = new Set();
  for (const { row, values } of rows) {
    const cfsProductId = values["CFS product ID"];
    const sizeId = values["Size ID"];
    const url = values["Image URL"];
    const show = values["Show in gallery"].toLowerCase();
    const fail = (message) =>
      errors.push({ sheet: "Sizes", row, message, ...(cfsProductId ? { product: cfsProductId } : {}) });
    const before = errors.length;
    if (!knownProducts.has(cfsProductId)) fail(`Product ${cfsProductId} is not on the Groups or Choices sheet`);
    if (!sizeId) fail('"Size ID" is empty');
    if (!url) fail('"Image URL" is empty');
    if (!(show in SHOW)) fail('"Show in gallery" must be Yes, No or blank');
    if (taken.has(`${cfsProductId}:${sizeId}`)) fail(`Size ${sizeId} is listed twice`);
    taken.add(`${cfsProductId}:${sizeId}`);
    if (errors.length === before) good.push({ row, cfsProductId, sizeId, url, show: SHOW[show] });
  }
  return { rows: good, errors };
}

/**
 * Puts each picture on its size card in built.modelCards and decides what the gallery gets.
 * Returns { pictures, add, errors }: pictures for the preview, add = [{ variantId, url }] for
 * sizes that need a Shopify picture.
 */
export async function planSizePictures(graphql, { cfsProductId, rows, built, check }) {
  const none = { pictures: [], add: [], errors: [] };
  if (!rows.length) return none;
  const variantOf = new Map(
    built.variants.map((v) => [sizeIdOf(v.sku, cfsProductId), v]).filter(([sizeId]) => sizeId),
  );
  const fail = (row, message) => ({ sheet: "Sizes", row, message, product: cfsProductId });
  const found = await check(rows.filter((r) => variantOf.has(r.sizeId)).map((r) => r.url));

  const errors = [];
  const pictures = [];
  for (const { row, sizeId, url, show } of rows) {
    const variant = variantOf.get(sizeId);
    if (!variant) {
      errors.push(fail(row, `Size ${sizeId} is not a size of this product in Shopify`));
      continue;
    }
    const { drawing, error } = found.get(url);
    if (error) {
      errors.push(fail(row, `Picture not usable: ${error}`));
      continue;
    }
    built.modelCards[variant.sku] = { ...built.modelCards[variant.sku], image: url };
    pictures.push({ sizeId, sizeTitle: variant.title, variantId: variant.id, url, drawing, gallery: show ?? !drawing, kept: false });
  }

  const wanted = pictures.filter((p) => p.gallery);
  // A product not created yet has no pictures to keep.
  if (wanted.length && !built.productId.startsWith("new:")) {
    const data = await callShopify(graphql, MEDIA_QUERY, { id: built.productId });
    const has = new Set(
      (data.product?.variants.nodes ?? []).filter((v) => v.media?.nodes.length).map((v) => v.id),
    );
    for (const picture of wanted) picture.kept = has.has(picture.variantId);
  }
  const add = wanted.filter((p) => !p.kept).map(({ variantId, url }) => ({ variantId, url }));
  return { pictures, add, errors };
}

/** Adds each picture to the product once and to its sizes. Returns problems to show staff. */
export async function addVariantPictures(graphql, productId, items, { sleep } = {}) {
  if (!items?.length) return [];
  try {
    const data = await callShopify(
      graphql,
      ADD_MUTATION,
      {
        productId,
        media: [...new Set(items.map((i) => i.url))].map((url) => ({ originalSource: url, mediaContentType: "IMAGE" })),
        variants: items.map((i) => ({ id: i.variantId, mediaSrc: [i.url] })),
      },
      { sleep },
    );
    const { userErrors } = data.productVariantsBulkUpdate;
    return userErrors.length ? [`Size pictures were not added: ${userErrors.map((e) => e.message).join("; ")}`] : [];
  } catch (error) {
    return [`Check the size pictures: Shopify did not confirm them (${error.message})`];
  }
}
