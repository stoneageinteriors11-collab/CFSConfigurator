# Prepare New Products Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff choose their Product, Variant and Gallery files (as they upload them to CFS today), press Prepare, and get the files back with every Product ID and SKU filled in, then import the products into Shopify. Pictures are uploaded in the app instead of to an FTP server.

**Architecture:** A new `app/newproducts/` folder: pure numbering and linking rules, readers for the team's CSV files, a Prepare function that returns filled files plus an import workbook, and a Pictures module that finds picture files in Shopify Files by name. A new **New products** tab on the Import page ties them together. Import re-uses the existing workbook import (`startImport`), so nothing about how products are written changes.

**Tech Stack:** React Router (JSX), Shopify Admin GraphQL 2026-10, `exceljs` (already a dependency), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-brands-and-new-products-design.md` (sections B and C, and "Decisions made after approval").

This is plan 2 of 3. Plan 3 is the Type 2 file and colour links.

## Global Constraints

- **Product ID:** the highest in the shop plus 1, across all brands. Last CFS Product ID is **1,286,134**, so the first new one is **1,286,135**. The counter is kept in the shop (`next_product_id` on the shop metafields), as `app/import/product-ids.server.js` does today.
- **Product SKU:** staff may type it (`CFSMALIVING-001`); a typed SKU is kept and checked for duplicates. When blank: `CFS<BRAND>-NNNN` from `brandPrefix(name)` in `app/brands/rules.js`, 4 digits, counted from the brand's highest existing number.
- **Variant SKU:** product SKU + `-0001`, `-0002` in size order (`CFSTEST-0001-0001`).
- **Brand** comes from `iBrand Id`, looked up in the brands of `allBrands` (`app/brands/all-brands.server.js`). Its name is the vendor.
- **Linking:** rows under a **title row** belong to that title's product (the team's own sheet layout: a row with text in `Option`, no ID and no price, then its size rows). Which product a block belongs to is decided in this order: (1) an ID or product SKU typed in the size rows' `iProduct Id`; (2) the title row's text equals a product's SKU, Product Code or Title; (3) otherwise by **order**: the Nth block is the Nth product of the Product file, and Prepare's preview shows each pairing ("Athina Button-Tufted… goes to Athina Beige Fabric Bed… (by order)") so staff check it. By order is used only when the block count equals the product count. Gallery rows follow the same rules with `ProductId` and blank separator rows as the blocks. Size names are unique within a product.
- **Pictures** are found in Shopify Files by exact file name. Names are unique across products. Missing pictures are listed in the preview.
- Staff files keep the team's own column names (`iBrand Id`, `Product Name`, `SKU`, `Cost Price`, `Price`, `Thumb Image`; `iProduct Id`, `Option`, `Price`, `CostPrice`, `DisplayOrder`, `vSKU`; `ProductId`, `Image`).
- Never commit or push. End with a one-line commit message for the user.
- Writes need `writesAllowed(session.shop)`.

## Review Focus

- The same Prepared files are uploaded twice: the second run makes no new IDs, SKUs or products.
- Two products in one file with the same typed SKU, or a typed SKU already used in the shop: refused, naming both.
- A variant block that cannot be paired with a product (typed ID or SKU matches none, or the counts differ with nothing to go by): refused with the block's title row number.
- A brand ID that is not in Shopify: refused ("Brand 999 is not known; add it on the Brands page").
- Two sizes with the same name in one product: refused (they would collide on import).
- Thousands of pictures: the lookup works in chunks, and one failed chunk is reported without losing the others.
- A picture file name that already exists in Shopify Files with a different picture: warned, not silently reused.
- A CSV with a byte-order mark, quoted commas, or Windows line endings reads the same as a clean one.

## File Structure

- `app/newproducts/numbers.js` — pure: `LAST_CFS_PRODUCT_ID`, `skuNumber`, `productSku`, `variantSku`, `highestSkuNumber`.
- `app/newproducts/read-files.js` — pure: `readProductRows`, `readVariantRows`, `readGalleryRows` (CSV text to row objects, title rows dropped).
- `app/newproducts/prepare.js` — pure: `prepare(input): { products, variants, gallery, workbook, problems, counts }`.
- `app/newproducts/prepare.server.js` — Shopify side: `loadContext(graphql, shop)` (brands, taken SKUs, highest SKU numbers) and `reserve` (Product IDs).
- `app/newproducts/pictures.server.js` — `findPictures(graphql, names)`, `stagePictures(graphql, files)`, `commitPictures(graphql, targets)`.
- `app/newproducts/pictures-box.jsx` — the drag-and-drop Pictures box with progress.
- `app/newproducts/new-products-panel.jsx` — the tab.
- `app/routes/app.import.new-products.jsx` — resource route: prepare, pictures lookup, stage, commit.
- Modify: `app/import/product-ids.server.js` (start from `LAST_CFS_PRODUCT_ID + 1`), `app/routes/app.import.jsx` (add the tab), `app/import/helpers-panel.jsx` (remove the "New product IDs" box), `docs/TEAM-GUIDE.md`.
- Tests: `test/newproducts/numbers.test.js`, `read-files.test.js`, `prepare.test.js`, `pictures.test.js`.

---

### Task 1: Numbering rules

**Files:**
- Create: `app/newproducts/numbers.js`, `test/newproducts/numbers.test.js`
- Modify: `app/import/product-ids.server.js` (`FIRST_NEW_ID = LAST_CFS_PRODUCT_ID + 1`), `test/import/colour-file.test.js` (expected first ID `1286135`)

**Interfaces:**
- Consumes: `brandPrefix` from `app/brands/rules.js`.
- Produces: `LAST_CFS_PRODUCT_ID = 1286134`; `productSku(prefix: string, n: number): string`; `variantSku(sku: string, n: number): string`; `highestSkuNumber(prefix: string, skus: string[]): number` (0 when none).

- [ ] **Step 1: Write the failing tests:** `productSku("CFSTEST", 1)` is `"CFSTEST-0001"`; `productSku("CFSRAUCH", 11639)` is `"CFSRAUCH-11639"`; `variantSku("CFSTEST-0001", 2)` is `"CFSTEST-0001-0002"`; `highestSkuNumber("CFSRAUCH", ["CFSRAUCH-9199", "CFSRAUCH-11638", "CFSRF-520", "CFSRAUCH-11638-0002"])` is `11638` (other brands and variant SKUs ignored); `highestSkuNumber("CFSNEW", [])` is `0`; a prefix that is the start of another (`CFSBED` against `CFSBEDS-0009`) does not match.
- [ ] **Step 2: Run** `node --test test/newproducts/numbers.test.js`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `numbers.js`; change `FIRST_NEW_ID` and the test that expected 2000001. Match SKUs with an anchored regex built from the prefix (escape it).
- [ ] **Step 4: Run** `node --test test/newproducts/numbers.test.js test/import/colour-file.test.js`. Expected: PASS.

### Task 2: Read the team's files

**Files:**
- Create: `app/newproducts/read-files.js`, `test/newproducts/read-files.test.js`
- Fixtures: copy a 3-product extract of `BedFrames Product.csv`, `BedFrames Varient.csv`, `BedFrames Gallery.csv` into `test/fixtures/newproducts/` (keep the real column headers).

**Interfaces:**
- Consumes: `readCsvRows(text)` from `app/import/stock-file.js`.
- Produces: `readProductRows(text): { rows: { row, brandId, title, sku, price, cost, thumb, ... }[], errors: string[] }`; `readVariantRows(text): { blocks: { title, titleRow, rows: { row, product, name, price, cost, order, sku }[] }[], errors }` where each block is a title row and the size rows under it, and `product` is the raw `iProduct Id` cell (may be empty); `readGalleryRows(text): { blocks: { rows: { row, product, image }[] }[], errors }` (a blank row ends a block). Row numbers are file lines (header is 1).

- [ ] **Step 1: Write the failing tests** against the fixtures: 3 products read with `brandId` as a number (382); the Variant fixture reads as 3 blocks of 5, 4 and 5 rows with their title texts; a size row whose `iProduct Id` holds `CFSMALIVING-001` keeps it as `product`; the Gallery fixture reads as 3 blocks of 4 pictures; a missing required column (`Product Name`) gives an error naming the file's column; a BOM and CRLF file reads the same as a clean one.
- [ ] **Step 2: Run** `node --test test/newproducts/read-files.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the three readers. Keep every other column of the Product file in `extra` so the import can use it later without re-reading.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 3: Prepare

**Files:**
- Create: `app/newproducts/prepare.js`, `test/newproducts/prepare.test.js`

**Interfaces:**
- Consumes: Tasks 1 and 2; `brandPrefix`, `sameName` from `app/brands/rules.js`.
- Produces: `prepare({ products, variants, gallery, brands, takenSkus, highestByPrefix, firstProductId, pictures }): { products, variants, gallery, workbook: { products, variants }, problems: string[], counts: { products, variants, pictures } }`.
  - `brands`: `[{ brandId, name }]`; `takenSkus`: `string[]` already in the shop; `highestByPrefix`: `{ [prefix]: number }`; `pictures`: `Map<fileName, url>` of the pictures found in Shopify Files.
  - `products` out: input rows plus `productId` and `sku`; `variants` out: plus `productId`, `sku`, `variantSku`; `workbook.products` and `workbook.variants` use the import's `PRODUCT_COLUMNS` and `VARIANT_COLUMNS` (`Product ID`, `Title`, `Brand`, `Photo links`, `CFS SKU` ... and `Product ID`, `Size ID`, `Name`, `Price`, `Cost price`, `SKU` ...), with picture URLs from `pictures`.

- [ ] **Step 1: Write the failing tests** (fixture-like inline data):
  - 2 products of brand 382 with no SKU and `highestByPrefix: { CFSMALIVING: 17 }` get `1286135`, `1286136` and `CFSMALIVING-0018`, `-0019`; their 3 and 2 variants get `CFSMALIVING-0018-0001` ... `-0002`.
  - A typed SKU (`CFSMALIVING-001`) is kept, and its variants follow it (`CFSMALIVING-001-0001`).
  - Blocks with no IDs are paired with products by order (3 blocks, 3 products), and the result lists each pairing as "by order". A title row equal to a product's SKU pairs with that product whatever the order. Blocks that carry IDs ignore order.
  - With 3 blocks and 2 products, and no IDs or matching titles, it refuses to guess and says so.
  - Re-running `prepare` on its own output (products now carry `productId` and `sku`) assigns no new IDs: the same IDs and SKUs come back.
  - Problems, each a message with the row: unknown brand ID; duplicate typed SKU in the file; typed SKU in `takenSkus`; a variant `product` that matches no product ID or SKU; two sizes named the same in one product; a product with no variants; a price that is not a number; a picture name missing from `pictures` (reported, not fatal to the others).
  - Gallery rows are tied to products by ID or SKU, kept in file order, and the first picture of a product is the main one.
- [ ] **Step 2: Run** `node --test test/newproducts/prepare.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** `prepare`. Assign IDs in file order; resolve a variant's `product` first as a Product ID, then as a SKU; when a product already has a `productId` in the input, keep it and do not take a new one.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 4: Shopify context, reserving IDs, and pictures

**Files:**
- Create: `app/newproducts/prepare.server.js`, `app/newproducts/pictures.server.js`, `test/newproducts/pictures.test.js`

**Interfaces:**
- Consumes: `reserveProductIds` (`app/import/product-ids.server.js`), `allBrands` (`app/brands/all-brands.server.js`), `callShopify`.
- Produces:
  - `loadContext(graphql, shop, brandIds: number[]): Promise<{ brands, takenSkus, highestByPrefix }>`: scans each used brand's vendor products for `custom.cfssku` metafield values (250 per page).
  - `findPictures(graphql, names: string[]): Promise<Map<string, string>>`: looks up Files by `filename`, in chunks of 50, returns name to CDN URL for ready files; a name present but not ready is left out.
  - `stagePictures(graphql, files: { name, type, size }[]): Promise<{ name, url, parameters, resourceUrl }[]>` and `commitPictures(graphql, resourceUrls: { name, resourceUrl }[]): Promise<{ made: number, failed: string[] }>` (batches of 25; keeps going after a failed batch).

- [ ] **Step 1: Write the failing tests** with a fake `graphql` (same style as `test/brands/metaobject.test.js`): `findPictures` over 120 names makes 3 lookups and returns only the found ones; `commitPictures` over 60 files with the second batch failing returns `made: 35`-style counts and names the failed files; `stagePictures` refuses a non-image type and a file over 20 MB.
- [ ] **Step 2: Run** `node --test test/newproducts/pictures.test.js`. Expected: FAIL.
- [ ] **Step 3: Implement** the three picture functions and `loadContext`. Look up `files(query:)`, `stagedUploadsCreate` and `fileCreate` input shapes with the Shopify schema tool first.
- [ ] **Step 4: Run** the tests. Expected: PASS.

### Task 5: The tab

**Files:**
- Create: `app/routes/app.import.new-products.jsx`, `app/newproducts/pictures-box.jsx`, `app/newproducts/new-products-panel.jsx`
- Modify: `app/routes/app.import.jsx` (a `New products` tab after Products), `app/import/helpers-panel.jsx` (remove the "New product IDs" section and `ReserveIds`; keep "Link colours"), `app/routes/app.import.helpers.jsx` (remove the `action` and `reserveProductIds` use)

**Interfaces:**
- Consumes: Tasks 1 to 4; `startImport` from `app/import/start-import.server.js` and `writeWorkbook` from `app/import/spreadsheet.server.js`.
- Produces: resource route `/app/import/new-products` (no default export) with `intent` values `prepare` (files in, `{ problems, counts, files }` out, where `files` are the filled CSVs as text), `pictures-check` (names in, missing names out), `pictures-stage`, `pictures-commit`, and `import` (filled files in, run started).
- The panel: three file inputs (Product, Variant, Gallery), the Pictures box, **Prepare** (shows counts and problems, offers the filled files for download), **Import** (enabled only when there are no problems).

- [ ] **Step 1: Implement** the route and the two components. The Pictures box sends files in chunks of 25 with 3 uploads in flight, shows `done / total`, and skips names already in Shopify Files (it asks `pictures-check` first).
- [ ] **Step 2: Verify.** Run `node --test` (all pass), then `node node_modules/@react-router/dev/bin.js build` (builds).
- [ ] **Step 3: Check by hand** on the dev store with `BedFrames Product.csv`, `BedFrames Varient.csv` and `BedFrames Gallery.csv`: before the pictures are uploaded, Prepare lists them as missing; after dragging them into the Pictures box they are found; Prepare then gives 17 products with IDs from `1286135` and SKUs kept as typed (`CFSMALIVING-001`...); Import creates 17 products with their variants and pictures; running Prepare on the filled files again changes no numbers.
- [ ] **Step 4: Update** `docs/TEAM-GUIDE.md` (the new tab, the Pictures box, what Prepare does) and rebuild `docs/team-guide.pdf` with `pdf.py`. Give the user the commit message `feat: prepare new products with pictures`.

## Decisions to check

- **Pairing by order** is the default when the sheets carry no IDs, because the BedFrames title rows ("Athina Button-Tufted Upholstered Bed Frame") do not equal the product titles ("Athina Beige Fabric Bed..."). It is only as safe as the two files being in the same order. The preview shows every pairing so staff can catch a mix-up before Import; typing the SKU into the title row removes the doubt.
- Existing SKU numbers per brand are found by scanning that brand's products in Shopify, so a brand's earlier products must already be imported.
- The Type 2 file is not read in this plan; it comes in plan 3.
