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
import { nextBrandId } from "../brands/rules.js";
import { createBrand, listBrands, markSynced } from "../brands/store.server.js";

const FIELDS = SECTIONS.flatMap((s) => s.fields);
const refuse = (errors) => Response.json({ errors: [].concat(errors) }, { status: 400 });

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const brands = await listBrands(prisma, session.shop);
  return { canWrite: writesAllowed(session.shop), brands, nextId: nextBrandId(brands.map((b) => b.brandId)) };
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
    ({ brandId } = await createBrand(prisma, session.shop, {
      name: values.name,
      data: { shopper, internal, images },
      createdBy: staffFrom(session, sessionToken).name,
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
