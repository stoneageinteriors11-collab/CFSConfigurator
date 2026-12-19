// Sends the shopper-facing part of a brand to Shopify as a metaobject (type $app:cfs_brand), and puts
// brand pictures into Shopify's Files. Needs the write_metaobjects and write_files scopes.
import { callShopify } from "../import/shopify-writes.server.js";

// "$app:" makes the type the app's own, so no other app can have taken the name.
export const TYPE = "$app:cfs_brand";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// key -> [Shopify type, the name the brand form uses]
const FIELDS = [
  ["name", "single_line_text_field", "name"],
  ["original_name", "single_line_text_field", "originalName"],
  ["brand_id", "number_integer", "brandId"],
  ["details", "multi_line_text_field", "details"],
  ["long_description", "multi_line_text_field", "longDescription"],
  ["home_text", "multi_line_text_field", "homeText"],
  ["warranty", "multi_line_text_field", "warranty"],
  ["delivery_info", "single_line_text_field", "deliveryInfo"],
  ["categories", "list.single_line_text_field", "categories"],
  ["display_variants_in", "single_line_text_field", "displayVariantsIn"],
  ["status", "single_line_text_field", "status"],
  ["display_order", "number_integer", "displayOrder"],
  ["home_page_popular", "boolean", "homePagePopular"],
  ["show_in_footer", "boolean", "showInFooter"],
  ["seo_title", "single_line_text_field", "seoTitle"],
  ["seo_description", "multi_line_text_field", "seoDescription"],
  ["review_seo_title", "single_line_text_field", "reviewSeoTitle"],
  ["review_seo_description", "multi_line_text_field", "reviewSeoDescription"],
  ["logo", "file_reference", "logo"],
  ["banner", "file_reference", "banner"],
  ["image3", "file_reference", "image3"],
  ["image4", "file_reference", "image4"],
  ["image5", "file_reference", "image5"],
];

const FIND = `#graphql
  query CfsBrandDefinition { metaobjectDefinitionByType(type: "${TYPE}") { id } }`;

const MAKE = `#graphql
  mutation CfsMakeBrandDefinition($definition: MetaobjectDefinitionCreateInput!) {
    metaobjectDefinitionCreate(definition: $definition) { userErrors { message } }
  }`;

const SAVE = `#graphql
  mutation CfsSaveBrand($handle: MetaobjectHandleInput!, $metaobject: MetaobjectUpsertInput!) {
    metaobjectUpsert(handle: $handle, metaobject: $metaobject) {
      metaobject { id }
      userErrors { message }
    }
  }`;

const STAGE = `#graphql
  mutation CfsStageBrandImage($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets { url resourceUrl parameters { name value } }
      userErrors { message }
    }
  }`;

const FILE = `#graphql
  mutation CfsMakeBrandFile($files: [FileCreateInput!]!) {
    fileCreate(files: $files) { files { id } userErrors { message } }
  }`;

const refuse = (errors) => {
  if (errors?.length) throw new Error(errors.map((e) => e.message).join("; "));
};

/** Makes the cfs_brand definition when the shop has none. */
export async function ensureDefinition(graphql) {
  const found = await callShopify(graphql, FIND, {});
  if (found.metaobjectDefinitionByType) return;
  const made = await callShopify(graphql, MAKE, {
    definition: {
      type: TYPE,
      name: "CFS brand",
      displayNameKey: "name",
      // Staff can see and edit the entries in admin, and the theme can read them.
      access: { admin: "MERCHANT_READ_WRITE", storefront: "PUBLIC_READ" },
      fieldDefinitions: FIELDS.map(([key, type]) => ({ key, type, name: key.replaceAll("_", " ") })),
    },
  });
  refuse(made.metaobjectDefinitionCreate.userErrors);
}

const asText = (value) => (Array.isArray(value) ? JSON.stringify(value) : String(value));
const hasValue = (value) => (Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && String(value).trim() !== "");

/** Saves a brand. images: { logo: fileId, ... } replaces the picture fields. Safe to run again. */
export async function syncBrand(graphql, { brandId, shopper, images = {} }) {
  const values = { ...shopper, ...images, brandId };
  const fields = FIELDS.filter(([, , name]) => hasValue(values[name])).map(([key, , name]) => ({
    key,
    value: asText(values[name]),
  }));
  const saved = await callShopify(graphql, SAVE, {
    handle: { type: TYPE, handle: `brand-${brandId}` },
    metaobject: { fields },
  });
  refuse(saved.metaobjectUpsert.userErrors);
  return { shopifyId: saved.metaobjectUpsert.metaobject.id };
}

const postForm = (url, form) => fetch(url, { method: "POST", body: form });

/** Puts a picture into Shopify's Files. Returns the file's ID. */
export async function uploadImage(graphql, { name, type, bytes }, { post = postForm } = {}) {
  if (!/^image\//.test(type ?? "")) throw new Error(`${name}: Choose a picture (JPG, PNG or WebP)`);
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error(`${name} is larger than 5 MB`);
  const staged = await callShopify(graphql, STAGE, {
    input: [{ filename: name, mimeType: type, resource: "IMAGE", httpMethod: "POST", fileSize: String(bytes.length) }],
  });
  refuse(staged.stagedUploadsCreate.userErrors);
  const [target] = staged.stagedUploadsCreate.stagedTargets;
  const form = new FormData();
  for (const { name: key, value } of target.parameters) form.append(key, value);
  form.append("file", new Blob([bytes], { type }), name);
  const response = await post(target.url, form);
  if (!response.ok) throw new Error(`${name} could not be uploaded`);
  const made = await callShopify(graphql, FILE, { files: [{ originalSource: target.resourceUrl, contentType: "IMAGE" }] });
  refuse(made.fileCreate.userErrors);
  return made.fileCreate.files[0].id;
}
