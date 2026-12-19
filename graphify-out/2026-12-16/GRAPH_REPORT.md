# Graph Report - cfs-configurator  (2026-12-16)

## Corpus Check
- 198 files · ~141,679 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .toml 3, .css 1)

## Summary
- 1374 nodes · 3016 edges · 82 communities (80 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 99 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `62f99c57`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app.import.export.jsx
- Shopify App Template - React Router README
- package.json
- Server Rendering Runtime
- copy-cart.server.js
- Option importer: design
- Prisma session storage
- TypeScript Editor Config
- NPM Scripts
- PNPM Build Allowlist
- shared-options.server.js
- lib.js
- Cursor MCP Config
- Claude MCP Config
- buildProduct
- CFS configurator: products and options
- staff.quote.jsx
- import-run.test.js
- shopify.server.js
- Promotion questions for the CFS team
- spreadsheet.server.js
- preview.server.js
- @react-router/dev
- exportRows
- devDependencies
- bulk-section.jsx
- overrides
- choices-request.test.js
- start-checkout.server.js
- CFS configurator MVP: acceptance report
- start-checkout.server.js
- app.import.jsx
- Option importer stage 3: write and restore. Design
- basket.server.js
- Polaris web components 2.x (polaris-2.js)
- @shopify/shopify-app-template-remix
- qs forced to ^6.16.0
- shopify.app.toml
- polarisUrl option
- Shopify CLI
- app/shopify.server.ts shopify const
- quote.server.js
- CFS converter: turn the CFS export files into upload files
- checkout-request.server.js
- entry.server.jsx
- convert-panel.jsx
- import-run.server.js
- stock.server.js
- checkout-request.test.js
- ref_node_assert
- choices-request.test.js
- size-pictures.test.js
- quote.test.js
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- build.js
- preview.test.js
- files.server.js
- accessories-flow.test.js
- current-options.test.js
- basket-request.server.js
- EncryptedSessionStorage
- app.import_.history.jsx
- catalog.js
- product-check.server.js
- panels.jsx
- Size pictures: keep drawings out of the product gallery
- sampleWorkbook
- current-options.server.js
- stock-panel.jsx
- update.js
- app.import_.history.jsx
- Review Focus
- check-basket.test.js
- catalog.test.js
- build-product.test.js
- quote-fargo.test.js
- quote-accessories.test.js
- app.orders.$id.jsx
- cost-checks.js
- quote-request.server.js

## God Nodes (most connected - your core abstractions)
1. `callShopify()` - 37 edges
2. `prepareImport()` - 35 edges
3. `buildProduct()` - 30 edges
4. `loadConfigurableProduct()` - 30 edges
5. `exportRows()` - 27 edges
6. `writeWorkbook()` - 27 edges
7. `runPlans()` - 24 edges
8. `authenticate` - 24 edges
9. `readWorkbook()` - 22 edges
10. `quoteConfiguration()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Task 3: Check shared options against live products` --references--> `prepareImport()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/preview.server.js
- `Task 2: Check and type each row` --references--> `checkRows()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/check-rows.js
- `Task 1: Read entry IDs and option codes from Shopify` --references--> `fakeShop()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → test/import/fake-shop.js
- `Task 6: Import runs, backups and restore` --references--> `checkSharedOptions()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/shared-options.server.js
- `Task 4: Find the Shopify products` --references--> `sizeIdOf()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/build-product.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (82 total, 2 thin omitted)

### Community 0 - "app.import.export.jsx"
Cohesion: 0.32
Nodes (13): allPages(), countCollections(), countProducts(), findProductIds(), listCollections(), loadProductDetail(), PER_PART, quoted() (+5 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "package.json"
Cohesion: 0.11
Nodes (18): author, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-import@^2.32.0, @types/eslint@^9.6.1, @types/react-dom@^18.3.7, engines, node, name (+10 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.11
Nodes (17): dependencies, prisma@^6.16.3, @prisma/client@^6.16.3, react@^18.3.1, @react-router/fs-routes@7.18.2, @react-router/serve@7.18.2, @shopify/app-bridge-react@^4.2.4, @shopify/cli@4.9.3 (+9 more)

### Community 4 - "copy-cart.server.js"
Cohesion: 0.16
Nodes (14): MAX_BASKET_LINES, copyCartItems(), isOrdinary(), priceItem(), readCartItems(), upToDate(), validId(), BED (+6 more)

### Community 5 - "Option importer: design"
Cohesion: 0.09
Nodes (21): Build order, Builder's notes (calls made by Claude, not the user), Checks on upload (each one is an error with its row), Choice identity, Costs (added 17 November 2026), Done when, Example, Goals (+13 more)

### Community 6 - "Prisma session storage"
Cohesion: 0.25
Nodes (6): Session refreshToken and refreshTokenExpires fields, @shopify/shopify-app-session-storage-prisma, prisma/schema.prisma, Prisma session storage, SessionStorage adapter package, SQLite default database

### Community 7 - "TypeScript Editor Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, allowSyntheticDefaultImports, baseUrl, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+11 more)

### Community 8 - "NPM Scripts"
Cohesion: 0.11
Nodes (18): scripts, build, config:link, config:use, deploy, dev, docker-start, env (+10 more)

### Community 9 - "PNPM Build Allowlist"
Cohesion: 0.20
Nodes (9): allowBuilds, esbuild, @parcel/watcher, prisma, @prisma/client, @prisma/engines, unrs-resolver, packages (+1 more)

### Community 10 - "shared-options.server.js"
Cohesion: 0.25
Nodes (13): checkSharedOptions(), detailsOf(), LIVE_OPTIONS_QUERY, numberOf(), outside(), productList(), queriesFor(), quoted() (+5 more)

### Community 11 - "lib.js"
Cohesion: 0.17
Nodes (11): DRAFT_FIELDS, execute(), loadResults(), NATURAL_GOLD_VARIANT, read(), RESULTS, saveResult(), SPIKE_TAG (+3 more)

### Community 12 - "Cursor MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 13 - "Claude MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 14 - "buildProduct"
Cohesion: 0.06
Nodes (48): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+40 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.12
Nodes (16): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Sheet "Choices": one row for each choice (+8 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.12
Nodes (24): loader(), loader(), action(), graphqlForShop(), staffReply(), unknownShop(), staffGuard(), unauthorized() (+16 more)

### Community 18 - "import-run.test.js"
Cohesion: 0.18
Nodes (17): cleanupRun(), hasOptionsToRestore(), runView(), stopRun(), withRestorable(), listEntries(), loader(), loader() (+9 more)

### Community 19 - "shopify.server.js"
Cohesion: 0.12
Nodes (10): action(), reply(), action(), reply(), apiVersion, authenticate, registerWebhooks, sessionStorage (+2 more)

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "spreadsheet.server.js"
Cohesion: 0.10
Nodes (26): asValues(), CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, collectionsWorkbook(), emptySheets(), GROUP_COLUMNS (+18 more)

### Community 22 - "preview.server.js"
Cohesion: 0.22
Nodes (14): planCollections(), groupsPreview(), prepareImport(), previewImport(), refused(), TABS, comparable(), sameProduct() (+6 more)

### Community 23 - "@react-router/dev"
Cohesion: 0.29
Nodes (6): @react-router/dev@7.18.2, vite-tsconfig-paths@^5.1.4, vite@^6.3.6, @react-router/dev, vite, vite-tsconfig-paths

### Community 24 - "exportRows"
Cohesion: 0.12
Nodes (15): costsOf(), exportRows(), priceColumns(), sheetValues(), sizeList(), TYPE_NAMES, naturalGold, noCost (+7 more)

### Community 25 - "devDependencies"
Cohesion: 0.07
Nodes (27): devDependencies, eslint@^8.57.1, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^4.6.2, graphql-config@^5.1.1, prettier@^3.6.2, @shopify/api-codegen-preset@^1.2.0 (+19 more)

### Community 26 - "bulk-section.jsx"
Cohesion: 0.19
Nodes (13): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, answer(), apiFor(), BulkSection() (+5 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 28 - "choices-request.test.js"
Cohesion: 0.22
Nodes (13): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), staffChoices(), ask() (+5 more)

### Community 29 - "start-checkout.server.js"
Cohesion: 0.05
Nodes (46): removePaidLines(), lineAttributes(), copyStatus(), orderIdOf(), updateOrderStatus(), CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES (+38 more)

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "start-checkout.server.js"
Cohesion: 0.20
Nodes (12): attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), shopify(), success() (+4 more)

### Community 32 - "app.import.jsx"
Cohesion: 0.15
Nodes (21): CELL, Changes(), CHOICE_CELL, CollectionsPreview(), GroupTable(), ImportPage(), ImportPanel(), isReady() (+13 more)

### Community 33 - "Option importer stage 3: write and restore. Design"
Cohesion: 0.15
Nodes (12): Database (new tables, applied by the Render deploy as before), How a product is written (both options), Not in this stage, Option importer stage 3: write and restore. Design, Permission and setup steps for the user, Restore, Running an import, Tests and trial (+4 more)

### Community 34 - "basket.server.js"
Cohesion: 0.21
Nodes (19): addLine(), changeBasket(), configurationKey(), hashToken(), MAX_LINE_QUANTITY, pricedFields(), Refused, removeLine() (+11 more)

### Community 35 - "Polaris web components 2.x (polaris-2.js)"
Cohesion: 0.25
Nodes (7): Admin intents, App Bridge web components, Polaris web components 2.x (polaris-2.js), @shopify/shopify-app-template-react-router changelog, @shopify/polaris-types, @shopify/shopify-app-react-router, Polaris Web Components

### Community 36 - "@shopify/shopify-app-template-remix"
Cohesion: 0.25
Nodes (5): productVariantsBulkUpdate, Scopes Update Webhook, SHOP_REDACT webhook without admin context, @shopify/shopify-app-template-remix, Shopify Remix app template

### Community 37 - "qs forced to ^6.16.0"
Cohesion: 0.29
Nodes (5): Action-origin validation, CVE-2026-82417, CVE-2026-82562, @react-router/serve, React Router

### Community 38 - "shopify.app.toml"
Cohesion: 0.33
Nodes (5): Declarative metaobject definition, Declarative product metafield definition, Admin-created webhook HMAC validation failure, afterAuth shop-specific webhook registration, shopify.app.toml

### Community 39 - "polarisUrl option"
Cohesion: 0.40
Nodes (3): AppProvider, polarisUrl option, shopifyApp

### Community 40 - "Shopify CLI"
Cohesion: 0.40
Nodes (4): Admin object undefined on CLI-triggered webhooks, Cloudflare tunnel streaming limitation, Localhost-based development, Shopify CLI

### Community 42 - "quote.server.js"
Cohesion: 0.15
Nodes (18): accessoryLimit(), ASSIGNMENT_FIELDS, CHOICE_KINDS, displayOf(), GROUP_FIELDS, MAPPING_FIELDS, priceProduct(), quoteConfiguration() (+10 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.30
Nodes (13): publicBasket(), TOKEN, view(), getBasket(), cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem() (+5 more)

### Community 45 - "entry.server.jsx"
Cohesion: 0.20
Nodes (9): handleRequest(), streamTimeout, addDocumentResponseHeaders, isbot@^5.1.31, react-dom@^18.3.1, @react-router/node@7.18.2, isbot, react-dom (+1 more)

### Community 46 - "convert-panel.jsx"
Cohesion: 0.22
Nodes (15): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+7 more)

### Community 47 - "import-run.server.js"
Cohesion: 0.17
Nodes (20): createCollection(), createProduct(), findCollection(), refused(), listVendors(), updateCollection(), updateProduct(), write() (+12 more)

### Community 48 - "stock.server.js"
Cohesion: 0.15
Nodes (20): MAX_FILE_BYTES, cfsStockRows(), PRODUCT_DETAILS, readCsvRows(), VARIANT_DETAILS, applyStock(), checkStockRows(), detailChanges() (+12 more)

### Community 49 - "checkout-request.test.js"
Cohesion: 0.25
Nodes (4): fakeShopify(), product(), send(), TOKEN

### Community 50 - "ref_node_assert"
Cohesion: 0.15
Nodes (4): ask(), saved, shopifyProduct, FIXTURES

### Community 51 - "choices-request.test.js"
Cohesion: 0.32
Nodes (7): allChoices, extraFabrics, fabric, node(), page(), saved, shop()

### Community 52 - "size-pictures.test.js"
Cohesion: 0.32
Nodes (4): inspect(), naturalGold, run(), sheet()

### Community 53 - "quote.test.js"
Cohesion: 0.25
Nodes (3): naturalGold, priceChecks, quote()

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "build.js"
Cohesion: 0.06
Nodes (53): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+45 more)

### Community 57 - "preview.test.js"
Cohesion: 0.29
Nodes (4): graphql, loft, naturalGold, OTHER_BED

### Community 58 - "files.server.js"
Cohesion: 0.37
Nodes (10): baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey(), inShopify(), outsidePictures() (+2 more)

### Community 59 - "accessories-flow.test.js"
Cohesion: 0.22
Nodes (10): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), selectionRequest(), ask(), loft (+2 more)

### Community 60 - "current-options.test.js"
Cohesion: 0.20
Nodes (9): asEntry(), asShopify(), fakeShop(), searchEntries(), fakeStore(), check(), OTHER, THIRD (+1 more)

### Community 61 - "basket-request.server.js"
Cohesion: 0.24
Nodes (14): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), refuse() (+6 more)

### Community 62 - "EncryptedSessionStorage"
Cohesion: 0.20
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 63 - "app.import_.history.jsx"
Cohesion: 0.29
Nodes (11): backgroundRunnerFor(), beginRun(), startRestore(), writesAllowed(), publishChoice(), staffFrom(), addPublishing(), startImport() (+3 more)

### Community 64 - "catalog.js"
Cohesion: 0.20
Nodes (17): amount(), asShopifyProduct(), checkCatalog(), codeMetafield(), collectionInput(), escape(), given(), isHttps() (+9 more)

### Community 65 - "product-check.server.js"
Cohesion: 0.26
Nodes (8): cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), checkProducts(), reasonOf(), REASONS, sizeOnSale(), naturalGold

### Community 66 - "panels.jsx"
Cohesion: 0.35
Nodes (11): CHECK, CollectionExport(), Download(), ExportSection(), FIELD, Field(), LABEL, OptionExport() (+3 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "sampleWorkbook"
Cohesion: 0.20
Nodes (9): File Structure, Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, Task 2: Check and type each row, Task 4: Find the Shopify products, Task 5: The preview pipeline, Task 6: Admin page and sample download (+1 more)

### Community 69 - "current-options.server.js"
Cohesion: 0.17
Nodes (14): currentOptionsWorkbook(), londonDate(), parseProductIds(), writeWorkbook(), loader(), Global Constraints, Option importer stage 2: Download current options. Implementation plan, Review Focus (+6 more)

### Community 70 - "stock-panel.jsx"
Cohesion: 0.31
Nodes (9): downloadFile(), DownloadProblems(), useDownload(), FIELD, LABEL, List(), messageOf(), Picker() (+1 more)

### Community 71 - "update.js"
Cohesion: 0.35
Nodes (13): cell(), changed(), collectionDiff(), exportRows(), fixed(), KG, productDiff(), seoChanges() (+5 more)

### Community 72 - "app.import_.history.jsx"
Cohesion: 0.29
Nodes (10): badgeFor(), BADGES, headline(), ResultBadge(), ResultRows(), RunProgress(), titleOf(), ImportHistory() (+2 more)

### Community 73 - "Review Focus"
Cohesion: 0.20
Nodes (9): After all tasks, Global Constraints, Option importer stage 3: write and restore. Implementation plan, Review Focus, Task 1: Read entry IDs and option codes from Shopify, Task 3: Check shared options against live products, Task 4: Shopify write calls, Task 6: Import runs, backups and restore (+1 more)

### Community 74 - "check-basket.test.js"
Cohesion: 0.27
Nodes (7): check(), everything(), fixture, shop(), shopifyBed(), shopifyMattress(), STOCK

### Community 75 - "catalog.test.js"
Cohesion: 0.33
Nodes (7): book(), choices, groups, newFile(), product(), read(), size()

### Community 76 - "build-product.test.js"
Cohesion: 0.18
Nodes (6): build(), cfsIdOf(), FIXTURES, naturalGold, rebuild(), SIZES

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "quote-accessories.test.js"
Cohesion: 0.38
Nodes (5): LIVE_CFS_ACCESSORIES, LIVE_CFS_PLAIN, load(), quote(), variantFor()

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.07
Nodes (37): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+29 more)

### Community 80 - "cost-checks.js"
Cohesion: 0.53
Nodes (5): cents(), costWarnings(), PARTS, pounds(), sizesOf()

### Community 81 - "quote-request.server.js"
Cohesion: 0.40
Nodes (8): handleQuoteRequest(), isPlainObject(), matches(), quoteSelection(), readQuantityParams(), refuse(), loader(), reply()

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 494 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `exceljs` connect `spreadsheet.server.js` to `package.json`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `prepareImport()` (e.g. with `Task 2: Mark products the sheet does not change` and `Task 3: Check shared options against live products`) actually correct?**
  _`prepareImport()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `@shopify/shopify-app-react-router` connect `app.orders.$id.jsx` to `app.import.jsx`, `package.json`, `Server Rendering Runtime`, `shopify.server.js`, `EncryptedSessionStorage`, `app.import_.history.jsx`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Server Rendering Runtime` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `authenticate` connect `shopify.server.js` to `app.import.jsx`, `app.import.export.jsx`, `current-options.server.js`, `app.orders.$id.jsx`, `stock.server.js`, `quote-request.server.js`, `spreadsheet.server.js`, `build.js`, `choices-request.test.js`, `start-checkout.server.js`, `app.import_.history.jsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._