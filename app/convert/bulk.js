// Uploads a long list of products a batch at a time: convert, then import each file, with the
// same checks as when staff do it by hand. Runs in the browser. Running it again is safe, because what is
// already in the shop and unchanged is skipped.

export const BULK_BATCH = 20;
const TRIES = 4;
const PAUSE_MS = 5000;
const POLL_MS = 2000;

const TAB_OF = { 1: "collections", 2: "products", 3: "options" };
const NOTHING = "Nothing to import";
const BUSY = "Another import is running";

const messages = (errors) => [...new Set(errors.map((e) => e.message ?? e))].join("; ");

/** Thrown for a file the shop will not take; ids are the products to leave out, if it says which. */
class Refused extends Error {
  constructor(errors) {
    super(messages(errors));
    this.byProduct = new Map();
    for (const error of errors)
      if (error.product) this.byProduct.set(error.product, [...(this.byProduct.get(error.product) ?? []), error.message]);
  }
}

/** Imports one file and waits for it. Returns the run's results, empty when nothing changed. */
async function importFile(api, file, tab, publish, wait, onRun) {
  let started;
  for (let attempt = 1; ; ) {
    started = await api.start(file, tab, publish);
    if (started.runId) break;
    if (started.errors.some((e) => e.startsWith(NOTHING))) return [];
    // Another import finishing, or Shopify's search trailing behind what was just created.
    if (!started.errors.some((e) => e.startsWith(BUSY))) {
      if (attempt >= TRIES) throw new Refused(started.problems ?? started.errors);
      attempt += 1;
    }
    await wait(PAUSE_MS);
  }
  for (;;) {
    await wait(POLL_MS);
    // A poll that fails is only missed; the import carries on in the app.
    const run = await api.run(started.runId).catch(() => null);
    if (run) onRun(run.results.length, run.total);
    if (run && run.status !== "running") return run.results;
  }
}

/** One batch. publish: { active, channels } or null. Returns { uploaded, problems, collections }. */
async function uploadBatch(api, ids, { publish, done, wait, onStep }) {
  const problems = [];
  const left = new Set(ids);
  const collections = [];
  let warnings = [];
  for (;;) {
    if (!left.size) return { uploaded: 0, problems, collections, warnings };
    onStep("Converting and checking pictures");
    const converted = await api.convert([...left], done);
    // A batch sent again gives its warnings again, so only the last ones count.
    warnings = converted.warnings ?? [];
    for (const problem of converted.problems) {
      problems.push({ id: problem.id, name: problem.name, reason: problem.reason });
      left.delete(problem.id);
    }
    try {
      const failed = new Map();
      const step = async (label, file, tab, choice) => {
        onStep(label);
        return importFile(api, file, tab, choice, wait, (count, total) => onStep(`${label}: ${count} of ${total} done`));
      };
      const note = (results) => {
        for (const r of results)
          if (r.status !== "imported" || r.ready === false) failed.set(r.cfsProductId, { id: r.cfsProductId, name: r.title, reason: r.message });
      };
      // With no options to add, products are made visible as they are made, saving a second pass.
      const direct = publish && !converted.files.some((f) => TAB_OF[f.name[0]] === "options");
      for (const file of converted.files) {
        const tab = TAB_OF[file.name[0]];
        const channels = tab === "collections" && publish?.channels.length ? { active: false, channels: publish.channels } : null;
        note(await step(`Uploading ${tab}`, file, tab, tab === "products" && direct ? publish : channels));
        if (tab === "collections") collections.push(...(converted.collections ?? []));
      }
      // Made visible last, once options are on, and never for a product that had a problem.
      // Shopify's search must have caught up, or a new product would be taken as missing.
      if (publish && !direct) await wait(PAUSE_MS);
      if (publish && !direct)
        for (const file of converted.files.filter((f) => TAB_OF[f.name[0]] === "products"))
          note(await step("Publishing products", file, "products", { ...publish, hold: [...failed.keys()] }));
      problems.push(...failed.values());
      return { uploaded: [...left].filter((id) => !failed.has(id)).length, problems, collections, warnings };
    } catch (error) {
      const bad = [...(error.byProduct ?? [])].filter(([id]) => left.has(id));
      if (!bad.length) {
        for (const id of left) problems.push({ id, name: "", reason: error.message });
        return { uploaded: 0, problems, collections, warnings };
      }
      // The shop refuses these; the rest of the batch goes again without them.
      for (const [id, reasons] of bad) {
        problems.push({ id, name: "", reason: [...new Set(reasons)].join("; ") });
        left.delete(id);
      }
      await wait(PAUSE_MS);
    }
  }
}

/**
 * api: { convert(ids, skipCollections), start(file, tab, publish), run(id) }.
 * onProgress gets { done, total, uploaded, problems } after each batch, and onStep a sentence
 * saying what is happening now. stopped() ends the run before the next batch.
 */
export async function bulkUpload(api, ids, { publish = null, onProgress, onStep = () => {}, stopped = () => false, wait, batchSize = BULK_BATCH }) {
  const progress = { done: 0, total: ids.length, uploaded: 0, problems: [], warnings: [] };
  // Collections made in this run, so a later batch cannot make one a second time.
  const made = new Set();
  for (let at = 0; at < ids.length && !stopped(); at += batchSize) {
    const batch = ids.slice(at, at + batchSize);
    const range = `Products ${at + 1} to ${at + batch.length}`;
    let result;
    try {
      const report = (step) => onStep(`${range}. ${step}`);
      result = await uploadBatch(api, batch, { publish, done: [...made], wait, onStep: report });
    } catch (error) {
      result = { uploaded: 0, collections: [], problems: batch.map((id) => ({ id, name: "", reason: error.message })) };
    }
    result.collections.forEach((name) => made.add(name));
    progress.done += batch.length;
    progress.uploaded += result.uploaded;
    progress.problems = [...progress.problems, ...result.problems];
    progress.warnings = [...new Set([...progress.warnings, ...(result.warnings ?? [])])];
    onProgress?.({ ...progress });
  }
  return progress;
}
