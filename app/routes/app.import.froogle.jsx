// Makes the options file from the two Froogle files, and lists the variants that are really
// choices. They are deleted only on a second request that names them.
import { authenticate } from "../shopify.server";
import { convertFroogle } from "../convert/froogle.js";
import { removeExtras } from "../convert/froogle-remove.js";
import { writesAllowed } from "../import/import-run.server.js";
import { downloadPicture } from "../import/picture-check.server.js";
import { callShopify } from "../import/shopify-writes.server.js";
import { skuSearch } from "../import/sku.js";

const VARIANTS = `#graphql
  query CfsFroogleVariants($query: String!) {
    productVariants(first: 250, query: $query) { nodes { id sku title price product { id } } }
  }`;

// Read for the backup only, a few at a time: the full record is too costly to ask for 250 at once.
const DETAILS = `#graphql
  query CfsFroogleBackup($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id sku title price compareAtPrice barcodes(first: 5) { nodes { value } } inventoryQuantity inventoryPolicy taxable
        selectedOptions { name value }
        inventoryItem { unitCost { amount } measurement { weight { value unit } } }
        media(first: 1) { nodes { preview { image { url } } } }
        product { handle title }
      }
    }
  }`;

const DELETE = `#graphql
  mutation CfsFroogleRemove($productId: ID!, $variantsIds: [ID!]!) {
    productVariantsBulkDelete(productId: $productId, variantsIds: $variantsIds) {
      userErrors { message }
    }
  }`;

const AT_ONCE = 50;

async function details(graphql, ids) {
  const found = [];
  for (let at = 0; at < ids.length; at += AT_ONCE)
    found.push(...(await callShopify(graphql, DETAILS, { ids: ids.slice(at, at + AT_ONCE) })).nodes.filter(Boolean));
  return found;
}

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const data = await request.json();
  if (!Array.isArray(data.products) || !Array.isArray(data.variants) || !data.variants.length)
    return Response.json({ errors: ["No product in these files has options to make"] }, { status: 400 });
  const removing = Array.isArray(data.remove);
  if (removing && !writesAllowed(session.shop))
    return Response.json({ errors: ["Saving is not switched on for this store"] }, { status: 400 });

  const result = await convertFroogle(data, {
    shopVariants: async (id) => (await callShopify(admin.graphql, VARIANTS, { query: skuSearch(id) })).productVariants.nodes,
    // The list of variants to remove does not depend on the pictures.
    works: removing ? async () => false : (url) => downloadPicture(url).then(() => true, () => false),
  });

  if (removing) {
    // Worked out again from the files and the shop, so only a listed variant can be deleted.
    const outcome = await removeExtras(result.removals, data.remove, async (productId, variantsIds) => {
      const { productVariantsBulkDelete } = await callShopify(admin.graphql, DELETE, { productId, variantsIds });
      const errors = productVariantsBulkDelete.userErrors;
      if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
    });
    return Response.json(outcome);
  }

  const extras = result.removals.flatMap((r) => r.variants.map((v) => v.id));
  return Response.json({
    ...result,
    backup: await details(admin.graphql, extras),
    files: result.files.map((f) => ({ name: f.name, data: f.bytes.toString("base64") })),
  });
};
