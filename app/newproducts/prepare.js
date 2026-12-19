// Prepare: fills in the numbers staff used to copy by hand. Gives every new product a Product ID
// and a SKU, every size a variant SKU, ties the sizes and pictures to their products, and checks
// the lot. Pure: Shopify's facts come in as arguments.
import { brandPrefix } from "../brands/rules.js";
import { isProductKey } from "../import/sku.js";
import { highestSkuNumber, productSku, variantSku } from "./numbers.js";

const squash = (text) => String(text ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const isNumber = (text) => text !== "" && Number.isFinite(Number(text));
const money = (text) => (text === "" || !isNumber(text) ? "" : Number(text).toFixed(2));

/**
 * products, variantBlocks, galleryBlocks: from read-files.js. brands: [{ brandId, name }].
 * takenSkus: SKUs already in the shop. highestByPrefix: { CFSRAUCH: 11638 }. nextId(): a new
 * Product ID. pictures: Map of file name to URL for the pictures found in Shopify Files.
 */
export function prepare({ products, variantBlocks, galleryBlocks, optionBlocks = [], brands, takenSkus, highestByPrefix, nextId, pictures }) {
  const problems = [];
  const brandById = new Map(brands.map((b) => [b.brandId, b]));
  const out = products.map((p) => ({ ...p, brand: brandById.get(p.brandId) ?? null }));

  // Products: brand, prices, typed SKUs.
  const typed = new Map();
  for (const p of out) {
    if (!p.brand) problems.push(`Row ${p.row}: Brand ${p.brandId} is not known; add it on the Brands page`);
    if (p.price && !isNumber(p.price)) problems.push(`Row ${p.row}: the price "${p.price}" is not a number`);
    if (!p.sku) continue;
    const key = squash(p.sku);
    if (typed.has(key)) problems.push(`The SKU ${p.sku} is used by two products (rows ${typed.get(key)} and ${p.row})`);
    else typed.set(key, p.row);
    if (!p.productId && takenSkus.some((s) => squash(s) === key)) problems.push(`Row ${p.row}: the SKU ${p.sku} is already used in the shop`);
  }

  // Product IDs and SKUs, in file order.
  const prefixOf = (p) => {
    if (!p.brand) return null;
    try {
      return brandPrefix(p.brand.name);
    } catch (error) {
      problems.push(`Row ${p.row}: ${error.message}`);
      return null;
    }
  };
  const counters = {};
  for (const p of out) {
    const prefix = prefixOf(p);
    p.prefix = prefix;
    if (prefix && !(prefix in counters))
      counters[prefix] = Math.max(highestByPrefix[prefix] ?? 0, highestSkuNumber(prefix, out.map((o) => o.sku)));
  }
  for (const p of out) {
    if (p.sku && p.prefix && !/^CFS[A-Z0-9]+-\d+$/.test(p.sku))
      problems.push(`Row ${p.row}: the SKU "${p.sku}" must look like ${p.prefix}-001 (CFS, the brand in capitals, a dash, a number)`);
    if (!p.productId) p.productId = String(nextId());
    if (!p.sku && p.prefix) p.sku = productSku(p.prefix, ++counters[p.prefix]);
  }
  const seenIds = new Map();
  for (const p of out) {
    if (seenIds.has(p.productId)) problems.push(`The Product ID ${p.productId} is used twice (rows ${seenIds.get(p.productId)} and ${p.row})`);
    else seenIds.set(p.productId, p.row);
  }

  // Which product a block belongs to: a typed ID or SKU, the title row's text, or the order.
  const byId = new Map(out.map((p) => [p.productId, p]));
  const bySku = new Map(out.filter((p) => p.sku).map((p) => [squash(p.sku), p]));
  const viaSizes = new Map();
  const titleMatch = (text) => {
    const key = squash(text);
    if (!key) return null;
    if (viaSizes.has(key)) return viaSizes.get(key);
    const found = out.filter((p) => [p.sku, p.code, p.title].some((v) => v && squash(v) === key));
    return found.length === 1 ? found[0] : null;
  };
  const pair = (blocks, typedOf, titleOf, labelOf) => {
    const paired = new Map();
    const loose = [];
    blocks.forEach((block, at) => {
      const given = typedOf(block);
      const hit = given ? byId.get(given) ?? bySku.get(squash(given)) : null;
      const byTitle = !given && titleOf(block) ? titleMatch(titleOf(block)) : null;
      if (given && !hit) return void problems.push(`${labelOf(block)}: the product "${given}" is not in the Product file (leave it empty for a new product)`);
      const product = hit ?? byTitle;
      if (!product) return void loose.push(at);
      if ([...paired.values()].some((x) => x.product === product))
        problems.push(`"${product.title}" has two blocks (${labelOf(block)} and ${labelOf(blocks[[...paired.entries()].find(([, x]) => x.product === product)[0]])})`);
      else paired.set(at, { product, how: hit ? (byId.get(given) ? "by ID" : "by SKU") : "by title" });
    });
    const free = out.filter((p) => ![...paired.values()].some((x) => x.product === p));
    if (loose.length && loose.length === free.length) loose.forEach((at, i) => paired.set(at, { product: free[i], how: "by order" }));
    else for (const at of loose) problems.push(`${labelOf(blocks[at])} could not be paired with a product`);
    return paired;
  };

  // Sizes.
  const variants = [];
  const pairings = [];
  const sized = new Set();
  const sizePairs = pair(
    variantBlocks,
    (b) => b.rows.find((r) => r.product)?.product ?? "",
    (b) => b.title,
    (b) => (b.title ? `Sizes under "${b.title}" (row ${b.titleRow})` : `Sizes in row ${b.rows[0]?.row}`),
  );
  const annotatedVariants = variantBlocks.map((block, at) => {
    const hit = sizePairs.get(at);
    if (!hit) return { ...block, productId: "", rows: block.rows };
    const { product, how } = hit;
    sized.add(product);
    if (block.title) viaSizes.set(squash(block.title), product);
    pairings.push({ block: block.title, product: product.title, how });
    const names = new Set();
    const rows = block.rows.map((r, i) => {
      if (!r.name) problems.push(`Row ${r.row}: a size has no name`);
      if (!isNumber(r.price)) problems.push(`Row ${r.row}: the price "${r.price}" is not a number`);
      if (r.cost && !isNumber(r.cost)) problems.push(`Row ${r.row}: the cost "${r.cost}" is not a number`);
      const key = squash(r.name);
      if (key && names.has(key)) problems.push(`Row ${r.row}: "${r.name}" is listed twice for "${product.title}"`);
      names.add(key);
      const sku = r.sku || (product.sku ? variantSku(product.sku, i + 1) : "");
      variants.push({ ...r, productId: product.productId, productSku: product.sku, title: product.title, variantSku: sku, index: i + 1 });
      return { ...r, sku };
    });
    return { ...block, productId: product.productId, rows };
  });
  for (const p of out) if (!sized.has(p)) problems.push(`"${p.title}" (row ${p.row}) has no sizes`);

  // Type 2 rows: groups and choices, on the product's own SKU. Sizes are named by ID or by name.
  const options = { groups: [], choices: [] };
  const optionPairs = pair(
    optionBlocks,
    (b) => b.rows.find((r) => r.product)?.product ?? "",
    (b) => b.title,
    (b) => (b.title ? `Choices under "${b.title}" (row ${b.titleRow})` : `Choices in row ${b.rows[0]?.row}`),
  );
  let optionPictures = 0;
  optionBlocks.forEach((block, at) => {
    const hit = optionPairs.get(at);
    if (!hit) return;
    const { product } = hit;
    if (!isProductKey(product.sku)) return void problems.push(`"${product.title}" has choices, but its SKU "${product.sku}" is not like CFSMALIVING-001`);
    const sizes = variants.filter((v) => v.productId === product.productId);
    const sizeOf = (token) => (/^\d+$/.test(token) ? sizes.find((v) => String(v.index) === token) : sizes.find((v) => squash(v.name) === squash(token)));
    const groupsHere = new Map();
    const choicesHere = new Map();
    for (const r of block.rows) {
      if (!r.group) { problems.push(`Row ${r.row}: this choice has no group (headerTxt)`); continue; }
      if (!r.name) { problems.push(`Row ${r.row}: a choice has no name`); continue; }
      if (!isNumber(r.price)) { problems.push(`Row ${r.row}: the price "${r.price}" is not a number`); continue; }
      if (r.cost && !isNumber(r.cost)) { problems.push(`Row ${r.row}: the cost "${r.cost}" is not a number`); continue; }
      const step = Number.isFinite(Number(r.step)) && r.step !== "" ? Number(r.step) : 99;
      if (!groupsHere.has(squash(r.group))) groupsHere.set(squash(r.group), { name: r.group, step });
      else groupsHere.get(squash(r.group)).step = Math.min(groupsHere.get(squash(r.group)).step, step);
      const tokens = r.parents.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      const ids = [];
      for (const token of tokens) {
        const size = sizeOf(token);
        if (size) ids.push(String(size.index));
        else problems.push(`Row ${r.row}: the size "${token}" is not a size of "${product.title}"`);
      }
      const key = `${squash(r.group)}\n${squash(r.name)}`;
      if (!choicesHere.has(key)) choicesHere.set(key, { group: r.group, name: r.name, order: [], image: "", perSize: new Map(), all: null });
      const choice = choicesHere.get(key);
      if (/^\d+$/.test(r.order) && Number(r.order) >= 1) choice.order.push(Number(r.order));
      if (r.image && !choice.image) {
        const url = pictures.get(r.image);
        if (url) (choice.image = url, optionPictures++);
        else problems.push(`Row ${r.row}: the picture "${r.image}" was not found in Shopify Files`);
      }
      if (!ids.length) choice.all = { price: r.price, cost: r.cost };
      for (const id of ids) {
        if (choice.perSize.has(id)) problems.push(`Row ${r.row}: "${r.name}" is listed twice for size ${id}`);
        else choice.perSize.set(id, { price: r.price, cost: r.cost });
      }
    }
    const byStep = [...groupsHere.values()].sort((a, b) => a.step - b.step);
    byStep.forEach((g, i) =>
      options.groups.push({ "CFS product ID": product.sku, Group: g.name, "Display order": i + 1, Required: "Yes", "Choose after": i ? byStep[i - 1].name : "", Type: "Choose one", "Max quantity": "" }),
    );
    for (const c of choicesHere.values()) {
      const ids = [...c.perSize.keys()].sort((a, b) => Number(a) - Number(b));
      const prices = ids.map((id) => money(c.perSize.get(id).price));
      const costs = ids.map((id) => money(c.perSize.get(id).cost));
      const base = ids.length ? prices : [money(c.all.price)];
      const same = new Set(prices).size <= 1;
      const costSame = new Set(costs).size <= 1;
      options.choices.push({
        "CFS product ID": product.sku,
        Group: c.group,
        Choice: c.name,
        "Display order": c.order.length ? Math.min(...c.order) : "",
        "Price (£)": ids.length ? (same ? prices[0] : prices.reduce((a, b) => (Number(a) <= Number(b) ? a : b))) : base[0],
        Sizes: ids.join(";"),
        "Size prices": same ? "" : ids.map((id, i) => `${id}=${prices[i]}`).join(";"),
        "CFS choice ID": "",
        "Option code": "",
        "Image URL": c.image,
        Details: "",
        "Inside colour": "",
        "Cost price": ids.length ? (costSame ? costs[0] : costs.reduce((a, b) => (Number(a) <= Number(b) ? a : b))) : money(c.all.cost),
        "Size cost prices": costSame ? "" : ids.map((id, i) => `${id}=${costs[i]}`).join(";"),
        "Supplier cost price": "",
        "Size supplier cost prices": "",
      });
    }
  });

  // Pictures: the thumb, then the gallery, looked up in Shopify Files.
  const galleryPairs = pair(
    galleryBlocks,
    (b) => b.rows.find((r) => r.product)?.product ?? "",
    () => "",
    (b) => `Pictures in row ${b.rows[0]?.row}`,
  );
  const names = new Map(out.map((p) => [p, p.thumb ? [{ image: p.thumb, row: p.row }] : []]));
  const annotatedGallery = galleryBlocks.map((block, at) => {
    const hit = galleryPairs.get(at);
    if (!hit) return { ...block, productId: "" };
    names.get(hit.product).push(...block.rows.filter((r) => r.image).map((r) => ({ image: r.image, row: r.row })));
    return { ...block, productId: hit.product.productId };
  });
  let found = optionPictures;
  const photos = new Map();
  for (const [p, list] of names) {
    const urls = [];
    for (const { image, row } of list) {
      const url = pictures.get(image);
      if (url) (urls.push(url), found++);
      else problems.push(`Row ${row}: the picture "${image}" was not found in Shopify Files`);
    }
    photos.set(p, urls.join(";"));
  }

  const workbook = {
    products: out.map((p) => ({
      "Product ID": p.productId,
      Title: p.title,
      Description: p.description,
      Brand: p.brand?.name ?? "",
      "Product type": p.type,
      Tags: "",
      "Option name": "Size",
      "Photo links": photos.get(p) ?? "",
      "SEO title": "",
      "SEO description": "",
      Collections: "",
      "CFS SKU": p.sku,
    })),
    variants: variants.map((v) => ({
      "Product ID": v.productId,
      "Size ID": String(v.index),
      Name: v.name,
      Price: money(v.price),
      "Compare at price": "",
      "Cost price": money(v.cost),
      Barcode: "",
      "Weight (kg)": "",
      "Made to order": "Yes",
      "Picture link": "",
      SKU: v.variantSku,
    })),
  };
  return {
    products: out,
    variants,
    pairings,
    variantBlocks: annotatedVariants,
    galleryBlocks: annotatedGallery,
    workbook,
    problems,
    options,
    counts: { products: out.length, variants: variants.length, pictures: found, groups: options.groups.length, choices: options.choices.length },
  };
}

const cell = (value) => {
  const s = String(value ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const line = (headers, row) => headers.map((h) => cell(row[h])).join(",");

/** The team's own files with the numbers filled in: { products, variants, gallery } as CSV text. */
export function filledFiles(result) {
  const productHeaders = Object.keys(result.products[0]?.extra ?? {});
  for (const name of ["Product ID", "SKU"]) if (!productHeaders.includes(name)) productHeaders.unshift(name);
  const products = [productHeaders.join(",")];
  for (const p of result.products) products.push(line(productHeaders, { ...p.extra, "Product ID": p.productId, SKU: p.sku }));

  const variantHeaders = Object.keys(result.variantBlocks.find((b) => b.titleRaw)?.titleRaw ?? result.variantBlocks[0]?.rows[0]?.raw ?? {});
  for (const name of ["iProAttrId", "vSKU"]) if (!variantHeaders.includes(name)) variantHeaders.push(name);
  const variants = [variantHeaders.join(",")];
  const blank = variantHeaders.map(() => "").join(",");
  result.variantBlocks.forEach((block, i) => {
    if (i > 0) variants.push(blank);
    if (block.titleRaw) variants.push(line(variantHeaders, block.titleRaw));
    block.rows.forEach((r, n) => variants.push(line(variantHeaders, { ...r.raw, "iProduct Id": block.productId || r.product, vSKU: r.sku, iProAttrId: String(n + 1) })));
  });

  const galleryHeaders = Object.keys(result.galleryBlocks[0]?.rows[0]?.raw ?? { ProductId: 1, Image: 1 });
  const gallery = [galleryHeaders.join(",")];
  const emptyGallery = galleryHeaders.map(() => "").join(",");
  result.galleryBlocks.forEach((block, i) => {
    if (i > 0) gallery.push(emptyGallery);
    for (const r of block.rows) gallery.push(line(galleryHeaders, { ...r.raw, ProductId: block.productId || r.product }));
  });
  return { products: products.join("\n") + "\n", variants: variants.join("\n") + "\n", gallery: gallery.join("\n") + "\n" };
}
