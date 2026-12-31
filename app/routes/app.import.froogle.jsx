// Makes the options file from the two Froogle files. Reads the shop's SKUs and prices; changes nothing.
import { authenticate } from "../shopify.server";
import { convertFroogle } from "../convert/froogle.js";
import { downloadPicture } from "../import/picture-check.server.js";
import { callShopify } from "../import/shopify-writes.server.js";
import { skuSearch } from "../import/sku.js";

const VARIANTS = `#graphql
  query CfsFroogleVariants($query: String!) {
    productVariants(first: 250, query: $query) { nodes { sku price } }
  }`;

export const action = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const data = await request.json();
  if (!Array.isArray(data.products) || !Array.isArray(data.variants) || !data.variants.length)
    return Response.json({ errors: ["No product in these files has options to make"] }, { status: 400 });
  const result = await convertFroogle(data, {
    shopVariants: async (id) => (await callShopify(admin.graphql, VARIANTS, { query: skuSearch(id) })).productVariants.nodes,
    works: (url) => downloadPicture(url).then(() => true, () => false),
  });
  return Response.json({
    ...result,
    files: result.files.map((f) => ({ name: f.name, data: f.bytes.toString("base64") })),
  });
};
