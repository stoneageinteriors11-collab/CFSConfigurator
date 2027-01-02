// Reads products and collections with their text and prices, for exports and updates, and
// applies an update.
import { callShopify } from "./shopify-writes.server.js";

export const PER_PART = 100;

const DETAIL = `#graphql
  query CfsProductDetail($id: ID!, $after: String) {
    product(id: $id) {
      id
      title
      descriptionHtml
      vendor
      productType
      tags
      seo { title description }
      code: metafield(namespace: "custom", key: "cfssku") { value }
      metafields(first: 100, namespace: "custom") { nodes { key value } }
      options { id name optionValues { id name } }
      media(first: 20) { nodes { ... on MediaImage { image { url } } } }
      variants(first: 60, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          id
          sku
          title
          price
          compareAtPrice
          inventoryPolicy
          variantCode: metafield(namespace: "custom", key: "variant_code") { value }
          barcodes(first: 1) { nodes { value } }
          inventoryItem { unitCost { amount } measurement { weight { value unit } } }
          selectedOptions { name value }
          media(first: 1) { nodes { preview { image { url } } } }
        }
      }
    }
  }`;

const UPDATE_PRODUCT = `#graphql
  mutation CfsUpdateProduct($product: ProductUpdateInput!) {
    productUpdate(product: $product) { userErrors { message } }
  }`;

const UPDATE_VARIANTS = `#graphql
  mutation CfsUpdateVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
    productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { message } }
  }`;

const ADD_OPTIONS = `#graphql
  mutation CfsAddOptions($productId: ID!, $options: [OptionCreateInput!]!) {
    productOptionsCreate(productId: $productId, options: $options, variantStrategy: LEAVE_AS_IS) { userErrors { message } }
  }`;

const ADD_VARIANTS = `#graphql
  mutation CfsAddVariants($productId: ID!, $variants: [ProductVariantsBulkInput!]!, $media: [CreateMediaInput!]) {
    productVariantsBulkCreate(productId: $productId, variants: $variants, media: $media) { userErrors { message } }
  }`;

const UPDATE_OPTION = `#graphql
  mutation CfsUpdateOption($productId: ID!, $option: OptionUpdateInput!, $values: [OptionValueUpdateInput!]) {
    productOptionUpdate(productId: $productId, option: $option, optionValuesToUpdate: $values) {
      userErrors { message }
    }
  }`;

const UPDATE_COLLECTION = `#graphql
  mutation CfsUpdateCollection($collection: CollectionUpdateInput!) {
    collectionUpdate(collection: $collection) { userErrors { message } }
  }`;

const PRODUCT_IDS = `#graphql
  query CfsProductIds($query: String, $after: String) {
    products(first: 250, query: $query, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes { id }
    }
  }`;

const COLLECTION_PRODUCT_IDS = `#graphql
  query CfsCollectionProductIds($id: ID!, $after: String) {
    collection(id: $id) { products(first: 250, after: $after) { pageInfo { hasNextPage endCursor } nodes { id } } }
  }`;

const COLLECTIONS = `#graphql
  query CfsExportCollections($query: String, $after: String) {
    collections(first: 50, query: $query, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        title
        descriptionHtml
        image { url }
        seo { title description }
        sources {
          ... on CollectionConditionsSource {
            inclusion { conditions { __typename ... on CollectionSourceInclusionConditionProductTag { relation values } } }
          }
        }
      }
    }
  }`;

const VENDORS = `#graphql
  query CfsVendors { productVendors(first: 1000) { nodes } }`;

const COUNT_PRODUCTS = `#graphql
  query CfsCountProducts($query: String) { productsCount(query: $query, limit: null) { count } }`;

const COUNT_COLLECTIONS = `#graphql
  query CfsCountCollections { collectionsCount(limit: null) { count } }`;

export async function listVendors(graphql) {
  return (await callShopify(graphql, VENDORS, {})).productVendors.nodes;
}

export async function countProducts(graphql, brand) {
  const query = brand ? `vendor:${quoted(brand)}` : "";
  return (await callShopify(graphql, COUNT_PRODUCTS, { query })).productsCount.count;
}

export async function countCollections(graphql) {
  return (await callShopify(graphql, COUNT_COLLECTIONS, {})).collectionsCount.count;
}

/** The product with all its variants, or null. */
export async function loadProductDetail(graphql, id) {
  let after = null;
  let product = null;
  const variants = [];
  do {
    const data = await callShopify(graphql, DETAIL, { id, after });
    if (!data.product) return null;
    product = data.product;
    variants.push(...product.variants.nodes);
    after = product.variants.pageInfo.hasNextPage ? product.variants.pageInfo.endCursor : null;
  } while (after);
  return { ...product, variants };
}

async function allPages(graphql, query, variables, pick) {
  const nodes = [];
  let after = null;
  do {
    const page = pick(await callShopify(graphql, query, { ...variables, after }));
    nodes.push(...(page?.nodes ?? []));
    after = page?.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after);
  return nodes;
}

const quoted = (value) => `"${value.replace(/["\\]/g, "\\$&")}"`;

/** IDs of the products matching the filters, or null when the named collection does not exist. */
export async function findProductIds(graphql, { brand, type, collection }) {
  if (collection) {
    const found = (await listCollections(graphql, `title:${quoted(collection)}`)).find(
      (c) => c.title.toLowerCase() === collection.toLowerCase(),
    );
    if (!found) return null;
    const nodes = await allPages(graphql, COLLECTION_PRODUCT_IDS, { id: found.id }, (d) => d.collection?.products);
    return nodes.map((n) => n.id);
  }
  const query = [brand && `vendor:${quoted(brand)}`, type && `product_type:${quoted(type)}`].filter(Boolean).join(" AND ");
  return (await allPages(graphql, PRODUCT_IDS, { query }, (d) => d.products)).map((n) => n.id);
}

export const listCollections = (graphql, query = null) =>
  allPages(graphql, COLLECTIONS, { query }, (d) => d.collections);

async function write(graphql, mutation, variables, name, what, { sleep }) {
  const data = await callShopify(graphql, mutation, variables, { sleep });
  const errors = data[name].userErrors;
  if (errors.length) throw new Error(`${what}: ${errors.map((e) => e.message).join("; ")}`);
}

/** Applies a productDiff. */
export async function updateProduct(graphql, productId, diff, { sleep } = {}) {
  if (Object.keys(diff.fields).length)
    await write(graphql, UPDATE_PRODUCT, { product: { id: productId, ...diff.fields } }, "productUpdate", "Details", { sleep });
  if (diff.variants.length)
    await write(graphql, UPDATE_VARIANTS, { productId, variants: diff.variants }, "productVariantsBulkUpdate", "Sizes", { sleep });
  // The option first, so the new variants can name a value for it.
  if (diff.newOptions?.length)
    await write(graphql, ADD_OPTIONS, { productId, options: diff.newOptions }, "productOptionsCreate", "New option", { sleep });
  if (diff.added?.length)
    await write(graphql, ADD_VARIANTS, { productId, variants: diff.added, media: diff.media }, "productVariantsBulkCreate", "New variants", { sleep });
  if (diff.option) {
    const { values, ...option } = diff.option;
    await write(graphql, UPDATE_OPTION, { productId, option, values }, "productOptionUpdate", "Names", { sleep });
  }
}

export const updateCollection = (graphql, id, fields, { sleep } = {}) =>
  write(graphql, UPDATE_COLLECTION, { collection: { id, ...fields } }, "collectionUpdate", "Collection", { sleep });
