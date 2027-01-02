// Reads an uploaded option sheet, checks every row against the real Shopify products and shows
// what each product would look like. Read only: nothing in Shopify is changed.
import { asShopifyProduct, checkCatalog, newProductProblems } from "./catalog.js";
import { loadProductDetail } from "./details.server.js";
import { productDiff } from "./update.js";
import { planCollections } from "./catalog.server.js";
import { checkProduct } from "../pricing/product-check.server.js";
import { resolveAssignment } from "../pricing/quote.server.js";
import { buildProduct } from "./build-product.js";
import { checkRows } from "./check-rows.js";
import { findProducts } from "./find-products.server.js";
import { costWarnings } from "./cost-checks.js";
import { checkSharedOptions, warmSharedOptions } from "./shared-options.server.js";
import { sameProduct } from "./same-product.js";
import { findCopies, outsidePictures, withCopies } from "./files.server.js";
import { pictureLoads } from "./picture-check.server.js";
import { MAX_SIZE_ROWS, pictureChecker, planSizePictures, sizeRows } from "./size-pictures.server.js";
import { readWorkbook } from "./spreadsheet.server.js";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
// Each product costs a few Shopify reads, made one at a time.
const MAX_PRODUCTS = 100;

// Each tab of the Import page reads only its own sheets.
const TABS = {
  products: ["products", "variants"],
  options: ["groups", "choices", "sizes"],
  collections: ["collections"],
};

const refused = (message) => ({
  importable: false,
  errors: [{ sheet: null, row: null, message }],
  products: [],
});

/** Each choice's price on every size it is offered on, grouped as on the page. */
function groupsPreview(product, sheetGroups) {
  const sizes = product.variants
    .map((v) => ({
      sizeId: product.modelCards[v.sku]?.source_id,
      sizeTitle: v.title,
    }))
    .filter((s) => s.sizeId);
  return [...sheetGroups]
    .sort((a, b) => a.order - b.order)
    .map((group) => ({
      name: group.name,
      required: group.required,
      after: group.after,
      kind: group.kind,
      maxQuantity: group.maxQuantity,
      choices: product.options
        .filter((o) => o.groupName === group.name)
        .map((option) => ({
          label: option.label,
          cfsId: option.cfsId,
          prices: sizes.flatMap(({ sizeId, sizeTitle }) => {
            const assignment = resolveAssignment(option, sizeId);
            return typeof assignment === "object"
              ? [{ sizeId, sizeTitle, cents: assignment.cents }]
              : [];
          }),
        })),
    }));
}

/**
 * Returns { preview, plans }. preview is { importable, errors, products } for the page:
 * importable is true only when there are no errors and every product would be ready to sell,
 * and each product says whether the sheet leaves it unchanged. plans lists every ready product
 * the sheet would change: { cfsProductId, productId, title, current, product }, with the
 * product as loaded from Shopify and as built from the sheet.
 */
export async function prepareImport(graphql, bytes, { inspect, only } = {}) {
  const nothing = (preview) => ({ preview, plans: [] });
  if (bytes.length > MAX_FILE_BYTES)
    return nothing(refused("The file is larger than 5 MB"));

  const sheet = await readWorkbook(bytes);
  if (sheet.errors.length)
    return nothing({ importable: false, errors: sheet.errors, products: [] });
  if (TABS[only]) {
    const other = Object.entries(TABS).find(([tab, keys]) => tab !== only && keys.some((key) => sheet[key].length));
    if (other) {
      const name = other[0][0].toUpperCase() + other[0].slice(1);
      return nothing(refused(`This file has sheets for the ${name} tab; upload it there`));
    }
  }
  if (![sheet.groups, sheet.choices, sheet.products, sheet.collections].some((rows) => rows.length))
    return nothing(refused("The file has no rows to import"));
  const catalog = checkCatalog(sheet);

  const { products: rows, errors: rowErrors } = checkRows(sheet);
  // Every row problem is tagged with its product, so each product's tab can list its own problems.
  const productOfRow = new Map();
  for (const [name, list] of [
    ["Groups", sheet.groups],
    ["Choices", sheet.choices],
  ]) {
    for (const raw of list)
      productOfRow.set(`${name}:${raw.row}`, raw.values["CFS product ID"]);
  }
  const errors = rowErrors.map((e) => {
    const product = productOfRow.get(`${e.sheet}:${e.row}`);
    return product ? { ...e, product } : e;
  });

  errors.push(...catalog.errors);
  // Every product in the file, in the order of its first row: Products sheet, then Groups.
  const ids = [
    ...new Set([
      ...catalog.products.keys(),
      ...[...sheet.groups, ...sheet.choices].map((r) => r.values["CFS product ID"]),
    ]),
  ].filter(Boolean);
  if (ids.length > MAX_PRODUCTS) {
    return nothing(
      refused(
        `The sheet has ${ids.length} products; preview at most ${MAX_PRODUCTS} at a time`,
      ),
    );
  }
  if (sheet.sizes.length > MAX_SIZE_ROWS) {
    return nothing(refused(`The Sizes sheet has more than ${MAX_SIZE_ROWS} rows; split the file`));
  }
  const sizes = sizeRows(sheet.sizes, new Set(ids));
  errors.push(...sizes.errors);
  const check = pictureChecker(inspect);

  const found = await findProducts(
    graphql,
    ids.filter((id) => rows.has(id) || catalog.products.has(id)),
  );
  // Products on the Products sheet that are not in the shop yet will be created.
  const creating = new Set();
  for (const [id, product] of catalog.products) {
    if (!found.get(id)?.missing) continue;
    creating.add(id);
    const problems = newProductProblems(product);
    errors.push(...problems);
    if (!problems.length) found.set(id, { product: asShopifyProduct(product) });
  }
  const collections = await planCollections(
    graphql,
    catalog.collections,
    [...catalog.products.values()].flatMap((product) => product.collections),
  );
  errors.push(...collections.errors.map((message) => ({ sheet: null, row: null, message })));

  // Every photo and collection picture link must load before anything is created.
  const links = [
    ...[...creating].flatMap((id) => catalog.products.get(id).photos.filter((u) => u.startsWith("https://")).map((url) => ({ url, sheet: "Products", row: catalog.products.get(id).row, product: id }))),
    ...[...creating].flatMap((id) => catalog.products.get(id).variants.filter((v) => v.picture?.startsWith("https://")).map((v) => ({ url: v.picture, sheet: "Variants", row: v.row, product: id }))),
    ...[...collections.collections.values()]
      .filter((c) => !c.exists && c.definition.picture)
      .map((c) => ({ url: c.definition.picture, sheet: "Collections", row: c.definition.row })),
  ];
  if (links.length > MAX_SIZE_ROWS) return nothing(refused(`The file has more than ${MAX_SIZE_ROWS} picture links; split it`));
  if (links.length) {
    // Only whether they load matters here, so they are not downloaded.
    const results = await pictureChecker(inspect ?? pictureLoads)(links.map((l) => l.url));
    for (const { url, ...where } of links) {
      const { error } = results.get(url);
      if (error) errors.push({ ...where, message: `Picture not usable: ${error}` });
    }
  }

  // Entries of the products in this sheet are about to be replaced, so they never count as "other".
  const sheetProductIds = [...found.values()]
    .filter((r) => r.product)
    .map((r) => r.product.productId);
  const sharedCache = new Map();
  const products = [];
  const builtOf = new Map();
  for (const id of ids) {
    const entry = {
      cfsProductId: id,
      title: null,
      productId: null,
      check: null,
      groups: [],
      removed: [],
      warnings: [],
      pictures: [],
      isNew: creating.has(id),
      variants: creating.has(id) ? catalog.products.get(id).variants : [],
      photos: creating.has(id) ? catalog.products.get(id).photos.length : 0,
      changes: [],
      unchanged: false,
    };
    products.push(entry);
    const lookup = found.get(id);
    if (!lookup) continue; // every row of this product has a problem
    if (lookup.error) {
      errors.push({
        sheet: null,
        row: null,
        product: id,
        message: lookup.error,
      });
      continue;
    }
    const current = lookup.product;
    entry.title = current.title;
    entry.productId = current.productId;
    // A product already in the shop: what its Products and Variants rows would change.
    if (!entry.isNew && catalog.products.has(id)) {
      const detail = await loadProductDetail(graphql, current.productId);
      const product = catalog.products.get(id);
      const named = product.collections.map((n) => collections.collections.get(n.toLowerCase())).filter(Boolean);
      product.collectionTags = named.filter((c) => c.tag).map((c) => c.tag);
      for (const c of named.filter((n) => n.id))
        errors.push({ sheet: "Products", row: product.row, product: id, message: `"${c.name}" is filled by hand; add this product to it in Shopify` });
      const diff = detail ? productDiff(catalog.products.get(id), detail) : null;
      if (!diff) errors.push({ sheet: null, row: null, product: id, message: "Shopify could not be read for this product just now; try again" });
      else {
        entry.changes = diff.changes;
        errors.push(...diff.problems.map((message) => ({ sheet: "Products", row: null, product: id, message })));
      }
    }
    if (!rows.has(id)) {
      // No options in the file: a new ordinary product, or one already in the shop.
      entry.check = { ready: true, problems: [], fromCents: null };
      builtOf.set(id, { current, product: null, pictures: [] });
      continue;
    }
    const { groups, choices } = rows.get(id);
    const built = buildProduct({ cfsProductId: id, groups, choices }, current);
    errors.push(...built.errors.map((e) => ({ ...e, product: id })));
    if (!built.product) continue;
    const planned = await planSizePictures(graphql, {
      cfsProductId: id,
      rows: sizes.rows.filter((r) => r.cfsProductId === id),
      built: built.product,
      check,
    });
    errors.push(...planned.errors);
    entry.pictures = planned.pictures;
    builtOf.set(id, { current, product: built.product, pictures: planned.add, sizePictures: planned.pictures });

    const keptIds = new Set(built.product.options.map((o) => o.cfsId));
    const { ready, problems, fromCents } = checkProduct(built.product);
    for (const problem of problems) {
      errors.push({
        sheet: null,
        row: null,
        product: id,
        message: `Not ready to sell: ${problem}`,
      });
    }
    entry.check = { ready, problems, fromCents };
    entry.groups = groupsPreview(built.product, groups);
    entry.removed = (current.options ?? [])
      .filter((o) => !keptIds.has(o.cfsId))
      .map((o) => o.label);
  }
  // Pictures already copied into Shopify are used as they are there; any still outside is copied
  // on import, so its product counts as changed.
  const outside = [...new Set([...builtOf.values()].flatMap((b) => (b.product ? outsidePictures(b.product) : [])))];
  const copies = outside.length ? await findCopies(graphql, outside) : null;
  if (copies)
    for (const built of builtOf.values()) if (built.product) built.product = withCopies(built.product, copies);
  // Shared-option checks come after every product is built, so their searches run together.
  await warmSharedOptions(
    graphql,
    [...builtOf.values()].filter((b) => b.product).map((b) => b.product.options),
    { cache: sharedCache },
  );
  for (const entry of products) {
    const built = builtOf.get(entry.cfsProductId);
    if (!built?.product) continue;
    const shared = await checkSharedOptions(graphql, built.product.options, {
      exceptProductIds: sheetProductIds,
      cache: sharedCache,
    });
    entry.warnings = [...costWarnings(built.product), ...shared.warnings];
    errors.push(
      ...shared.errors.map((message) => ({
        sheet: null,
        row: null,
        product: entry.cfsProductId,
        message,
      })),
    );
  }
  // Collections are made first, so tagged products join them as they are created.
  const plans = [...collections.collections.values()]
    .filter((c) => !c.exists || c.update)
    .map((c) => ({
      cfsProductId: `Collection: ${c.name}`,
      productId: null,
      title: c.name,
      ...(c.exists ? { collectionUpdate: c.update } : { collection: c.definition }),
    }));
  for (const entry of products) {
    entry.problems = errors.filter((e) => e.product === entry.cfsProductId);
    const built = builtOf.get(entry.cfsProductId);
    if (!built || entry.problems.length || !entry.check?.ready) continue;
    const sameOptions =
      !built.pictures.length &&
      (!built.product || (sameProduct(built.current, built.product) && !(copies && outsidePictures(built.product).length)));
    entry.unchanged = !entry.isNew && !entry.changes.length && sameOptions;
    if (entry.changes.length) {
      plans.push({
        cfsProductId: entry.cfsProductId,
        productId: entry.productId,
        title: entry.title,
        update: catalog.products.get(entry.cfsProductId),
      });
    }
    if (entry.isNew) {
      const product = catalog.products.get(entry.cfsProductId);
      const named = product.collections.map((n) => collections.collections.get(n.toLowerCase())).filter(Boolean);
      plans.push({
        cfsProductId: entry.cfsProductId,
        productId: null,
        title: entry.title,
        create: {
          product,
          tags: named.filter((c) => c.tag).map((c) => c.tag),
          addTo: named.filter((c) => c.id),
        },
        options: built.product ? { ...rows.get(entry.cfsProductId), sizePictures: built.sizePictures } : null,
      });
    } else if (!sameOptions) {
      plans.push({
        cfsProductId: entry.cfsProductId,
        productId: entry.productId,
        title: entry.title,
        ...built,
      });
    }
  }

  const importable =
    errors.length === 0 &&
    (products.length > 0 || collections.collections.size > 0) &&
    products.every((p) => p.check?.ready);
  return {
    preview: {
      importable,
      errors,
      products,
      collections: [...collections.collections.values()].map(({ name, exists, update, shopId }) => ({
        id: shopId ?? null,
        name,
        exists,
        changes: update?.changes ?? [],
      })),
    },
    plans: importable ? plans : [],
  };
}

/** What the page shows: prepareImport's preview, without the built data. */
export async function previewImport(graphql, bytes, options) {
  return (await prepareImport(graphql, bytes, options)).preview;
}
