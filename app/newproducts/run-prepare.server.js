// Prepare, start to finish: read the three files, find what Shopify knows, check, and only when
// there are no problems take the Product IDs and fill the files in.
import { filledFiles, prepare } from "./prepare.js";
import { readGalleryRows, readOptionRows, readProductRows, readVariantRows } from "./read-files.js";

const MAX_SHOWN = 200;

/**
 * deps: { brands(): [{ brandId, name }], context(brands), pictures(names), reserve(count) }.
 * texts: { products, variants, gallery } as CSV text. Returns { problems, ... } and, when there are
 * none, { counts, pairings, files, workbook }.
 */
export async function runPrepare(deps, texts) {
  const products = readProductRows(texts.products);
  const variants = readVariantRows(texts.variants);
  const gallery = texts.gallery ? readGalleryRows(texts.gallery) : { blocks: [], errors: [] };
  const options = texts.options ? readOptionRows(texts.options) : { blocks: [], errors: [] };
  const unreadable = [
    ...options.errors.map((e) => `Type 2 file: ${e}`),
    ...products.errors.map((e) => `Product file: ${e}`),
    ...variants.errors.map((e) => `Variant file: ${e}`),
    ...gallery.errors.map((e) => `Gallery file: ${e}`),
  ];
  if (unreadable.length) return { problems: unreadable.slice(0, MAX_SHOWN) };

  const brands = (await deps.brands()).filter((b) => b.brandId !== null);
  const used = brands.filter((b) => products.rows.some((p) => p.brandId === b.brandId));
  const context = await deps.context(used);
  const names = [
    ...new Set(
      [
        ...products.rows.map((p) => p.thumb),
        ...gallery.blocks.flatMap((b) => b.rows.map((r) => r.image)),
        ...options.blocks.flatMap((b) => b.rows.map((r) => r.image)),
      ].filter(Boolean),
    ),
  ];
  const pictures = await deps.pictures(names);
  const base = { products: products.rows, variantBlocks: variants.blocks, galleryBlocks: gallery.blocks, optionBlocks: options.blocks, brands, ...context, pictures };

  let wanted = 0;
  const dry = prepare({ ...base, nextId: () => ++wanted });
  const summary = (r) => ({ counts: r.counts, pairings: r.pairings.slice(0, MAX_SHOWN) });
  if (dry.problems.length)
    return { problems: dry.problems.slice(0, MAX_SHOWN), moreProblems: Math.max(0, dry.problems.length - MAX_SHOWN), ...summary(dry) };

  let next = wanted ? (await deps.reserve(wanted)).first : 0;
  const real = prepare({ ...base, nextId: () => next++ });
  return { problems: [], ...summary(real), files: filledFiles(real), workbook: real.workbook, options: real.options };
}
