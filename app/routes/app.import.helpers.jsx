// Helpers for making products without CFS: reserve product IDs (POST) and download the file that
// links products as colours of one another (GET).
import { authenticate } from "../shopify.server";
import { writesAllowed } from "../import/import-run.server.js";
import { colourFile } from "../import/colour-file.server.js";
import { reserveProductIds } from "../import/product-ids.server.js";
import { writeWorkbook } from "../import/spreadsheet.server.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const refuse = (message) => Response.json({ errors: [message] }, { status: 400 });

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const colours = new URL(request.url).searchParams.get("colours") ?? "";
  const made = await colourFile(admin.graphql, colours);
  if (made.error) return refuse(made.error);
  return new Response(await writeWorkbook([], [], [], { products: made.products, variants: made.variants }), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": 'attachment; filename="link-colours.xlsx"',
      "Cache-Control": "no-store",
    },
  });
};

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  if (!writesAllowed(session.shop)) return refuse("Importing is not switched on for this store");
  const form = await request.formData();
  try {
    return Response.json(await reserveProductIds(admin.graphql, Number(form.get("count"))));
  } catch (error) {
    return refuse(error.message);
  }
};
