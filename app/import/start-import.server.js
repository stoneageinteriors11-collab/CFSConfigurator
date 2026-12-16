// Starts an option import from an uploaded sheet: checks the file again in full, then hands
// the writing to the background so the page can show progress.
import { beginRun, runPlans, writesAllowed } from "./import-run.server.js";
import { prepareImport } from "./preview.server.js";

/**
 * Marks what is to be published: every collection of a Collections file, otherwise every product of
 * the file, including those with nothing else to change.
 */
function addPublishing(plans, preview, choice, only) {
  const collections = only === "collections";
  const planned = new Set(plans.map((p) => p.cfsProductId));
  const all = collections
    ? (preview.collections ?? []).map((c) => ({ cfsProductId: `Collection: ${c.name}`, resourceId: c.id, title: c.name }))
    : preview.products.map((p) => ({ cfsProductId: p.cfsProductId, productId: p.productId, title: p.title }));
  plans.push(
    ...all.filter((p) => !planned.has(p.cfsProductId) && (p.resourceId ?? p.productId)).map((p) => ({ ...p, publishOnly: true })),
  );
  const isCollection = (p) => String(p.cfsProductId).startsWith("Collection: ");
  const hold = new Set(choice.hold ?? []);
  for (const [i, plan] of plans.entries())
    if (isCollection(plan) === collections && !hold.has(plan.cfsProductId))
      plans[i] = { ...plan, publish: { active: choice.active, channels: choice.channels } };
}

/**
 * runInBackground(work, runId) must call work(graphql) later, with a Shopify client that lasts beyond
 * this request. Returns { runId } or { errors }.
 */
export async function startImport({ db, graphql, shop, bytes, fileName, createdBy, createdByName, runInBackground, only, publish = null, concurrency }) {
  // Refuse before the slow checks when this store may not be written to (beginRun checks again).
  if (!writesAllowed(shop)) return { errors: ["Importing is not switched on for this store"] };
  // The sheet is checked again now, not trusted from the preview: Shopify may have changed since.
  const { preview, plans } = await prepareImport(graphql, bytes, { only });
  if (!preview.importable) {
    return {
      errors: ["The file no longer previews as ready to import; preview it again"],
      problems: preview.errors,
    };
  }
  if (publish) addPublishing(plans, preview, publish, only);
  if (!plans.length) return { errors: ["Nothing to import: the sheet matches the store"] };

  const started = await beginRun({
    db,
    shop,
    kind: "import",
    createdBy,
    createdByName,
    fileName,
    planned: plans.map((p) => ({ cfsProductId: p.cfsProductId, title: p.title })),
  });
  if (started.error) return { errors: [started.error] };

  runInBackground(
    (backgroundGraphql) => runPlans({ db, graphql: backgroundGraphql, run: started.run, plans, concurrency }),
    started.run.id,
  );
  return { runId: started.run.id };
}
