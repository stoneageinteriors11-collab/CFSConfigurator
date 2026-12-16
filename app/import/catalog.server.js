// The Shopify side of new products and collections: finds existing collections and creates.
import { collectionInput, productInput } from "./catalog.js";
import { collectionDiff } from "./update.js";
import { callShopify } from "./shopify-writes.server.js";

const FIND_COLLECTION = `#graphql
  query CfsFindCollection($query: String!) {
    collections(first: 20, query: $query) {
      nodes {
        id
        title
        descriptionHtml
        seo { title description }
        sources {
          ... on CollectionConditionsSource {
            inclusion { conditions { __typename ... on CollectionSourceInclusionConditionProductTag { relation values } } }
          }
        }
      }
    }
  }`;

const CREATE_COLLECTION = `#graphql
  mutation CfsCreateCollection($collection: CollectionCreateInput!) {
    collectionCreate(collection: $collection) { collection { id } userErrors { message } }
  }`;

const CREATE_PRODUCT = `#graphql
  mutation CfsCreateProduct($input: ProductSetInput!) {
    productSet(input: $input, synchronous: true) { product { id } userErrors { message } }
  }`;

async function findCollection(graphql, name) {
  const query = `title:"${name.replace(/["\\]/g, "\\$&")}"`;
  const data = await callShopify(graphql, FIND_COLLECTION, { query });
  return data.collections.nodes.find((c) => c.title.toLowerCase() === name.toLowerCase()) ?? null;
}

/**
 * How each named collection takes a product: an automatic one by a tag, a manual one by adding it.
 * Returns { collections: Map name(lower case) -> { name, exists, tag?, id?, definition? }, errors }.
 */
export async function planCollections(graphql, sheetCollections, names) {
  const errors = [];
  const out = new Map();
  const defined = new Map(sheetCollections.map((c) => [c.name.toLowerCase(), c]));
  const wanted = new Map([...sheetCollections.map((c) => c.name), ...names].map((n) => [n.toLowerCase(), n]));
  for (const [key, name] of wanted) {
    const found = await findCollection(graphql, name);
    const definition = defined.get(key);
    if (!found) {
      if (definition) out.set(key, { name: definition.name, exists: false, tag: definition.tag, definition });
      else errors.push(`Collection "${name}" is not in the shop or on the Collections sheet`);
      continue;
    }
    // A collection on the sheet that is already in the shop may have new text.
    const diff = definition ? collectionDiff(definition, found) : null;
    const update = diff?.changes.length ? { id: found.id, fields: diff.fields, changes: diff.changes } : null;
    const conditions = (found.sources ?? []).flatMap((source) => source.inclusion?.conditions ?? []);
    const tag = conditions.find((c) => c.relation === "TAGGED_WITH")?.values[0];
    if (tag) out.set(key, { name: found.title, exists: true, tag });
    // No conditions: its products are picked by hand, so a new product is put straight in.
    else if (!conditions.length) out.set(key, { name: found.title, exists: true, id: found.id });
    else if (definition) out.set(key, { name: found.title, exists: true });
    else errors.push(`Collection "${name}" is automatic and not by tag, so a product cannot be put in it`);
    if (out.has(key)) out.get(key).shopId = found.id;
    if (update && out.has(key)) out.get(key).update = update;
  }
  return { collections: out, errors };
}

const refused = (userErrors) => userErrors.map((e) => e.message).join("; ");

export async function createCollection(graphql, definition, { sleep } = {}) {
  const data = await callShopify(graphql, CREATE_COLLECTION, { collection: collectionInput(definition) }, { sleep });
  const { userErrors } = data.collectionCreate;
  if (userErrors.length) throw new Error(refused(userErrors));
  return data.collectionCreate.collection?.id ?? null;
}

/** Creates the draft, in its collections. Returns the new product's ID. */
export async function createProduct(graphql, { product, tags, addTo }, { sleep } = {}) {
  const input = productInput(product, tags, addTo.map((c) => c.id));
  const data = await callShopify(graphql, CREATE_PRODUCT, { input }, { sleep });
  const { userErrors } = data.productSet;
  if (userErrors.length) throw new Error(refused(userErrors));
  return data.productSet.product.id;
}
