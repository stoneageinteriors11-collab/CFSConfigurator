# Graph Report - cfs-configurator  (2026-12-19)

## Corpus Check
- 220 files · ~156,468 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .toml 3, .css 1)

## Summary
- 1514 nodes · 3354 edges · 88 communities (85 shown, 3 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 124 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7b103ea7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- app.import.jsx
- Shopify App Template - React Router README
- recover-orders.test.js
- Server Rendering Runtime
- copy-cart.server.js
- Option importer: design
- Prisma session storage
- TypeScript Editor Config
- NPM Scripts
- PNPM Build Allowlist
- Uploading products: team guide
- lib.js
- Cursor MCP Config
- Claude MCP Config
- callShopify
- CFS configurator: products and options
- staff.quote.jsx
- EncryptedSessionStorage
- shopify.server.js
- Promotion questions for the CFS team
- build-product.test.js
- costs.test.js
- @react-router/dev
- quote.test.js
- devDependencies
- app.brands.jsx
- overrides
- start-import.test.js
- start-checkout.server.js
- CFS configurator MVP: acceptance report
- ImportPanel
- convert-panel.jsx
- Option importer stage 3: write and restore. Design
- basket.server.js
- Polaris web components 2.x (polaris-2.js)
- @shopify/shopify-app-template-remix
- qs forced to ^6.16.0
- shopify.app.toml
- polarisUrl option
- Shopify CLI
- app/shopify.server.ts shopify const
- preview.server.js
- CFS converter: turn the CFS export files into upload files
- checkout-request.server.js
- entry.server.jsx
- @shopify/shopify-app-react-router
- import-run.server.js
- spreadsheet.server.js
- import-run.test.js
- loadConfigurableProduct
- Brands and new products without CFS
- bulk.js
- ref_node_assert
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- build.js
- writeWorkbook
- panels.jsx
- app.orders._index.jsx
- current-options.test.js
- basket-request.server.js
- stock.server.js
- app.import_.history.jsx
- catalog.js
- app.import.helpers.jsx
- details.server.js
- Size pictures: keep drawings out of the product gallery
- react-router
- shared-options.server.js
- File Structure
- size-pictures.test.js
- quote.server.js
- app.import_.history.jsx
- check-basket.test.js
- files.server.js
- buildProduct
- quote-fargo.test.js
- quote-accessories.test.js
- app.orders.$id.jsx
- checkout-request.test.js
- accessories-flow.test.js
- load-product.test.js
- product-check.server.js
- .graphqlrc.js
- cost-checks.js
- current-options.test.js
- Option importer stage 3: write and restore. Implementation plan

## God Nodes (most connected - your core abstractions)
1. `callShopify()` - 46 edges
2. `prepareImport()` - 35 edges
3. `loadConfigurableProduct()` - 30 edges
4. `buildProduct()` - 30 edges
5. `writeWorkbook()` - 29 edges
6. `exportRows()` - 27 edges
7. `authenticate` - 26 edges
8. `runPlans()` - 24 edges
9. `readWorkbook()` - 22 edges
10. `quoteConfiguration()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Task 2: Check and type each row` --references--> `checkRows()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/check-rows.js
- `Task 1: Read entry IDs and option codes from Shopify` --references--> `fakeShop()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → test/import/fake-shop.js
- `Task 6: Import runs, backups and restore` --references--> `writeProduct()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/write-product.server.js
- `Option importer, stage 1 (read-only preview) Implementation Plan` --references--> `loadConfigurableProduct()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/pricing/load-product.server.js
- `Task 3: Build a product's option data, and turn it back into rows` --references--> `loadConfigurableProduct()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/pricing/load-product.server.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (88 total, 3 thin omitted)

### Community 0 - "app.import.jsx"
Cohesion: 0.14
Nodes (24): listChannels(), listLocations(), CELL, Changes(), CHOICE_CELL, CollectionsPreview(), GroupTable(), ImportPage() (+16 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "recover-orders.test.js"
Cohesion: 0.12
Nodes (16): copyStatus(), orderIdOf(), updateOrderStatus(), CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES, recoverOrders(), recoverAllShops() (+8 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.11
Nodes (17): dependencies, exceljs@4.4.0, prisma@^6.16.3, @prisma/client@^6.16.3, react-router@7.18.2, @react-router/fs-routes@7.18.2, @react-router/serve@7.18.2, @shopify/app-bridge-react@^4.2.4 (+9 more)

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

### Community 10 - "Uploading products: team guide"
Cohesion: 0.15
Nodes (12): 1. Which kind of product is it?, 2. While the CFS files still exist: Convert from CFS, 3. When there are no CFS files: Excel files, 4. New product IDs and linking colours, 5. Changing products already in the shop, 6. Stock, 7. After an upload, 8. Common messages (+4 more)

### Community 11 - "lib.js"
Cohesion: 0.17
Nodes (11): DRAFT_FIELDS, execute(), loadResults(), NATURAL_GOLD_VARIANT, read(), RESULTS, saveResult(), SPIKE_TAG (+3 more)

### Community 12 - "Cursor MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 13 - "Claude MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 14 - "callShopify"
Cohesion: 0.13
Nodes (22): cleanupRun(), callShopify(), CREATE_ENTRY_MUTATION, createEntries(), DELETE_ENTRY_MUTATION, deleteEntries(), ENTRY_BY_HANDLE_QUERY, ENTRY_LISTED_QUERY (+14 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.12
Nodes (16): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Sheet "Choices": one row for each choice (+8 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.07
Nodes (44): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), loader(), loader() (+36 more)

### Community 18 - "EncryptedSessionStorage"
Cohesion: 0.22
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 19 - "shopify.server.js"
Cohesion: 0.12
Nodes (10): action(), reply(), action(), reply(), apiVersion, authenticate, registerWebhooks, sessionStorage (+2 more)

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "build-product.test.js"
Cohesion: 0.18
Nodes (6): build(), cfsIdOf(), FIXTURES, naturalGold, rebuild(), SIZES

### Community 22 - "costs.test.js"
Cohesion: 0.29
Nodes (3): naturalGold, noCost, rebuild()

### Community 23 - "@react-router/dev"
Cohesion: 0.29
Nodes (6): @react-router/dev@7.18.2, vite-tsconfig-paths@^5.1.4, vite@^6.3.6, @react-router/dev, vite, vite-tsconfig-paths

### Community 24 - "quote.test.js"
Cohesion: 0.25
Nodes (3): naturalGold, priceChecks, quote()

### Community 25 - "devDependencies"
Cohesion: 0.06
Nodes (43): author, devDependencies, eslint@^8.57.1, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^4.6.2 (+35 more)

### Community 26 - "app.brands.jsx"
Cohesion: 0.05
Nodes (68): BrandList(), BrandPage(), CARD, Control(), Field(), HEAD, INPUT, LABEL (+60 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 29 - "start-checkout.server.js"
Cohesion: 0.06
Nodes (42): removePaidLines(), attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), lineAttributes() (+34 more)

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "ImportPanel"
Cohesion: 0.18
Nodes (16): FIELD, HelpersSection(), LABEL, LinkColours(), ReserveIds(), downloadFile(), DownloadProblems(), useDownload() (+8 more)

### Community 32 - "convert-panel.jsx"
Cohesion: 0.22
Nodes (15): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+7 more)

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

### Community 42 - "preview.server.js"
Cohesion: 0.15
Nodes (19): groupsPreview(), prepareImport(), previewImport(), refused(), TABS, comparable(), sameProduct(), MAX_SIZE_ROWS (+11 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.30
Nodes (13): publicBasket(), TOKEN, view(), getBasket(), cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem() (+5 more)

### Community 45 - "entry.server.jsx"
Cohesion: 0.20
Nodes (9): handleRequest(), streamTimeout, addDocumentResponseHeaders, isbot@^5.1.31, react-dom@^18.3.1, @react-router/node@7.18.2, isbot, react-dom (+1 more)

### Community 46 - "@shopify/shopify-app-react-router"
Cohesion: 0.23
Nodes (7): loginErrorMessage(), action(), loader(), loginErrorMessage(), action(), login, @shopify/shopify-app-react-router

### Community 47 - "import-run.server.js"
Cohesion: 0.18
Nodes (16): createCollection(), createProduct(), findCollection(), planCollections(), refused(), updateCollection(), updateProduct(), write() (+8 more)

### Community 48 - "spreadsheet.server.js"
Cohesion: 0.10
Nodes (24): asValues(), CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, collectionsWorkbook(), emptySheets(), GROUP_COLUMNS (+16 more)

### Community 49 - "import-run.test.js"
Cohesion: 0.17
Nodes (18): beginRun(), hasOptionsToRestore(), runView(), startRestore(), withRestorable(), addPublishing(), startImport(), loader() (+10 more)

### Community 50 - "loadConfigurableProduct"
Cohesion: 0.21
Nodes (11): findOne(), findProducts(), VARIANTS_BY_SKU_QUERY, loadConfigurableProduct(), parseJson(), readAllChoices(), fakeStore(), load() (+3 more)

### Community 51 - "Brands and new products without CFS"
Cohesion: 0.13
Nodes (14): A. Brands, Approaches considered, B. Numbers, Brands and new products without CFS, C. Linking rows, Constraints and risks, D. Flow, Design (+6 more)

### Community 52 - "bulk.js"
Cohesion: 0.19
Nodes (13): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, answer(), apiFor(), BulkSection() (+5 more)

### Community 53 - "ref_node_assert"
Cohesion: 0.16
Nodes (4): cfsIdOf(), FIXTURES, rebuild(), FIXTURES

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "build.js"
Cohesion: 0.06
Nodes (55): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+47 more)

### Community 57 - "writeWorkbook"
Cohesion: 0.19
Nodes (19): currentOptionsWorkbook(), londonDate(), parseProductIds(), costsOf(), exportRows(), priceColumns(), sheetValues(), sizeList() (+11 more)

### Community 58 - "panels.jsx"
Cohesion: 0.35
Nodes (11): CHECK, CollectionExport(), Download(), ExportSection(), FIELD, Field(), LABEL, OptionExport() (+3 more)

### Community 59 - "app.orders._index.jsx"
Cohesion: 0.33
Nodes (8): countNeedingAttention(), listOrders(), NEEDS_ATTENTION, PAGE_SIZE, pageOf(), viewOf(), loader(), pageUrl()

### Community 60 - "current-options.test.js"
Cohesion: 0.15
Nodes (11): asEntry(), asShopify(), fakeShop(), searchEntries(), graphql, loft, naturalGold, OTHER_BED (+3 more)

### Community 61 - "basket-request.server.js"
Cohesion: 0.24
Nodes (14): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), refuse() (+6 more)

### Community 62 - "stock.server.js"
Cohesion: 0.14
Nodes (20): MAX_FILE_BYTES, cfsStockRows(), PRODUCT_DETAILS, readCsvRows(), VARIANT_DETAILS, applyStock(), checkStockRows(), detailChanges() (+12 more)

### Community 63 - "app.import_.history.jsx"
Cohesion: 0.33
Nodes (9): badgeFor(), BADGES, headline(), ResultBadge(), ResultRows(), RunProgress(), titleOf(), ImportHistory() (+1 more)

### Community 64 - "catalog.js"
Cohesion: 0.10
Nodes (39): amount(), checkCatalog(), codeMetafield(), collectionInput(), escape(), given(), isHttps(), money() (+31 more)

### Community 65 - "app.import.helpers.jsx"
Cohesion: 0.26
Nodes (10): colourFile(), colourRows(), parseColours(), price(), FIRST_NEW_ID, MAX_IDS_AT_ONCE, reserveProductIds(), action() (+2 more)

### Community 66 - "details.server.js"
Cohesion: 0.32
Nodes (13): allPages(), countCollections(), countProducts(), findProductIds(), listCollections(), loadProductDetail(), PER_PART, quoted() (+5 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "react-router"
Cohesion: 0.18
Nodes (3): adminProductUrl(), ProductCheck(), react-router

### Community 69 - "shared-options.server.js"
Cohesion: 0.25
Nodes (13): checkSharedOptions(), detailsOf(), LIVE_OPTIONS_QUERY, numberOf(), outside(), productList(), queriesFor(), quoted() (+5 more)

### Community 70 - "File Structure"
Cohesion: 0.20
Nodes (9): File Structure, Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, Task 1: Read the workbook and make the sample, Task 2: Check and type each row, Task 4: Find the Shopify products, Task 5: The preview pipeline (+1 more)

### Community 71 - "size-pictures.test.js"
Cohesion: 0.33
Nodes (3): inspect(), naturalGold, run()

### Community 72 - "quote.server.js"
Cohesion: 0.15
Nodes (18): accessoryLimit(), ASSIGNMENT_FIELDS, CHOICE_KINDS, displayOf(), GROUP_FIELDS, MAPPING_FIELDS, priceProduct(), quoteConfiguration() (+10 more)

### Community 73 - "app.import_.history.jsx"
Cohesion: 0.32
Nodes (8): backgroundRunnerFor(), stopRun(), publishChoice(), staffFrom(), action(), action(), action(), unauthenticated

### Community 74 - "check-basket.test.js"
Cohesion: 0.19
Nodes (13): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), selectionRequest(), check(), everything() (+5 more)

### Community 75 - "files.server.js"
Cohesion: 0.37
Nodes (10): baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey(), inShopify(), outsidePictures() (+2 more)

### Community 76 - "buildProduct"
Cohesion: 0.21
Nodes (13): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+5 more)

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "quote-accessories.test.js"
Cohesion: 0.38
Nodes (5): LIVE_CFS_ACCESSORIES, LIVE_CFS_PLAIN, load(), quote(), variantFor()

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.28
Nodes (16): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+8 more)

### Community 80 - "checkout-request.test.js"
Cohesion: 0.25
Nodes (4): fakeShopify(), product(), send(), TOKEN

### Community 81 - "accessories-flow.test.js"
Cohesion: 0.14
Nodes (15): handleQuoteRequest(), isPlainObject(), matches(), quoteSelection(), readQuantityParams(), refuse(), loader(), reply() (+7 more)

### Community 82 - "load-product.test.js"
Cohesion: 0.43
Nodes (6): choiceNode(), choicePage(), load(), pagedShop(), plainProduct(), shopifyProduct()

### Community 83 - "product-check.server.js"
Cohesion: 0.23
Nodes (9): cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), checkProducts(), reasonOf(), REASONS, sizeOnSale(), loader() (+1 more)

### Community 84 - ".graphqlrc.js"
Cohesion: 0.33
Nodes (3): config, @shopify/api-codegen-preset@^1.2.0, @shopify/api-codegen-preset

### Community 85 - "cost-checks.js"
Cohesion: 0.53
Nodes (5): cents(), costWarnings(), PARTS, pounds(), sizesOf()

### Community 86 - "current-options.test.js"
Cohesion: 0.33
Nodes (4): graphql, loft, naturalGold, NOW

### Community 87 - "Option importer stage 3: write and restore. Implementation plan"
Cohesion: 0.50
Nodes (3): After all tasks, Global Constraints, Option importer stage 3: write and restore. Implementation plan

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 551 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `exceljs` connect `app.brands.jsx` to `spreadsheet.server.js`, `devDependencies`, `Server Rendering Runtime`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `prepareImport()` (e.g. with `Task 2: Mark products the sheet does not change` and `Task 3: Check shared options against live products`) actually correct?**
  _`prepareImport()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.import.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13538461538461538 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `NPM Scripts` to `devDependencies`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `loadConfigurableProduct()` (e.g. with `Option importer, stage 1 (read-only preview) Implementation Plan` and `Task 3: Build a product's option data, and turn it back into rows`) actually correct?**
  _`loadConfigurableProduct()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `recover-orders.test.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12 - nodes in this community are weakly interconnected._