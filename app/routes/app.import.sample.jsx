// The sample option sheet, downloaded from the Options import page.
import { authenticate } from "../shopify.server";
import { collectionsWorkbook, newProductWorkbook, sampleWorkbook } from "../import/spreadsheet.server.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const SAMPLES = {
  options: [sampleWorkbook, "cfs-options"],
  new: [newProductWorkbook, "new-products"],
  collections: [collectionsWorkbook, "collections"],
};

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const [sample, name] = SAMPLES[new URL(request.url).searchParams.get("kind")] ?? SAMPLES.options;
  return new Response(await sample(), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="${name}-sample.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
};
