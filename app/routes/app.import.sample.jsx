// The sample option sheet, downloaded from the Options import page.
import { authenticate } from "../shopify.server";
import { newProductWorkbook, sampleWorkbook } from "../import/spreadsheet.server.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  const isNew = new URL(request.url).searchParams.get("kind") === "new";
  return new Response(await (isNew ? newProductWorkbook() : sampleWorkbook()), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="${isNew ? "new-products" : "cfs-options"}-sample.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
};
