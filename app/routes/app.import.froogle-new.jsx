// Makes the collections and products files for a batch of new products, and first sets up the
// metafield definitions they fill. The bulk upload then imports the files.
import { authenticate } from "../shopify.server";
import { buildNewProducts } from "../convert/new-products.js";
import { NEW_FILES } from "../convert/new-products-pick.js";
import { writesAllowed } from "../import/import-run.server.js";
import { ensureDefinitions } from "../import/metafields.js";
import { downloadPicture } from "../import/picture-check.server.js";

const MAX_IDS = 100;
const refuse = (message) => Response.json({ errors: [message] }, { status: 400 });
// Definitions already seen to in this process, as "shop key".
const ready = new Set();

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const data = await request.json();
  if (!Array.isArray(data.ids) || !data.ids.length || data.ids.length > MAX_IDS) return refuse(`Give 1 to ${MAX_IDS} product IDs`);
  if (NEW_FILES.some((f) => !Array.isArray(data[f.key]))) return refuse("The files were not read correctly; try again");
  if (!writesAllowed(session.shop)) return refuse("Importing is not switched on for this store");

  const { keys, ...result } = await buildNewProducts(data, {
    works: (url) => downloadPicture(url).then(() => true, () => false),
  });
  const missing = keys.filter((key) => !ready.has(`${session.shop} ${key}`));
  if (missing.length) {
    try {
      await ensureDefinitions(admin.graphql, missing);
    } catch (error) {
      return refuse(error.message);
    }
    for (const key of missing) ready.add(`${session.shop} ${key}`);
  }
  return Response.json({
    ...result,
    files: result.files.map((f) => ({ name: f.name, data: f.bytes.toString("base64") })),
  });
};
