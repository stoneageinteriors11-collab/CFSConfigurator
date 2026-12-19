# Brands Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff can add a brand on a page laid out like the CFS Add Brand page, and get the next Brand ID automatically.

**Architecture:** A new `app/brands/` folder holds the pure rules (IDs, names, field list, validation), a Prisma `Brand` table for all fields, and a Shopify metaobject (`cfs_brand`) for the shopper-facing fields. One route, `app.brands.jsx`, shows the list and the form. Internal fields (discounts, payment terms, credit, supplier contact, VAT) are saved only in the database.

**Tech Stack:** React Router (JSX), Prisma/PostgreSQL, Shopify Admin GraphQL 2026-10, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-brands-and-new-products-design.md` (section A, Brands, and section B, SKU prefix rule).

This is plan 1 of 3 for the spec. Plan 2 is the Prepare step for product files. Plan 3 is the Type 2 and Gallery files and colour links.

## Global Constraints

- Brand ID is the highest existing Brand ID plus 1. The CFS brands export ends at **384**, so the first new brand is **385**.
- The page layout follows the five CFS screenshots: Brand details, Content, Warranty details, Images, Categories & display, SEO, Supplier terms & discounts, Pricing, Delivery, Supplier contact & address, Discount summary.
- **Update Products** and **Update Supplier Price** buttons are shown and do nothing.
- Brand SKU prefix is `CFS` + brand name in capitals with everything except letters and digits removed.
- Never commit or push. End with a one-line commit message for the user.
- Scopes `read_metaobjects,write_metaobjects,read_files,write_files` are already in `shopify.app.toml`; no scope change.
- Writes need `writesAllowed(session.shop)` from `app/import/import-run.server.js`.

## Review Focus

- Two staff save a brand at the same moment: the second must get the next ID, not a crash or a duplicate.
- A brand name that already exists (any capitals): refused, not a second brand.
- A name like `Furniture & Co.` or `  Test  `: the SKU prefix is `CFSFURNITURECO` and `CFSTEST`.
- Required fields empty (Brand Name, Original Name, Details, Home Page Text, Brand Logo, at least one Category, Display Variants In): refused with each missing field named.
- The brand saves in the database but Shopify refuses the metaobject: the brand is kept, marked "not in Shopify yet", and the page offers Sync again.
- An image that is not a picture or is over 5 MB is refused before anything is saved.

## File Structure

- `app/brands/cfs-brands.json` — the 175 existing brands, `[{ id, name }]`. Source for names and the ID counter's floor.
- `app/brands/rules.js` — pure: `nextBrandId`, `brandPrefix`, `sameName`.
- `app/brands/fields.js` — pure: the sections and fields, `validateBrand`, `splitBrand`.
- `app/brands/store.server.js` — database: `listBrands`, `createBrand`, `markSynced`.
- `app/brands/metaobject.server.js` — Shopify: `ensureDefinition`, `uploadImage`, `syncBrand`.
- `app/brands/brand-form.jsx` — the form UI.
- `app/routes/app.brands.jsx` — loader and action.
- `app/routes/app.jsx` — one nav link.
- `prisma/schema.prisma` and `prisma/migrations/20261218120000_add_brand/migration.sql`.
- `test/brands/rules.test.js`, `fields.test.js`, `store.test.js`, `metaobject.test.js`.

---

### Task 1: Rules and the existing brands

**Files:**
- Create: `app/brands/rules.js`, `app/brands/cfs-brands.json`, `test/brands/rules.test.js`
- Source for the JSON: `C:\Users\Admin\Documents\CFS2030\CFS-Brands-All-2026-12-17-070428.xls` (already saved as CSV at `C:\Users\Admin\AppData\Local\Temp\claude\s\261851243644\scratchpad\brands.csv`; columns `iBrandId`, `vTitle`)

**Interfaces:**
- Produces: `LAST_CFS_BRAND_ID = 384`; `nextBrandId(ids: number[]): number`; `brandPrefix(name: string): string`; `sameName(a: string, b: string): boolean`; the JSON list.

- [ ] **Step 1: Write the failing tests** in `test/brands/rules.test.js`:
  - `nextBrandId([1, 6, 384])` is `385`; `nextBrandId([])` is `385`; `nextBrandId([385, 387])` is `388`.
  - `brandPrefix("Furniture & Co.")` is `"CFSFURNITURECO"`; `brandPrefix("  Test ")` is `"CFSTEST"`; `brandPrefix("Ma Living")` is `"CFSMALIVING"`; `brandPrefix("&&")` throws "Brand name has no letters or digits".
  - `sameName("Rauch", " rauch ")` is true; `sameName("Rauch", "Rauch Home")` is false.
  - The JSON has 175 entries, the highest `id` is 384, and the entry with `id` 382 is named `ma-living`.
- [ ] **Step 2: Run** `node --test test/brands/rules.test.js`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `rules.js` as above. Build the JSON with a one-off Python script (run with `-I`) from the CSV, keeping only `id` (integer) and `name` (`vTitle`). Do not commit the script.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 2: Database table and store

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/20261218120000_add_brand/migration.sql`, `app/brands/store.server.js`, `test/brands/store.test.js`

**Interfaces:**
- Consumes: `nextBrandId`, `sameName`, `cfs-brands.json` (Task 1).
- Produces: model `Brand { id String @id @default(uuid()), shop String, brandId Int, name String, data Json, shopifyId String?, syncError String?, createdBy String?, createdAt DateTime @default(now()) @@unique([shop, brandId]) }`; `listBrands(db, shop): Promise<{ brandId, name, shopifyId, syncError, fromCfs }[]>` (CFS brands first, then new ones, ordered by `brandId`); `createBrand(db, shop, { name, data, createdBy }): Promise<{ brandId }>` or throws `Error("A brand called X already exists")`; `markSynced(db, shop, brandId, { shopifyId, error })`.

- [ ] **Step 1: Write the failing tests** using a fake `db` object with the three Prisma calls the store uses (`brand.findMany`, `brand.create`, and a way to simulate a unique-constraint error with `code: "P2002"`):
  - the first brand gets `385`; a second gets `386`.
  - a name equal to an existing brand's name (CFS or new, any capitals, trimmed) throws "already exists".
  - when `create` fails once with `P2002`, the store reads again and retries with the next ID, and returns it (retry up to 5 times, then throws).
- [ ] **Step 2: Run** `node --test test/brands/store.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the model, the migration SQL (`CREATE TABLE "Brand" …` plus the unique index and an index on `shop`), and `store.server.js`. Run `node node_modules/prisma/build/index.js generate`.
- [ ] **Step 4: Run** the tests. Expected: PASS.

### Task 3: Fields, validation and the split

**Files:**
- Create: `app/brands/fields.js`, `test/brands/fields.test.js`

**Interfaces:**
- Produces: `SECTIONS` (array of `{ id, title, column: "left" | "right", fields: [{ name, label, type, required?, options? }]}` in the CFS order); `DISPLAY_IN_OPTIONS`; `validateBrand(values): string[]` (messages, empty when valid); `splitBrand(values): { shopper, internal }`.
- `type` is one of `text`, `textarea`, `html`, `date`, `select`, `checkbox`, `number`, `image`, `categories`.
- Shopper fields: `name`, `originalName`, `details`, `longDescription`, `homeText`, `warranty`, the five images, `categories`, `homePagePopular`, `showInFooter`, `displayVariantsIn`, `status`, `displayOrder`, `deliveryInfo`, SEO fields. Everything else is internal.

- [ ] **Step 1: Write the failing tests:**
  - `validateBrand({})` names Brand Name, Original Name, Details, Home Page Text, Brand Logo, Categories and Display Variants In.
  - a valid minimal object returns `[]`.
  - `splitBrand` puts `paymentTerms`, `creditProforma`, `vatNo`, `regularDisc` and `email` only under `internal`, and `name`, `details`, `categories` only under `shopper`.
  - Every field `name` in `SECTIONS` is in exactly one of the two sets.
- [ ] **Step 2: Run** `node --test test/brands/fields.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `fields.js`. Take labels from the screenshots. `DISPLAY_IN_OPTIONS` are the values found in `products.csv` `displayIn`, starting with `normalDropDown`.
- [ ] **Step 4: Run** the tests. Expected: PASS.

### Task 4: Shopify metaobject and image upload

**Files:**
- Create: `app/brands/metaobject.server.js`, `test/brands/metaobject.test.js`

**Interfaces:**
- Consumes: `callShopify` from `app/import/shopify-writes.server.js`; `splitBrand` (Task 3).
- Produces: `ensureDefinition(graphql): Promise<void>` (creates metaobject definition type `cfs_brand` if missing: text fields for the shopper values, `brand_id` as `number_integer`, three-plus image fields as `file_reference`); `uploadImage(graphql, { name, type, bytes }): Promise<string>` (file ID; staged upload, then `fileCreate`; refuses non-images and over 5 MB with a message); `syncBrand(graphql, { brandId, shopper, images }): Promise<{ shopifyId }>` (`metaobjectUpsert` with handle `brand-<brandId>`, so running it twice updates).

- [ ] **Step 1: Write the failing tests** with a fake `graphql` that records calls:
  - `ensureDefinition` creates the definition once and does nothing when the lookup returns one.
  - `syncBrand` called twice sends the same handle `brand-385` both times.
  - `uploadImage` with `type: "application/pdf"` rejects with "Choose a picture"; with 6 MB rejects with "larger than 5 MB".
  - `syncBrand` returns the Shopify `userErrors` as a thrown `Error` carrying the messages.
- [ ] **Step 2: Run** `node --test test/brands/metaobject.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the three functions. Use the `metaobjectDefinitionCreate`, `metaobjectUpsert`, `stagedUploadsCreate` and `fileCreate` mutations; look up exact input shapes with the Shopify schema tool before writing them.
- [ ] **Step 4: Run** the tests. Expected: PASS.

### Task 5: The page

**Files:**
- Create: `app/brands/brand-form.jsx`, `app/routes/app.brands.jsx`
- Modify: `app/routes/app.jsx` (add `<s-link href="/app/brands">Brands</s-link>` after Import and export)

**Interfaces:**
- Consumes: Tasks 1 to 4.
- Produces: route `/app/brands`. Loader returns `{ canWrite, brands, nextId }`. Action reads multipart form data: validates (`validateBrand`), refuses when `!writesAllowed`, uploads images, `createBrand`, `ensureDefinition`, `syncBrand`, then `markSynced`. `intent=sync&brandId=…` retries Shopify for a saved brand.

- [ ] **Step 1: Implement** the loader and action. On a Shopify failure after the database save, return `{ saved: brandId, syncError }` rather than an error, and store the message with `markSynced`.
- [ ] **Step 2: Implement** `brand-form.jsx`: two columns, section order and field labels as in `SECTIONS`; required fields starred; the Brand ID shown read-only at the top as "Next Brand ID: 385"; **Update Products** and **Update Supplier Price** buttons that do nothing; **Add Brand** at the bottom with a loading state; a list of brands above or below with a "not in Shopify yet" mark and a Sync again button.
- [ ] **Step 3: Verify.** Run `node --test` (all pass), then `node node_modules/@react-router/dev/bin.js build` (builds). Then open `/app/brands` on the dev store and check: the next ID is 385, an empty save names every missing field, a full save adds brand 385, saving the same name again is refused, and the `cfs_brand` entry appears in Shopify admin under Content, Metaobjects.
- [ ] **Step 4: Finish.** Give the user the commit message `feat: brands page with next brand ID`. Remind them that migrations run on deploy (`npm run setup`), and that `IMPORT_WRITE_SHOPS` must list the store.

## Decisions to check

- **Long Description** is a plain HTML text box in this version, not the CFS rich editor. A rich editor can be added later without changing the stored data.
- **Existing brands** are read-only here (from `cfs-brands.json`). Editing a brand is not part of this plan.
- Only names and IDs of the existing 175 brands are loaded, not their logos, text or terms.
