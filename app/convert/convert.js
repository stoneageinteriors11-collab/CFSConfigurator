// Turns one product's CFS rows into variants, option groups and choices. No files, no network.
// Anything the rules do not cover is reported in "problems", and the product is then left out.

const MAX_VARIANTS = 250;

export const pictureSlug = (name) =>
  String(name).replace(/[()]/g, "").replace(/\s*:\s*/g, "-").trim().replace(/\s+/g, "-");

const cents = (price) => Math.round(Number(price) * 100);
const pounds = (value) => (value / 100).toFixed(2);
const plain = (text) => String(text ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const heading = (header) => header.split(/<br\s*\/?>/i)[0].replace(/^Select\s+/, "").trim();
const groupName = (header) => {
  const name = heading(header);
  return { Color: "Colour", Lightings: "Lighting", Top: "Top Unit" }[name] ?? name;
};
const variantOptionName = (header) => (["Option", "Height"].includes(heading(header)) ? "Size" : heading(header));
const byOrder = (a, b) => Number(a.steps) - Number(b.steps) || Number(a.iDispOrder) - Number(b.iDispOrder);
const isTop = (row) => row.iProAttrParentId === "0" || !row.iProAttrParentId;

/** What CFS takes off, as a factor; the same for every priced row of a product. */
function saleFactor(prices, problems) {
  const factors = prices
    .filter((p) => Number(p.Price) > 0 && Number(p.DiscPrice) > 0)
    .map((p) => Number(p.DiscPrice) / Number(p.Price));
  if (factors.some((f) => Math.abs(f - factors[0]) > 0.001)) problems.push("its prices are discounted differently");
  return factors[0] ?? 1;
}

const sizeLabel = (row) => {
  const size = /W\s*([\d.]+)\s*cm\s*x\s*H\s*([\d.]+)\s*cm/i.exec(row.iDimensions ?? "");
  return size ? `${row.vOptions.trim()} (W${size[1]} x H${size[2]} cm)` : row.vOptions.trim();
};

/** byVariant: variant id -> price in pence. Gives a choice's price columns and the sizes it is on. */
function priced(byVariant, variantIds) {
  const entries = variantIds.filter((id) => byVariant.has(id)).map((id) => [id, byVariant.get(id)]);
  const first = entries[0][1];
  return {
    price: pounds(first),
    sizes: entries.length === variantIds.length ? [] : entries.map(([id]) => id),
    sizePrices: Object.fromEntries(entries.filter(([, v]) => v !== first).map(([id, v]) => [id, pounds(v)])),
  };
}

export function convertProduct({ id, attrs, accessories, prices, mode }) {
  const problems = [];
  const warnings = [];
  const out = { id, optionName: null, variants: [], groups: [], choices: [], problems, warnings };
  if (!attrs.length) {
    problems.push("it has no options in the export");
    return out;
  }
  // Some handle choices have no heading in CFS; their names say what they are.
  if (attrs.every((r) => heading(r.headerTxt) || /\bHandle\b/i.test(r.vOptions)))
    attrs = attrs.map((r) => (heading(r.headerTxt) ? r : { ...r, headerTxt: "Select Handle" }));
  if (attrs.some((r) => !heading(r.headerTxt))) {
    problems.push("an option has no heading, so it cannot be named");
    return out;
  }
  const rows = [...attrs].sort(byOrder);
  const base = rows.find((r) => isTop(r) && heading(r.headerTxt) !== "Color");
  if (!base) {
    problems.push("no option group can be the variant");
    return out;
  }
  const factor = saleFactor(prices, problems);
  const sell = (price) => Math.round(cents(price) * (mode === "sale" ? factor : 1));

  const baseRows = rows.filter((r) => isTop(r) && r.headerTxt === base.headerTxt);
  out.optionName = variantOptionName(base.headerTxt);
  out.variants = baseRows.map((r) => ({
    id: r.iProAttrId,
    name: r.vOptions.trim(),
    label: out.optionName === "Size" ? sizeLabel(r) : r.vOptions.trim(),
    price: pounds(sell(r.fPrice)),
    compareAt: mode === "sale" && sell(r.fPrice) < cents(r.fPrice) ? pounds(cents(r.fPrice)) : "",
  }));
  if (baseRows.some((r) => !(Number(r.fPrice) > 0))) problems.push("a variant has no price");
  if (out.variants.length > MAX_VARIANTS)
    problems.push(`it has ${out.variants.length} variants; the app holds at most ${MAX_VARIANTS}`);
  if (new Set(out.variants.map((v) => v.label)).size !== out.variants.length)
    problems.push("two variants have the same name");

  const variantIds = out.variants.map((v) => v.id);
  const byId = new Map(rows.map((r) => [r.iProAttrId, r]));
  // group name -> choice name -> { row, byVariant }
  const groups = new Map();
  const add = (row, label, ids) => {
    const name = groupName(row.headerTxt);
    if (!groups.has(name)) groups.set(name, new Map());
    const choices = groups.get(name);
    if (!choices.has(label)) choices.set(label, { row, byVariant: new Map() });
    for (const variantId of ids) choices.get(label).byVariant.set(variantId, sell(row.fPrice));
  };
  for (const row of rows) {
    if (baseRows.includes(row)) continue;
    const label = row.vOptions.trim();
    if (!isTop(row)) {
      if (variantIds.includes(row.iProAttrParentId)) add(row, label, [row.iProAttrParentId]);
      else if (byId.has(row.iProAttrParentId)) problems.push(`"${label}" depends on another option, not on the variant`);
      else warnings.push(`"${label}" belongs to a size that no longer exists; skipped`);
      continue;
    }
    // "With Passepartout - Height : 210cm" is one choice, offered on the 210cm variants.
    const ending = /^(.*?)\s+-\s+((?:Height|Length)\s*:\s*\S+)$/.exec(label);
    if (!ending) add(row, label, variantIds);
    else {
      const ids = out.variants.filter((v) => `${v.name} `.startsWith(`${ending[2]} `)).map((v) => v.id);
      if (!ids.length) problems.push(`no variant matches "${label}"`);
      add(row, ending[1], ids);
    }
  }
  for (const [name, choices] of groups) {
    const list = [...choices].filter(([, c]) => c.byVariant.size);
    if (!list.length) continue;
    // Some products list their accessories as options; those are extras the shopper may skip.
    const addOn = name === "Accessories";
    // Every other group must offer something free on each variant, or its price may not be an extra.
    const free = variantIds.every((v) => list.some(([, c]) => c.byVariant.get(v) === 0));
    if (name !== "Colour" && !addOn && !free) problems.push(`cannot tell whether "${name}" prices are extra to the variant price`);
    out.groups.push({ name, required: !addOn, kind: addOn ? "accessory" : "option" });
    for (const [label, choice] of list) {
      out.choices.push({ group: name, label, ...priced(choice.byVariant, variantIds), pictureName: label, details: "" });
    }
  }
  addAccessories(out, accessories, variantIds, factor, mode);
  return out;
}

function addAccessories(out, accessories, variantIds, factor, mode) {
  const rows = accessories.filter((r) => r.iFlag === "1");
  if (!rows.length) return;
  if (new Set(rows.map((r) => r.insideColor)).size > 1) {
    out.problems.push("its accessories differ by inside colour");
    return;
  }
  const items = new Map();
  for (const row of rows) {
    const ids = row.iProAttrId === "0" ? variantIds : [row.iProAttrId].filter((v) => variantIds.includes(v));
    if (!ids.length) continue;
    const group = groupName(row.accessDesc);
    const label = row.accessOption.trim();
    const key = `${group}\n${label}`;
    const item = items.get(key) ?? { group, label, row, byVariant: new Map() };
    const price = Math.round(cents(row.accessPrice) * (mode === "sale" ? factor : 1));
    for (const v of ids) item.byVariant.set(v, price);
    items.set(key, item);
  }
  const rank = (g) => (/for All/.test(g) ? 0 : /Compartment/.test(g) ? 1 : g === "Lighting" ? 2 : 3);
  const names = [...new Set([...items.values()].map((i) => i.group))].sort(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b, "en", { numeric: true }),
  );
  for (const name of names) {
    out.groups.push({ name, required: false, kind: "accessory" });
    const inGroup = [...items.values()]
      .filter((i) => i.group === name)
      .sort((a, b) => Number(a.row.iDisplayOrder) - Number(b.row.iDisplayOrder));
    for (const item of inGroup) {
      out.choices.push({
        group: name,
        label: item.label,
        ...priced(item.byVariant, variantIds),
        accessoryImage: item.row.accessImg,
        details: plain(item.row.accessDim),
      });
    }
  }
}
