// Makes the options file for products that are already in the shop, from the two CFS "Froogle"
// files alone. Sizes stay the shop's own variants; the other headings become options.
import { parseSku } from "../import/sku.js";
import { writeWorkbook } from "../import/spreadsheet.server.js";
import { convertProduct, pictureSlug } from "./convert.js";
import { pickFroogle } from "./froogle-pick.js";

/** A trial copy of product 123 has SKUs like UD-99123-<size ID>. */
export const TRIAL_PREFIX = "99";
const TYPE = { option: "Choose one", accessory: "Add-on with quantity" };
const ACCESSORY_LIMIT = "5";

/** The shop's variants of one product number, by their CFS size ID. */
async function inShop(shopVariants, number) {
  const found = new Map();
  const all = [];
  for (const variant of await shopVariants(number)) {
    const sku = parseSku(variant.sku);
    if (sku?.size && sku.key === number) {
      found.set(sku.size, variant);
      all.push({ size: sku.size, ...variant });
    }
  }
  found.all = all;
  return found;
}

/** The priced heading must come first, as it is the one that becomes the sizes. */
function asAttributes(rows) {
  const extra = new Set(
    [...new Set(rows.map((r) => r.headerTxt))].filter(
      (header) => /Accessories/i.test(header) || rows.every((r) => r.headerTxt !== header || !Number(r.Price)),
    ),
  );
  return rows.map((r) => ({
    iProAttrId: r.iProAttrId,
    headerTxt: r.headerTxt,
    vOptions: r.Option,
    fPrice: r.Price,
    iProAttrParentId: r.iProAttrParentId,
    steps: extra.has(r.headerTxt) ? "2" : "1",
    iDispOrder: r.DisplayOrder,
    iDimensions: r.iDimensions ?? "",
  }));
}

async function productSheet(id, rows, product, { own, trial }, works) {
  const target = trial.size ? trial : own;
  const number = trial.size ? TRIAL_PREFIX + id : id;
  if (!target.size) return { reason: "it is not in this shop (no SKU with its product ID)" };

  const converted = convertProduct({ id, attrs: asAttributes(rows), accessories: [], prices: [], mode: "regular" });
  if (converted.problems.length) return { reason: [...new Set(converted.problems)].join("; ") };
  const sizes = converted.variants.filter((v) => target.has(v.id));
  if (!sizes.length) return { reason: "none of its sizes is in this shop" };

  const warnings = [];
  if (trial.size) warnings.push(`${id}: made for the trial copy (product ${number}), not the live product`);
  const missing = converted.variants.filter((v) => !target.has(v.id)).map((v) => v.name);
  if (missing.length) warnings.push(`${id}: no variant in the shop for ${missing.join(", ")}`);
  const spare = rows.filter((r) => target.has(r.iProAttrId) && !converted.variants.some((v) => v.id === r.iProAttrId));
  if (spare.length)
    warnings.push(`${number}: remove these variants before importing, or they will show as sizes: ${spare.map((r) => r.Option).join(", ")}`);

  const folder = String(product["Thumb Image"] ?? "").replace(/\/[^/]*$/, "");
  const picture = async (name) => {
    const url = folder && `${folder}/${encodeURIComponent(`V-${id}-${pictureSlug(name)}.jpg`)}`;
    return url && (await works(url)) ? url : "";
  };

  const groups = converted.groups.map((g, i) => ({
    "CFS product ID": number,
    Group: g.name,
    "Display order": String(i + 1),
    Required: g.required ? "Yes" : "No",
    "Choose after": "",
    Type: TYPE[g.kind],
    "Max quantity": g.kind === "accessory" ? ACCESSORY_LIMIT : "",
  }));

  const addOns = new Set(converted.groups.filter((g) => g.kind === "accessory").map((g) => g.name));
  const place = new Map();
  const choices = [];
  const noPicture = [];
  for (const choice of converted.choices) {
    const source = rows.find((r) => r.Option.trim() === choice.label);
    let price = choice.price;
    // Only add-ons take the shop's price: a free fabric's variant carries the whole product's price.
    if (addOns.has(choice.group)) {
      const variant = own.get(source.iProAttrId) ?? target.get(source.iProAttrId);
      if (variant) price = Number(variant.price).toFixed(2);
      else warnings.push(`${id}: ${choice.label} has no variant in the shop, so the Froogle price £${price} is used`);
    }
    place.set(choice.group, (place.get(choice.group) ?? 0) + 1);
    const image = await picture(choice.label);
    if (!image) noPicture.push(choice.label);
    choices.push({
      "CFS product ID": number,
      Group: choice.group,
      Choice: choice.label,
      "Display order": String(place.get(choice.group)),
      "Price (£)": price,
      "CFS choice ID": source.iProAttrId,
      "Image URL": image,
      "Cost price": Number(source.CostPrice) > 0 ? source.CostPrice : "",
    });
  }

  const sizeRows = [];
  for (const size of sizes) {
    const image = await picture(size.name);
    if (!image) noPicture.push(size.name);
    else
      sizeRows.push({
        "CFS product ID": number,
        "Size ID": size.id,
        "Image URL": image,
        // A door drawing belongs on its card only.
        "Show in gallery": converted.optionName === "Size" ? "" : "No",
      });
  }
  if (noPicture.length) warnings.push(`${id}: no picture for ${noPicture.join(", ")}`);
  // Every variant carrying a choice's ID, however many colours repeat it.
  const extras = target.all.filter((v) => spare.some((r) => r.iProAttrId === v.size));
  return { groups, choices, sizes: sizeRows, warnings, extras, number };
}

/**
 * data: { products, variants } (rows of the two Froogle files). shopVariants(number) resolves
 * [{ id, sku, title, price, product: { id } }]; works(url) resolves true when a picture link loads.
 * Returns { files: [{ name, bytes }], written, problems, warnings, removals }.
 */
export async function convertFroogle({ products, variants }, { shopVariants, works }) {
  const byId = new Map();
  for (const row of pickFroogle(variants)) {
    if (!byId.has(row["Product Id"])) byId.set(row["Product Id"], []);
    byId.get(row["Product Id"]).push(row);
  }
  const all = { groups: [], choices: [], sizes: [] };
  const problems = [];
  const warnings = [];
  const removals = [];
  let written = 0;
  const shop = new Map();
  for (const id of byId.keys())
    shop.set(id, { own: await inShop(shopVariants, id), trial: await inShop(shopVariants, TRIAL_PREFIX + id) });
  // Trial copies mean the team is still testing, so no live product goes in the file.
  const testing = [...shop.values()].some((s) => s.trial.size);
  const wanted = [...byId].filter(([id]) => !testing || shop.get(id).trial.size);
  const held = byId.size - wanted.length;
  if (held) warnings.push(`${held} product${held === 1 ? "" : "s"} left out while trial copies exist; delete the copies to include them`);
  for (const [id, rows] of wanted) {
    const product = products.find((p) => p["Product Id"] === id) ?? {};
    const sheet = await productSheet(id, rows, product, shop.get(id), works);
    if (sheet.reason) {
      problems.push({ id, name: product["Product Name"] ?? "", reason: sheet.reason });
      continue;
    }
    written += 1;
    all.groups.push(...sheet.groups);
    all.choices.push(...sheet.choices);
    all.sizes.push(...sheet.sizes);
    warnings.push(...sheet.warnings);
    for (const productId of new Set(sheet.extras.map((v) => v.product?.id)))
      removals.push({
        number: sheet.number,
        name: product["Product Name"] ?? "",
        productId,
        variants: sheet.extras
          .filter((v) => v.product?.id === productId)
          .map((v) => ({ id: v.id, sku: v.sku, title: v.title, price: v.price })),
      });
  }
  const files = written ? [{ name: "options.xlsx", bytes: await writeWorkbook(all.groups, all.choices, all.sizes) }] : [];
  return { files, written, problems, warnings, removals };
}
