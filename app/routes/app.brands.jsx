// Brands: add a brand and see the ones there are. Saved in the database, and its shopper-facing
// part is sent to Shopify as a metaobject.
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { writesAllowed } from "../import/import-run.server.js";
import { staffFrom } from "../import/staff.server.js";
import { BrandPage } from "../brands/brand-form.jsx";
import { SECTIONS, splitBrand, validateBrand } from "../brands/fields.js";
import { ensureDefinition, syncBrand, uploadImage } from "../brands/metaobject.server.js";
import { mergeBrands, nextBrandId } from "../brands/rules.js";
import { listShopBrands, loadCfsBrands, readBrandFile } from "../brands/shop-brands.server.js";
import { createBrand, listBrands, markSynced } from "../brands/store.server.js";
import { listVendors } from "../import/details.server.js";
import { MAX_FILE_BYTES } from "../import/preview.server.js";

const FIELDS = SECTIONS.flatMap((s) => s.fields);
const refuse = (errors) => Response.json({ errors: [].concat(errors) }, { status: 400 });

/** The brands as Shopify has them (its vendors and cfs_brand entries) plus the ones saved here. */
async function allBrands(admin, shop) {
  const [inShopify, saved, vendors] = await Promise.all([
    listShopBrands(admin.graphql),
    listBrands(prisma, shop),
    listVendors(admin.graphql),
  ]);
  return { inShopify, brands: mergeBrands(inShopify, saved, vendors), vendors };
}

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  const { brands } = await allBrands(admin, session.shop);
  const ids = brands.map((b) => b.brandId).filter((id) => id !== null);
  return { canWrite: writesAllowed(session.shop), brands, nextId: nextBrandId(ids) };
};

/** Reads the form: text, ticks, categories, and which pictures were chosen. */
function readForm(form) {
  const values = {};
  const pictures = {};
  for (const field of FIELDS) {
    if (field.type === "image") {
      const file = form.get(field.name);
      if (file && typeof file !== "string" && file.size > 0) pictures[field.name] = file;
    } else if (field.type === "categories") values[field.name] = form.getAll(field.name).map(String);
    else if (field.type === "checkbox") values[field.name] = form.get(field.name) === "on";
    else values[field.name] = String(form.get(field.name) ?? "").trim();
  }
  return { values, pictures };
}

async function syncSaved(admin, db, shop, brandId, shopper, images) {
  try {
    await ensureDefinition(admin.graphql);
    const { shopifyId } = await syncBrand(admin.graphql, { brandId, shopper, images });
    await markSynced(db, shop, brandId, { shopifyId });
    return null;
  } catch (error) {
    await markSynced(db, shop, brandId, { error: error.message });
    return error.message;
  }
}

export const action = async ({ request }) => {
  const { admin, session, sessionToken } = await authenticate.admin(request);
  if (!writesAllowed(session.shop)) return refuse("Saving is not switched on for this store");
  const form = await request.formData();

  if (form.get("intent") === "load") {
    const file = form.get("file");
    if (!file || typeof file === "string" || file.size === 0) return refuse("Choose the CFS brands file first");
    if (file.size > MAX_FILE_BYTES) return refuse("The file is larger than 5 MB");
    // eslint-disable-next-line no-undef
    const read = await readBrandFile(Buffer.from(await file.arrayBuffer()), file.name);
    if (read.errors.length) return refuse(read.errors.slice(0, 10));
    try {
      return Response.json({ loaded: await loadCfsBrands(admin.graphql, read.rows) });
    } catch (error) {
      // The reason (for example Shopify refusing the brand definition) shown on the page.
      return refuse(`Shopify refused the brand definition: ${error.message}`);
    }
  }

  if (form.get("intent") === "sync") {
    const brandId = Number(form.get("brandId"));
    const row = await prisma.brand.findFirst({ where: { shop: session.shop, brandId } });
    if (!row) return refuse("That brand was not found");
    const { shopper, images = {} } = row.data;
    const syncError = await syncSaved(admin, prisma, session.shop, brandId, shopper, images);
    return Response.json({ brandId, name: row.name, syncError });
  }

  const { values, pictures } = readForm(form);
  const problems = validateBrand({ ...values, ...Object.fromEntries(Object.keys(pictures).map((k) => [k, "chosen"])) });
  if (problems.length) return refuse(problems);

  const images = {};
  try {
    for (const [name, file] of Object.entries(pictures)) {
      // eslint-disable-next-line no-undef
      const bytes = Buffer.from(await file.arrayBuffer());
      images[name] = await uploadImage(admin.graphql, { name: file.name, type: file.type, bytes });
    }
  } catch (error) {
    return refuse(error.message);
  }

  const { shopper, internal } = splitBrand(values);
  let brandId;
  try {
    const { inShopify, vendors } = await allBrands(admin, session.shop);
    ({ brandId } = await createBrand(prisma, session.shop, {
      name: values.name,
      data: { shopper, internal, images },
      createdBy: staffFrom(session, sessionToken).name,
      known: [...inShopify, ...vendors.map((name) => ({ brandId: null, name }))],
    }));
  } catch (error) {
    return refuse(error.message);
  }
  const syncError = await syncSaved(admin, prisma, session.shop, brandId, shopper, images);
  return Response.json({ brandId, name: values.name, syncError });
};

export default function Brands() {
  return <BrandPage {...useLoaderData()} />;
}
