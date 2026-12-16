// The Stock tab's server side: GET exports the sheet, POST previews or imports an uploaded one.
import { authenticate } from "../shopify.server";
import { writesAllowed } from "../import/import-run.server.js";
import { MAX_FILE_BYTES } from "../import/preview.server.js";
import { writeWorkbook } from "../import/spreadsheet.server.js";
import { applyStock, MAX_STOCK_ROWS, planStock, stockRows } from "../import/stock.server.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const refuse = (message) => Response.json({ errors: [message] }, { status: 400 });

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const params = new URL(request.url).searchParams;
  const value = (name) => (params.get(name) ?? "").trim();
  const location = value("location");
  if (!location) return refuse("Choose a location first");
  const rows = await stockRows(admin.graphql, { brand: value("brand"), location });
  if (!rows.length) return refuse("No variants with a SKU match");
  const part = Math.max(1, Number.parseInt(value("part"), 10) || 1);
  const parts = Math.ceil(rows.length / MAX_STOCK_ROWS);
  const stock = rows.slice((part - 1) * MAX_STOCK_ROWS, part * MAX_STOCK_ROWS);
  if (!stock.length) return refuse(`There are only ${parts} parts`);
  return new Response(await writeWorkbook([], [], [], { stock }), {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="stock-${part}.xlsx"`,
      "Cache-Control": "no-store",
      ...(parts > 1
        ? { "X-Export-Note": encodeURIComponent(`This is part ${part} of ${parts} (${rows.length} sizes in total).`) }
        : {}),
    },
  });
};

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length <= 0 || length > MAX_FILE_BYTES + 64 * 1024)
    return refuse("Choose an .xlsx or .csv file of up to 5 MB");
  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return refuse("Choose a stock file first");
  // eslint-disable-next-line no-undef
  const bytes = Buffer.from(await file.arrayBuffer());
  const location = String(form.get("location") ?? "");
  const plan = await planStock(admin.graphql, bytes, location);
  if (form.get("intent") !== "import")
    return Response.json({
      ...plan,
      changes: plan.changes.map(({ sku, title, from, to, details }) => ({
        sku,
        title,
        from,
        to,
        details: details.map((d) => `${d.key.replaceAll("_", " ")}: ${d.value}`).join("; "),
      })),
    });
  if (!writesAllowed(session.shop)) return refuse("Importing is not switched on for this store");
  if (plan.errors.length) return refuse("The file has problems; preview it again");
  return Response.json(await applyStock(admin.graphql, plan.changes, location));
};
