import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import { buildProduct } from "../../app/import/build-product.js";
import { exportRows } from "../../app/import/export-rows.js";
import { cleanupRun } from "../../app/import/cleanup-run.server.js";
import { beginRun, hasOptionsToRestore, runPlans, runView, startRestore, stopRun, withRestorable, writesAllowed } from "../../app/import/import-run.server.js";
import { loadConfigurableProduct } from "../../app/pricing/load-product.server.js";
import { fakeStore } from "./fake-store.js";

const load = (name) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), "utf8"));
const SHOP = "urban-deco-dev.myshopify.com";
const NG = "146477";
const LOFT = "69733";
const noSleep = async () => {};

let savedEnv;
beforeEach(() => {
  savedEnv = process.env.IMPORT_WRITE_SHOPS;
  process.env.IMPORT_WRITE_SHOPS = SHOP;
});
afterEach(() => {
  if (savedEnv === undefined) delete process.env.IMPORT_WRITE_SHOPS;
  else process.env.IMPORT_WRITE_SHOPS = savedEnv;
});

// In-memory ImportRun and ImportBackup tables. A second running run for a shop is refused the
// way the database's unique index refuses it. clock() gives the time stamped on changes.
function fakeDatabase({ clock = () => new Date() } = {}) {
  const runs = [];
  const backups = [];
  const events = [];
  let n = 0;
  const db = {
    runs,
    backups,
    events,
    importRun: {
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (const run of runs) {
          const matches = where.id
            ? run.id === where.id
            : run.shop === where.shop && run.updatedAt < where.updatedAt.lt;
          if (matches && run.status === where.status) {
            Object.assign(run, data, { updatedAt: clock() });
            count += 1;
          }
        }
        return { count };
      },
      create: async ({ data }) => {
        if (runs.some((r) => r.shop === data.shop && r.status === "running")) {
          throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        }
        const run = { id: `${String(++n).padStart(8, "0")}-aaaa-4000-8000-000000000000`, createdAt: clock(), updatedAt: clock(), ...data };
        runs.push(run);
        return run;
      },
      findFirst: async ({ where }) =>
        runs.find((r) => r.id === where.id && r.shop === where.shop) ?? null,
      update: async ({ where, data }) => {
        const run = runs.find((r) => r.id === where.id);
        Object.assign(run, structuredClone(data), { updatedAt: clock() });
        return run;
      },
    },
    importBackup: {
      create: async ({ data }) => {
        if (db.failBackups) throw new Error("database is down");
        events.push("backup");
        const backup = { id: `backup-${backups.length + 1}`, restoredAt: null, createdAt: clock(), ...structuredClone(data) };
        backups.push(backup);
        return backup;
      },
      findUnique: async ({ where }) => backups.find((b) => b.id === where.id) ?? null,
      update: async ({ where, data }) => Object.assign(backups.find((b) => b.id === where.id), data),
      delete: async ({ where }) => {
        backups.splice(backups.findIndex((b) => b.id === where.id), 1);
      },
    },
  };
  return db;
}

// A store with Natural Gold and Loft, and a plan for each with one price changed.
async function setup(failures = {}) {
  const naturalGold = { ...load("natural-gold"), title: "Natural Gold" };
  const loft = load("loft");
  const store = fakeStore([naturalGold, loft], failures);
  const writes = [];
  const graphql = async (query, args) => {
    if (query.includes("CfsCreateEntry") && !writes.length) writes.push("write");
    return store.graphql(query, args);
  };
  const plans = [];
  for (const [id, fixture, label] of [[NG, naturalGold, "with 2 Drawer"], [LOFT, loft, null]]) {
    const current = await loadConfigurableProduct(graphql, fixture.productId);
    const rows = exportRows(id, fixture);
    const choice = label ? rows.choices.find((c) => c.label === label) : rows.choices[0];
    choice.price = "123.45";
    const { product, errors } = buildProduct({ cfsProductId: id, ...rows }, current);
    assert.deepEqual(errors, []);
    plans.push({ cfsProductId: id, productId: fixture.productId, title: current.title, current, product });
  }
  return { store, graphql, plans, naturalGold, loft, writes };
}

const begin = (db, plans, extra = {}) =>
  beginRun({
    db,
    shop: SHOP,
    kind: "import",
    createdBy: "staff-1",
    createdByName: "Sam Staff",
    fileName: "options.xlsx",
    planned: plans.map((p) => ({ cfsProductId: p.cfsProductId, title: p.title })),
    ...extra,
  });
const run = (db, s, started, plans = s.plans) =>
  runPlans({ db, graphql: s.graphql, run: started.run, plans, sleep: noSleep });

test("only shops listed in IMPORT_WRITE_SHOPS may be written", async () => {
  assert.equal(writesAllowed(SHOP), true);
  assert.equal(writesAllowed("urban-deco-uk.myshopify.com"), false);
  process.env.IMPORT_WRITE_SHOPS = ` other.myshopify.com , ${SHOP} `;
  assert.equal(writesAllowed(SHOP), true);
  delete process.env.IMPORT_WRITE_SHOPS;
  assert.equal(writesAllowed(SHOP), false);
});

test("refuses a shop not switched on", async () => {
  const db = fakeDatabase();
  process.env.IMPORT_WRITE_SHOPS = "other.myshopify.com";
  assert.deepEqual(await begin(db, []), { error: "Importing is not switched on for this store" });
  assert.equal(db.runs.length, 0);
});

test("refuses a second run while one is running", async () => {
  const db = fakeDatabase();
  assert.ok((await begin(db, [])).run);
  assert.deepEqual(await begin(db, []), { error: "Another import is running for this store; wait for it to finish" });
  assert.equal(db.runs.length, 1);
});

test("marks a stale run stopped and allows a new one", async () => {
  let now = new Date("2026-11-12T10:00:00Z");
  const db = fakeDatabase({ clock: () => now });
  const first = await begin(db, [], { now });
  assert.ok(first.run);

  now = new Date("2026-11-12T10:09:00Z");
  assert.ok((await begin(db, [], { now })).error, "still running at 9 minutes");

  now = new Date("2026-11-12T10:11:00Z");
  const second = await begin(db, [], { now });
  assert.ok(second.run);
  assert.equal(db.runs[0].status, "stopped");
  assert.equal(db.runs[1].status, "running");
});

test("saves a backup before writing each product", async () => {
  const db = fakeDatabase();
  const s = await setup();
  await run(db, s, await begin(db, s.plans));
  assert.equal(db.backups.length, 2);
  const [ngBackup] = db.backups;
  assert.equal(ngBackup.productId, s.naturalGold.productId);
  assert.equal(ngBackup.cfsProductId, NG);
  assert.equal(ngBackup.shop, SHOP);
  // the backup holds the options as they were, with their old prices
  const old = ngBackup.data.options.find((o) => o.label === "with 2 Drawer");
  assert.notEqual(old.mappings.assignments[0].raw_price, "123.45");
  assert.equal(ngBackup.data.options.length, load("natural-gold").options.length);
  assert.deepEqual(ngBackup.data.workflow, load("natural-gold").workflow);
  // and it was saved before the first write
  assert.deepEqual(s.writes, ["write"]);
  assert.equal(db.events[0], "backup");
});

test("records each product's result and finishes done", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const started = await begin(db, s.plans);
  await run(db, s, started);
  const saved = db.runs[0];
  assert.equal(saved.status, "done");
  assert.equal(saved.total, 2);
  assert.deepEqual(saved.results.planned, [
    { cfsProductId: NG, title: s.plans[0].title },
    { cfsProductId: LOFT, title: s.plans[1].title },
  ]);
  assert.deepEqual(
    saved.results.done.map((d) => [d.cfsProductId, d.status, d.ready, d.message, d.backupId]),
    [
      [NG, "imported", true, "Imported, ready to sell", "backup-1"],
      [LOFT, "imported", true, "Imported, ready to sell", "backup-2"],
    ],
  );
});

test("carries on after one product fails, and keeps no backup of an unchanged product", async () => {
  const db = fakeDatabase();
  const s = await setup({ refuseCreateAt: 1 });
  await run(db, s, await begin(db, s.plans));
  const { done } = db.runs[0].results;
  assert.equal(db.runs[0].status, "done");
  assert.equal(done[0].status, "failed");
  assert.match(done[0].message, /^Not changed: Shopify refused/);
  assert.equal(done[0].backupId, null);
  assert.equal(done[1].status, "imported");
  assert.deepEqual(db.backups.map((b) => b.cfsProductId), [LOFT]);
});

test("does not write a product whose backup cannot be saved", async () => {
  const db = fakeDatabase();
  db.failBackups = true;
  const s = await setup();
  await run(db, s, await begin(db, s.plans));
  assert.deepEqual(db.runs[0].results.done.map((d) => [d.status, d.message]), [
    ["failed", "Not changed: the backup could not be saved"],
    ["failed", "Not changed: the backup could not be saved"],
  ]);
  assert.equal(s.store.calls.creates, 0);
});

test("says when a product was written but is not ready", async () => {
  const db = fakeDatabase();
  const s = await setup();
  s.plans[0].product.options[0].mappings = null;
  await run(db, s, await begin(db, s.plans, { now: new Date() }));
  const [first] = db.runs[0].results.done;
  assert.equal(first.status, "imported");
  assert.equal(first.ready, false);
  assert.match(first.message, /^Imported, but not ready to sell: /);
});

test("restores a backup and marks it restored", async () => {
  const db = fakeDatabase();
  const s = await setup();
  await run(db, s, await begin(db, s.plans));
  const priceNow = async () =>
    (await loadConfigurableProduct(s.graphql, s.naturalGold.productId)).options.find((o) => o.label === "with 2 Drawer")
      .mappings.assignments[0].raw_price;
  assert.equal(await priceNow(), "123.45");

  const restore = await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "backup-1", createdBy: "staff-1" });
  assert.equal(restore.error, undefined);
  assert.equal(restore.run.kind, "restore");
  await runPlans({ db, graphql: s.graphql, run: restore.run, plans: [restore.plan], sleep: noSleep });

  assert.notEqual(await priceNow(), "123.45");
  const saved = db.runs[1];
  assert.equal(saved.status, "done");
  assert.deepEqual(saved.results.done.map((d) => [d.status, d.message]), [["restored", "Restored, ready to sell"]]);
  assert.ok(db.backups[0].restoredAt);
  // a fresh backup was taken first, so the restore can itself be undone
  assert.equal(db.backups.filter((b) => b.runId === saved.id).length, 1);
  // and the restored product has the same choices as the original
  const after = await loadConfigurableProduct(s.graphql, s.naturalGold.productId);
  assert.equal(after.options.length, load("natural-gold").options.length);
});

test("refuses to restore the same backup twice, or another shop's", async () => {
  const db = fakeDatabase();
  const s = await setup();
  await run(db, s, await begin(db, s.plans));
  const restore = await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "backup-1", createdBy: "staff-1" });
  await runPlans({ db, graphql: s.graphql, run: restore.run, plans: [restore.plan], sleep: noSleep });

  assert.deepEqual(await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "backup-1" }), {
    error: "This backup has already been restored",
  });
  process.env.IMPORT_WRITE_SHOPS = `${SHOP},other.myshopify.com`;
  assert.deepEqual(await startRestore({ db, graphql: s.graphql, shop: "other.myshopify.com", backupId: "backup-2" }), {
    error: "That backup was not found",
  });
  assert.deepEqual(await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "nope" }), {
    error: "That backup was not found",
  });
});

test("refuses a restore of a product that had no options", async () => {
  const db = fakeDatabase();
  const s = await setup();
  db.backups.push({ id: "b-empty", runId: "r", shop: SHOP, productId: s.naturalGold.productId, cfsProductId: NG, title: "x", restoredAt: null, data: { options: null, workflow: null, modelCards: null } });
  assert.deepEqual(await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "b-empty" }), {
    error: "This product had no options before that import, so there is nothing to restore",
  });
  assert.equal(db.runs.length, 0);
});

test("refuses a restore whose shared option changed elsewhere", async () => {
  const db = fakeDatabase();
  const s = await setup();
  // The backup holds an option with a code; another product now has that code under another name.
  const coded = structuredClone(s.plans[0].current.options.slice(0, 2));
  coded[0].optionCode = "DRAWER-2";
  db.backups.push({ id: "b-coded", runId: "r", shop: SHOP, productId: s.naturalGold.productId, cfsProductId: NG, title: "x", restoredAt: null, data: { options: coded, workflow: s.naturalGold.workflow, modelCards: s.naturalGold.modelCards } });
  const other = { id: "gid://shopify/Product/999", title: "Other Bed" };
  const graphql = fakeStore([s.naturalGold], {}); // only for reads
  const withEntries = async (query, args) => {
    if (query.includes("CfsSharedOptions")) {
      const code = /option_code:(.+)$/.exec(args.variables.query)?.[1];
      const nodes = code === "DRAWER-2"
        ? [{ id: "e1", label: { value: "Two drawers" }, imageUrl: null, mappings: { value: "{}" }, optionCode: { value: "DRAWER-2" }, referencedBy: { nodes: [{ referencer: other }] } }]
        : [];
      return { json: async () => ({ data: { metaobjects: { pageInfo: { hasNextPage: false }, nodes } } }) };
    }
    return graphql.graphql(query, args);
  };
  const result = await startRestore({ db, graphql: withEntries, shop: SHOP, backupId: "b-coded" });
  assert.match(result.error, /Option code DRAWER-2 is "Two drawers" on Other Bed \(999\)/);
  assert.equal(db.runs.length, 0);
});

test("shows unfinished products of a stopped run", async () => {
  const planned = [{ cfsProductId: NG, title: "Natural Gold" }, { cfsProductId: LOFT, title: "Loft Bed" }];
  const stopped = {
    id: "r1",
    status: "stopped",
    total: 2,
    results: { planned, done: [{ cfsProductId: NG, status: "imported", message: "Imported, ready to sell" }] },
  };
  assert.deepEqual(runView(stopped).results, [
    { cfsProductId: NG, status: "imported", message: "Imported, ready to sell" },
    { cfsProductId: LOFT, title: "Loft Bed", status: "stopped", message: "Stopped part-way; check this product" },
  ]);
  const finished = { ...stopped, status: "done" };
  assert.equal(runView(finished).results.length, 1);
  assert.equal(runView({ ...stopped, results: {} }).results.length, 0);
});

test("shows a run that has not moved for 10 minutes as stopped", async () => {
  const planned = [{ cfsProductId: NG, title: "Natural Gold" }];
  const running = { id: "r1", status: "running", total: 1, updatedAt: new Date("2026-11-12T10:00:00Z"), results: { planned, done: [] } };
  const soon = runView(running, new Date("2026-11-12T10:05:00Z"));
  assert.equal(soon.status, "running");
  assert.deepEqual(soon.results, []);
  const late = runView(running, new Date("2026-11-12T10:11:00Z"));
  assert.equal(late.status, "stopped");
  assert.deepEqual(late.results.map((r) => r.status), ["stopped"]);
});

test("only a backup that holds options can be restored", () => {
  assert.equal(hasOptionsToRestore({ options: [], workflow: {}, modelCards: {} }), true);
  assert.equal(hasOptionsToRestore({ ordinary: true }), false);
  assert.equal(hasOptionsToRestore(null), false);
});

test("stopRun frees the shop when a run failed, and leaves a finished run alone", async () => {
  const db = fakeDatabase();
  const { run } = await beginRun({ db, shop: SHOP, kind: "import", planned: [{ cfsProductId: NG, title: "A" }] });
  await stopRun(db, run.id);
  assert.equal(db.runs[0].status, "stopped");
  const next = await beginRun({ db, shop: SHOP, kind: "import", planned: [{ cfsProductId: NG, title: "A" }] });
  assert.ok(next.run, "a new run can start");

  db.runs[1].status = "done";
  await stopRun(db, db.runs[1].id);
  assert.equal(db.runs[1].status, "done");
});

test("an import writes the costs, the backup keeps the old ones, and restore puts them back", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const nowCosts = async () => (await loadConfigurableProduct(s.graphql, s.naturalGold.productId)).optionCosts;
  const drawerId = s.plans[0].product.options.find((o) => o.label === "with 2 Drawer").cfsId;

  // the first import saves a cost
  s.plans[0].product.optionCosts = { [drawerId]: { cost: { default: "40.00" } } };
  await run(db, s, await begin(db, s.plans));
  assert.deepEqual(await nowCosts(), { [drawerId]: { cost: { default: "40.00" } } });
  assert.deepEqual(db.backups[0].data.optionCosts, {});

  // restoring that first backup takes the cost away again, because the product had none
  const restore = await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "backup-1", createdBy: "staff-1" });
  await runPlans({ db, graphql: s.graphql, run: restore.run, plans: [restore.plan], sleep: noSleep });
  assert.deepEqual(await nowCosts(), {});
});

test("restoring a backup from before costs existed keeps the costs the choices now have", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const drawerId = s.plans[0].product.options.find((o) => o.label === "with 2 Drawer").cfsId;
  await run(db, s, await begin(db, s.plans));
  delete db.backups[0].data.optionCosts; // a backup taken before this feature
  // a cost is added to the live product afterwards
  s.naturalGold.optionCosts = { [drawerId]: { cost: { default: "40.00" } }, "gone-choice": { cost: { default: "9" } } };

  const restore = await startRestore({ db, graphql: s.graphql, shop: SHOP, backupId: "backup-1", createdBy: "staff-1" });
  assert.deepEqual(restore.plan.product.optionCosts, { [drawerId]: { cost: { default: "40.00" } } });
});

test("a running import keeps telling the database it is alive, and how often can be set", async () => {
  const updatesWith = async (heartbeatMs) => {
    const db = fakeDatabase();
    const s = await setup();
    let updates = 0;
    const update = db.importRun.update;
    db.importRun.update = async (args) => {
      updates += 1;
      return update(args);
    };
    const started = await begin(db, s.plans);
    await runPlans({ db, graphql: s.graphql, run: started.run, plans: s.plans, sleep: noSleep, heartbeatMs });
    return updates;
  };
  assert.ok((await updatesWith(0)) > (await updatesWith(60 * 60 * 1000)));
});

test("a run that was taken over as stopped is not marked done by the import still writing", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const started = await begin(db, s.plans);
  let taken = false;
  const graphql = async (query, args) => {
    if (!taken && query.includes("CfsCreateEntry")) {
      taken = true;
      db.runs[0].status = "stopped"; // another import took the run over meanwhile
    }
    return s.graphql(query, args);
  };
  await runPlans({ db, graphql, run: started.run, plans: s.plans, sleep: noSleep });
  assert.equal(db.runs[0].status, "stopped");
});

test("a product edited in Shopify after the check is not written, and the others still are", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const started = await begin(db, s.plans);
  s.naturalGold.options[0].label = "Edited in Shopify"; // after the plans were made
  await run(db, s, started);

  const [first, second] = db.runs[0].results.done;
  assert.equal(first.status, "failed");
  assert.match(first.message, /^Not changed: this product was changed in Shopify after it was checked; preview the sheet again$/);
  assert.equal(first.backupId, null);
  assert.equal(second.status, "imported");
  // only the untouched product was backed up and written
  assert.equal(db.backups.length, 1);
  assert.equal(db.backups[0].cfsProductId, LOFT);
  assert.equal(s.store.calls.creates, s.plans[1].product.options.length);
  assert.equal(s.naturalGold.options[0].label, "Edited in Shopify");
});

test("the backup is taken from the product as it is when written", async () => {
  const db = fakeDatabase();
  const s = await setup();
  await run(db, s, await begin(db, s.plans));
  const backed = db.backups.find((b) => b.cfsProductId === NG).data;
  assert.equal(backed.options.length, load("natural-gold").options.length);
  assert.ok(backed.options.every((o) => o.entryId));
});

test("a product Shopify cannot be read for is not written and not backed up", async () => {
  const db = fakeDatabase();
  const s = await setup();
  const started = await begin(db, s.plans);
  const graphql = async (query, args) => {
    if (query.includes("CfsConfigurableProduct")) throw new Error("Shopify is down");
    return s.graphql(query, args);
  };
  await runPlans({ db, graphql, run: started.run, plans: s.plans, sleep: noSleep });
  assert.deepEqual(
    db.runs[0].results.done.map((d) => [d.status, d.message]),
    [
      ["failed", "Not changed: Shopify could not be read for this product just now"],
      ["failed", "Not changed: Shopify could not be read for this product just now"],
    ],
  );
  assert.equal(db.backups.length, 0);
  assert.equal(s.store.calls.creates, 0);
});

test("Restore is offered for a written product and for one that may have been, not for a certain failure", () => {
  const old = new Date(Date.now() - 60 * 60 * 1000);
  const backups = [
    { id: "b1", cfsProductId: "1", restoredAt: null, data: { options: [] } },
    { id: "b2", cfsProductId: "2", restoredAt: null, data: { options: [] } },
    { id: "b3", cfsProductId: "3", restoredAt: null, data: { options: null } },
    { id: "b5", cfsProductId: "5", restoredAt: new Date(), data: { options: [] } },
  ];
  const stoppedRun = {
    status: "running",
    updatedAt: old,
    backups,
    results: {
      planned: ["1", "2", "3", "4", "5", "6"].map((id) => ({ cfsProductId: id })),
      done: [
        { cfsProductId: "2", status: "failed", message: "Check this product: Shopify did not confirm the change", backupId: "b2" },
        { cfsProductId: "4", status: "failed", message: "Not changed: Shopify refused", backupId: null },
        { cfsProductId: "5", status: "imported", message: "Imported", backupId: "b5" },
        { cfsProductId: "6", status: "imported", message: "Imported", backupId: "b1" },
      ],
    },
  };
  const results = withRestorable(stoppedRun);
  const by = (id) => results.find((r) => r.cfsProductId === id);
  assert.equal(by("1").status, "stopped"); // unfinished: found by product
  assert.equal(by("1").backupId, "b1");
  assert.equal(by("1").restorable, true);
  assert.equal(by("2").restorable, true); // may have changed
  assert.equal(by("3").restorable, false); // its backup had no options
  assert.equal(by("4").restorable, false); // certainly unchanged
  assert.equal(by("5").restorable, false); // already restored
  assert.equal(by("6").restorable, true); // written
});

// A run that stopped, and entries it left in the store.
async function stoppedWithLeftovers(failures = {}) {
  const db = fakeDatabase();
  const s = await setup(failures);
  const started = await begin(db, []);
  db.runs[0].status = "stopped";
  const suffix = started.run.id.slice(0, 8);
  const leftover = (id, handle) => s.store.entries.set(id, { entryId: id, handle });
  leftover("gid://shopify/Metaobject/orphan-1", `cfs-1-a-${suffix}`);
  leftover("gid://shopify/Metaobject/orphan-2", `cfs-1-b-${suffix}`);
  leftover("gid://shopify/Metaobject/other-run", "cfs-1-a-zzzzzzzz");
  const used = s.naturalGold.options[0].entryId; // a product still lists this one
  s.store.entries.get(used).handle = `cfs-1-c-${suffix}`;
  return { db, s, runId: started.run.id, used };
}
const clean = ({ db, s, runId }, extra = {}) =>
  cleanupRun({ db, graphql: s.graphql, shop: SHOP, runId, sleep: noSleep, ...extra });

test("cleaning up a stopped run removes its unused entries, and keeps used ones and other runs'", async () => {
  const ctx = await stoppedWithLeftovers();
  assert.deepEqual(await clean(ctx), { deleted: 2, kept: 1, failed: 0 });
  const left = [...ctx.s.store.entries.keys()];
  assert.ok(!left.includes("gid://shopify/Metaobject/orphan-1"));
  assert.ok(!left.includes("gid://shopify/Metaobject/orphan-2"));
  assert.ok(left.includes("gid://shopify/Metaobject/other-run"));
  assert.ok(left.includes(ctx.used));
});

test("a clean-up that cannot delete one entry says so", async () => {
  const ctx = await stoppedWithLeftovers({ deleteFails: new Set(["gid://shopify/Metaobject/orphan-1"]) });
  assert.deepEqual(await clean(ctx), { deleted: 1, kept: 1, failed: 1 });
});

test("only a stopped run of this shop, where importing is switched on, can be cleaned up", async () => {
  const ctx = await stoppedWithLeftovers();
  assert.deepEqual(await clean(ctx, { shop: "other.myshopify.com" }), { error: "Importing is not switched on for this store" });
  process.env.IMPORT_WRITE_SHOPS = `${SHOP},other.myshopify.com`;
  assert.deepEqual(await clean(ctx, { shop: "other.myshopify.com" }), { error: "That import was not found" });
  assert.deepEqual(await clean(ctx, { runId: "nope" }), { error: "That import was not found" });
  ctx.db.runs[0].status = "running";
  assert.deepEqual(await clean(ctx), { error: "Only an import that stopped part-way can be cleaned up" });
  assert.equal(ctx.s.store.calls.deletes.length, 0);
});

test("a product with no options yet gets its first options", async () => {
  const fixture = { ...load("natural-gold"), title: "Natural Gold" };
  const rows = exportRows(NG, fixture);
  const fresh = { ...fixture, ordinary: true };
  const store = fakeStore([fresh]);
  const current = await loadConfigurableProduct(store.graphql, fresh.productId);
  const { product, errors } = buildProduct({ cfsProductId: NG, ...rows }, current);
  assert.deepEqual(errors, []);

  const db = fakeDatabase();
  const plans = [{ cfsProductId: NG, productId: fresh.productId, title: current.title, current, product }];
  await run(db, { graphql: store.graphql, plans }, await begin(db, plans));

  assert.equal(db.runs[0].results.done[0].status, "imported");
  assert.equal(fresh.options.length, product.options.length);
});
