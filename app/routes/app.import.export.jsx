// Downloads products or collections as they are now, in the upload file's layout.
import { authenticate } from "../shopify.server";
import { countCollections, countProducts, findProductIds, listCollections, loadProductDetail, PER_PART } from "../import/details.server.js";
import { findProducts } from "../import/find-products.server.js";
import { writeWorkbook } from "../import/spreadsheet.server.js";
import { exportRows } from "../import/update.js";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const refuse = (message) => Response.json({ errors: [message] }, { status: 400 });

const file = (bytes, name, note) =>
  new Response(bytes, {
    headers: {
      "Content-Type": XLSX_TYPE,
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
      ...(note ? { "X-Export-Note": encodeURIComponent(note) } : {}),
    },
  });

const partOf = (items, part) => items.slice((part - 1) * PER_PART, part * PER_PART);
const partNote = (items, part) =>
  items.length > PER_PART
    ? `This is part ${part} of ${Math.ceil(items.length / PER_PART)} (${items.length} in total).`
    : "";

export const loader = async ({ request }) => {
  const { admin } = await authenticate.admin(request);
  const params = new URL(request.url).searchParams;
  const value = (name) => (params.get(name) ?? "").trim();
  const part = Math.max(1, Number.parseInt(value("part"), 10) || 1);

  if (value("count")) {
    const count =
      value("kind") === "collections"
        ? await countCollections(admin.graphql)
        : await countProducts(admin.graphql, value("brand"));
    return Response.json({ count, perFile: PER_PART });
  }

  if (value("kind") === "collections") {
    const all = await listCollections(admin.graphql);
    const rows = partOf(all, part).map((c) => ({
      Name: c.title,
      Tag:
        (c.sources ?? []).flatMap((s) => s.inclusion?.conditions ?? []).find((x) => x.relation === "TAGGED_WITH")
          ?.values[0] ?? "",
      Description: c.descriptionHtml.length > 32000 ? "" : c.descriptionHtml,
      "Picture link": c.image?.url ?? "",
      "SEO title": c.seo?.title ?? "",
      "SEO description": c.seo?.description ?? "",
    }));
    if (!rows.length) return refuse("There are no collections to export");
    return file(await writeWorkbook([], [], [], { collections: rows }), `collections-${part}.xlsx`, partNote(all, part));
  }

  const cfsIds = [...new Set(value("ids").split(/[\s,;]+/).filter(Boolean))];
  let ids;
  if (cfsIds.length) {
    if (cfsIds.length > PER_PART) return refuse(`Give at most ${PER_PART} product IDs at a time`);
    const found = await findProducts(admin.graphql, cfsIds);
    const missing = cfsIds.filter((id) => !found.get(id)?.product);
    if (missing.length) return refuse(`Not found in the shop: ${missing.join(", ")}`);
    ids = cfsIds.map((id) => found.get(id).product.productId);
  } else {
    ids = await findProductIds(admin.graphql, {
      brand: value("brand"),
      type: value("type"),
      collection: value("collection"),
    });
    if (!ids) return refuse(`There is no collection called "${value("collection")}"`);
  }

  const details = [];
  for (const id of partOf(ids, part)) {
    const detail = await loadProductDetail(admin.graphql, id);
    if (detail) details.push(detail);
  }
  const rows = exportRows(details);
  if (!rows.products.length)
    return refuse(
      details.length
        ? "None of these products has size SKUs like UD-<product ID>-<size ID>, so they cannot be exported"
        : "No products match",
    );
  const skipped = rows.skipped.length
    ? `${rows.skipped.length} left out for having no SKU like UD-<product ID>-<size ID>: ${rows.skipped.slice(0, 5).join(", ")}.`
    : "";
  const note = [partNote(ids, part), skipped].filter(Boolean).join(" ");
  return file(await writeWorkbook([], [], [], rows), `products-${part}.xlsx`, note);
};
