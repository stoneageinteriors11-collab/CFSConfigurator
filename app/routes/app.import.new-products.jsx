// The New products tab's server side (no page of its own, so answers come back as data): Prepare
// the team's files, and look up, stage and finish picture uploads.
import { authenticate } from "../shopify.server";
import { allBrands } from "../brands/all-brands.server.js";
import { writesAllowed } from "../import/import-run.server.js";
import { reserveProductIds } from "../import/product-ids.server.js";
import { writeWorkbook } from "../import/spreadsheet.server.js";
import { commitPictures, findPictures, stagePictures } from "../newproducts/pictures.server.js";
import { loadContext } from "../newproducts/prepare.server.js";
import { runPrepare } from "../newproducts/run-prepare.server.js";

const MAX_BYTES = 25 * 1024 * 1024;
const refuse = (message, status = 400) => Response.json({ errors: [].concat(message), problems: [].concat(message) }, { status });

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const graphql = admin.graphql;
  const type = request.headers.get("content-type") ?? "";

  if (type.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    try {
      if (body.intent === "pictures-check") {
        const found = await findPictures(graphql, body.names ?? []);
        return Response.json({ found: [...found.keys()] });
      }
      if (!writesAllowed(session.shop)) return refuse("Saving is not switched on for this store");
      if (body.intent === "pictures-stage") return Response.json({ targets: await stagePictures(graphql, body.files ?? []) });
      if (body.intent === "pictures-commit") return Response.json(await commitPictures(graphql, body.items ?? []));
    } catch (error) {
      return refuse(error.message);
    }
    return refuse("Unknown request");
  }

  // Prepare: three CSV files.
  if (!writesAllowed(session.shop)) return refuse("Saving is not switched on for this store");
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length <= 0 || length > MAX_BYTES) return refuse("Choose the files; together they can be up to 25 MB");
  const form = await request.formData();
  const text = async (name) => {
    const file = form.get(name);
    return file && typeof file !== "string" && file.size > 0 ? file.text() : "";
  };
  const texts = { products: await text("products"), variants: await text("variants"), gallery: await text("gallery"), options: await text("options") };
  if (!texts.products || !texts.variants) return refuse("Choose the Product file and the Variant file");

  try {
    const result = await runPrepare(
      {
        brands: async () => (await allBrands(admin, session.shop)).brands,
        context: (used) => loadContext(graphql, used),
        pictures: (names) => findPictures(graphql, names),
        reserve: (count) => reserveProductIds(graphql, count),
      },
      texts,
    );
    if (!result.workbook) return Response.json(result);
    const bytes = await writeWorkbook([], [], [], { products: result.workbook.products, variants: result.workbook.variants });
    const hasOptions = result.options.groups.length > 0;
    const optionBytes = hasOptions ? await writeWorkbook(result.options.groups, result.options.choices, []) : null;
    /* eslint-disable no-undef */
    return Response.json({
      ...result,
      workbook: undefined,
      options: undefined,
      workbookBase64: Buffer.from(bytes).toString("base64"),
      optionsBase64: optionBytes ? Buffer.from(optionBytes).toString("base64") : null,
    });
    /* eslint-enable no-undef */
  } catch (error) {
    return refuse(error.message);
  }
};
