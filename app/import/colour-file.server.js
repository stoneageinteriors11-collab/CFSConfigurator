// "Link colours": makes the Products and Variants sheets that put products which are colours of one
// another on each other's pages, as CFS does. Uploading the file adds the missing variants.
import { findProducts } from "./find-products.server.js";
import { loadProductDetail } from "./details.server.js";

const SKU = /^(?:CFS|UD|CFS-TYPE)-(\d+)(?:-\d+)?$/;
const price = (value) => (value === null || value === undefined || value === "" ? "" : Number(value).toFixed(2));

/** "500=White, 501=Grey" -> [{ id, colour }], or { error }. */
export function parseColours(text) {
  const pairs = [];
  for (const part of String(text ?? "").split(/[\n,;]+/).map((p) => p.trim()).filter(Boolean)) {
    const found = /^(\d+)\s*[=:]\s*(.+)$/.exec(part);
    if (!found) return { error: `"${part}" should look like 500=White` };
    if (found[2].includes("/")) return { error: `"${found[2]}": a colour cannot contain "/"` };
    pairs.push({ id: found[1], colour: found[2].trim() });
  }
  if (pairs.length < 2) return { error: "Give at least two products, such as 500=White, 501=Grey" };
  if (new Set(pairs.map((p) => p.id)).size !== pairs.length) return { error: "A product is listed twice" };
  if (new Set(pairs.map((p) => p.colour.toLowerCase())).size !== pairs.length) return { error: "Two products have the same colour" };
  return { pairs };
}

/**
 * pairs: [{ id, colour }]; details: the products as loadProductDetail reads them, in the same order.
 * Returns { products, variants } rows for the workbook, or { error }.
 */
export function colourRows(pairs, details) {
  const optionNames = new Set(details.map((d) => (d.options.length === 1 ? d.options[0].name : null)));
  if (optionNames.has(null) || optionNames.size > 1)
    return { error: "Every product needs exactly one option, with the same name, such as Size" };
  const [name] = optionNames;
  const colourOption = /^colou?r$/i.test(name);
  const names = colourOption ? "Color" : `Color; ${name}`;

  const owned = pairs.map(({ id, colour }, at) => {
    const own = details[at].variants.filter((v) => SKU.exec(v.sku ?? "")?.[1] === id);
    return { id, colour, detail: details[at], own };
  });
  const missing = owned.find((o) => !o.own.length);
  if (missing) return { error: `Product ${missing.id} has no variants with a SKU for it` };

  const label = (colour, variant) => (colourOption ? colour : `${colour} / ${variant.title}`);
  const products = [];
  const variants = [];
  for (const page of owned) {
    products.push({ "Product ID": page.id, Title: page.detail.title, "Option name": names });
    // Its own colour first, then the others.
    const rows = [page, ...owned.filter((o) => o !== page)].flatMap((o) => o.own.map((v) => ({ o, v })));
    const labels = rows.map(({ o, v }) => label(o.colour, v));
    if (new Set(labels).size !== labels.length) return { error: `Product ${page.id}: two variants would have the same name` };
    rows.forEach(({ v }, at) => {
      variants.push({
        "Product ID": page.id,
        "Size ID": String(at + 1),
        Name: labels[at],
        Price: price(v.price),
        "Compare at price": price(v.compareAtPrice),
        "Made to order": v.inventoryPolicy === "CONTINUE" ? "Yes" : "No",
        "Picture link": v.media?.nodes[0]?.preview?.image?.url ?? "",
        SKU: v.sku,
      });
    });
  }
  return { products, variants };
}

/** Reads the products from the shop and returns colourRows' answer. */
export async function colourFile(graphql, text) {
  const parsed = parseColours(text);
  if (parsed.error) return parsed;
  const found = await findProducts(graphql, parsed.pairs.map((p) => p.id));
  const lost = parsed.pairs.filter((p) => !found.get(p.id)?.product).map((p) => p.id);
  if (lost.length) return { error: `Not found in the shop: ${lost.join(", ")}` };
  const details = [];
  for (const { id } of parsed.pairs) {
    const detail = await loadProductDetail(graphql, found.get(id).product.productId);
    if (!detail) return { error: `Shopify could not be read for product ${id}; try again` };
    details.push(detail);
  }
  return colourRows(parsed.pairs, details);
}
