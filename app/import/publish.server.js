// Making imported products active and publishing them, and collections, to sales channels.
// Publishing needs the read_publications and write_publications scopes.
import { callShopify } from "./shopify-writes.server.js";

const CHANNELS = `#graphql
  query CfsSalesChannels {
    publications(first: 50, catalogType: APP) {
      nodes { id catalog { title ... on AppCatalog { apps(first: 1) { nodes { title } } } } }
    }
  }`;

const ACTIVATE = `#graphql
  mutation CfsActivateProduct($product: ProductUpdateInput!) {
    productUpdate(product: $product) { userErrors { message } }
  }`;

const PUBLISH = `#graphql
  mutation CfsPublish($id: ID!, $input: [PublicationInput!]!) {
    publishablePublish(id: $id, input: $input) { userErrors { message } }
  }`;

/** [{ id, name }] of the shop's sales channels, or null when the app may not read them. */
export async function listChannels(graphql) {
  try {
    const data = await callShopify(graphql, CHANNELS, {});
    return data.publications.nodes.map((p) => ({
      id: p.id,
      name: p.catalog?.apps?.nodes[0]?.title ?? p.catalog?.title ?? "Sales channel",
    }));
  } catch {
    return null;
  }
}

/** The choice sent with an import, or null when nothing is to be changed. */
export function publishChoice(form) {
  const active = form.get("active") === "1";
  const channels = form.getAll("channel").filter((id) => String(id).startsWith("gid://shopify/Publication/"));
  const hold = form.getAll("hold");
  return active || channels.length ? { active, channels, ...(hold.length ? { hold } : {}) } : null;
}

async function write(graphql, mutation, variables, name, { sleep }) {
  const data = await callShopify(graphql, mutation, variables, { sleep });
  const errors = data[name].userErrors;
  if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
}

/**
 * Applies the choice to a product or collection. Only a product has a status.
 * Returns what was done, for the run's result message.
 */
export async function publish(graphql, id, choice, { sleep } = {}) {
  const done = [];
  if (choice.active && id.includes("/Product/")) {
    await write(graphql, ACTIVATE, { product: { id, status: "ACTIVE" } }, "productUpdate", { sleep });
    done.push("made active");
  }
  if (choice.channels.length) {
    const input = choice.channels.map((publicationId) => ({ publicationId }));
    await write(graphql, PUBLISH, { id, input }, "publishablePublish", { sleep });
    const n = choice.channels.length;
    done.push(`published to ${n} sales channel${n === 1 ? "" : "s"}`);
  }
  return done.join(", ");
}
