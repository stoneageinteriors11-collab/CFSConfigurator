# Graph Report - cfs-configurator  (2026-12-16)

## Corpus Check
- 199 files · ~143,095 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: (none) 8, .toml 3, .css 1)

## Summary
- 1380 nodes · 3032 edges · 85 communities (80 shown, 5 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 99 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f39e2ce8`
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
- shopify-writes.server.js
- CFS configurator: products and options
- staff.quote.jsx
- import-run.test.js
- shopify.server.js
- Promotion questions for the CFS team
- spreadsheet.server.js
- preview.server.js
- @react-router/dev
- writeWorkbook
- devDependencies
- recover-orders.test.js
- overrides
- choices-request.test.js
- save-snapshot.server.js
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
- @shopify/shopify-app-react-router
- import-run.server.js
- ref_node_assert
- checkout-request.test.js
- find-products.server.js
- loadConfigurableProduct
- size-pictures.test.js
- ref_node_fs
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- build.js
- preview.test.js
- files.server.js
- app.orders._index.jsx
- current-options.test.js
- basket-request.server.js
- EncryptedSessionStorage
- app.import_.history.jsx
- catalog.js
- order-status.test.js
- specification.server.js
- Size pictures: keep drawings out of the product gallery
- sampleWorkbook
- current-options.server.js
- specification.test.js
- react-router
- quote-ordinary.test.js
- Review Focus
- check-basket.test.js
- basket-request.test.js
- buildProduct
- quote-fargo.test.js
- quote-accessories.test.js
- app.orders.$id.jsx
- cost-checks.js
- accessories-flow.test.js
- start-checkout.test.js
- app.products.jsx
- .graphqlrc.js

## God Nodes (most connected - your core abstractions)
1. `callShopify()` - 37 edges
2. `prepareImport()` - 35 edges
3. `buildProduct()` - 30 edges
4. `loadConfigurableProduct()` - 30 edges
5. `writeWorkbook()` - 27 edges
6. `exportRows()` - 27 edges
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
- `Option importer stage 2: Download current options. Implementation plan` --references--> `findProducts()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-download-current.md → app/import/find-products.server.js
- `Task 2: Page control and download route` --references--> `readWorkbook()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-download-current.md → app/import/spreadsheet.server.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (85 total, 5 thin omitted)

### Community 0 - "app.import.export.jsx"
Cohesion: 0.26
Nodes (15): allPages(), countCollections(), countProducts(), findProductIds(), listCollections(), PER_PART, quoted(), updateCollection() (+7 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "package.json"
Cohesion: 0.11
Nodes (18): author, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, @types/node@^22.18.8, @typescript-eslint/eslint-plugin@^6.21.0, engines, node, name (+10 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.12
Nodes (16): dependencies, prisma@^6.16.3, @prisma/client@^6.16.3, @react-router/fs-routes@7.18.2, @react-router/serve@7.18.2, @shopify/app-bridge-react@^4.2.4, @shopify/cli@4.9.3, @shopify/shopify-app-react-router@^4.0.0 (+8 more)

### Community 4 - "copy-cart.server.js"
Cohesion: 0.15
Nodes (15): MAX_BASKET_LINES, readRequest(), copyCartItems(), isOrdinary(), priceItem(), readCartItems(), upToDate(), validId() (+7 more)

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
Cohesion: 0.17
Nodes (16): checkSharedOptions(), detailsOf(), LIVE_OPTIONS_QUERY, numberOf(), outside(), productList(), queriesFor(), quoted() (+8 more)

### Community 11 - "lib.js"
Cohesion: 0.17
Nodes (11): DRAFT_FIELDS, execute(), loadResults(), NATURAL_GOLD_VARIANT, read(), RESULTS, saveResult(), SPIKE_TAG (+3 more)

### Community 12 - "Cursor MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 13 - "Claude MCP Config"
Cohesion: 0.50
Nodes (3): npx, @shopify/dev-mcp, shopify-dev-mcp

### Community 14 - "shopify-writes.server.js"
Cohesion: 0.12
Nodes (18): CREATE_ENTRY_MUTATION, createEntries(), DELETE_ENTRY_MUTATION, ENTRY_BY_HANDLE_QUERY, ENTRY_LISTED_QUERY, entryHandle(), fieldsFor(), isListed() (+10 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.12
Nodes (16): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Sheet "Choices": one row for each choice (+8 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.12
Nodes (24): loader(), loader(), action(), graphqlForShop(), staffReply(), unknownShop(), staffGuard(), unauthorized() (+16 more)

### Community 18 - "import-run.test.js"
Cohesion: 0.17
Nodes (21): cleanupRun(), beginRun(), hasOptionsToRestore(), runView(), startRestore(), withRestorable(), writesAllowed(), deleteEntries() (+13 more)

### Community 19 - "shopify.server.js"
Cohesion: 0.15
Nodes (5): apiVersion, authenticate, registerWebhooks, sessionStorage, shopify

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "spreadsheet.server.js"
Cohesion: 0.12
Nodes (20): CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, emptySheets(), GROUP_COLUMNS, normalise(), OPTIONAL_COLUMNS (+12 more)

### Community 22 - "preview.server.js"
Cohesion: 0.24
Nodes (12): prepareImport(), previewImport(), refused(), TABS, comparable(), sameProduct(), MAX_SIZE_ROWS, pictureChecker() (+4 more)

### Community 23 - "@react-router/dev"
Cohesion: 0.29
Nodes (6): @react-router/dev@7.18.2, vite-tsconfig-paths@^5.1.4, vite@^6.3.6, @react-router/dev, vite, vite-tsconfig-paths

### Community 24 - "writeWorkbook"
Cohesion: 0.20
Nodes (6): collectionsWorkbook(), newProductWorkbook(), writeWorkbook(), SAMPLES, naturalGold, sheet()

### Community 25 - "devDependencies"
Cohesion: 0.07
Nodes (27): devDependencies, eslint@^8.57.1, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^4.6.2, graphql-config@^5.1.1, prettier@^3.6.2, @shopify/api-codegen-preset@^1.2.0 (+19 more)

### Community 26 - "recover-orders.test.js"
Cohesion: 0.16
Nodes (12): copyStatus(), CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES, recoverOrders(), recoverAllShops(), startOrderRecovery(), unauthenticated (+4 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 28 - "choices-request.test.js"
Cohesion: 0.14
Nodes (20): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), staffChoices(), allChoices (+12 more)

### Community 29 - "save-snapshot.server.js"
Cohesion: 0.18
Nodes (13): removePaidLines(), findAttempt(), isUniqueClash(), saveOrderSnapshot(), TRANSACTION_LIMITS, attemptIdOf(), readOrder(), action() (+5 more)

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "start-checkout.server.js"
Cohesion: 0.33
Nodes (11): attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), lineAttributes(), shopify() (+3 more)

### Community 32 - "app.import.jsx"
Cohesion: 0.06
Nodes (59): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, answer(), apiFor(), BulkSection() (+51 more)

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
Cohesion: 0.16
Nodes (21): groupsPreview(), cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), checkProducts(), reasonOf(), REASONS, accessoryLimit() (+13 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.29
Nodes (12): TOKEN, getBasket(), cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem(), refuse(), saveNewPrices() (+4 more)

### Community 45 - "entry.server.jsx"
Cohesion: 0.20
Nodes (9): handleRequest(), streamTimeout, addDocumentResponseHeaders, isbot@^5.1.31, react-dom@^18.3.1, @react-router/node@7.18.2, isbot, react-dom (+1 more)

### Community 46 - "@shopify/shopify-app-react-router"
Cohesion: 0.23
Nodes (7): loginErrorMessage(), action(), loader(), loginErrorMessage(), action(), login, @shopify/shopify-app-react-router

### Community 47 - "import-run.server.js"
Cohesion: 0.21
Nodes (16): createCollection(), createProduct(), findCollection(), planCollections(), refused(), loadProductDetail(), withCopies(), messageFor() (+8 more)

### Community 48 - "ref_node_assert"
Cohesion: 0.07
Nodes (41): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+33 more)

### Community 49 - "checkout-request.test.js"
Cohesion: 0.25
Nodes (4): fakeShopify(), product(), send(), TOKEN

### Community 50 - "find-products.server.js"
Cohesion: 0.38
Nodes (3): findOne(), findProducts(), VARIANTS_BY_SKU_QUERY

### Community 51 - "loadConfigurableProduct"
Cohesion: 0.21
Nodes (10): loadConfigurableProduct(), parseJson(), readAllChoices(), Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, load(), noSleep() (+2 more)

### Community 52 - "size-pictures.test.js"
Cohesion: 0.32
Nodes (4): inspect(), naturalGold, run(), sheet()

### Community 53 - "ref_node_fs"
Cohesion: 0.12
Nodes (5): naturalGold, naturalGold, priceChecks, quote(), FIXTURES

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "build.js"
Cohesion: 0.07
Nodes (42): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+34 more)

### Community 57 - "preview.test.js"
Cohesion: 0.25
Nodes (5): graphql, loft, naturalGold, OTHER_BED, sheet()

### Community 58 - "files.server.js"
Cohesion: 0.41
Nodes (9): baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey(), inShopify(), outsidePictures() (+1 more)

### Community 59 - "app.orders._index.jsx"
Cohesion: 0.33
Nodes (8): countNeedingAttention(), listOrders(), NEEDS_ATTENTION, PAGE_SIZE, pageOf(), viewOf(), loader(), pageUrl()

### Community 60 - "current-options.test.js"
Cohesion: 0.19
Nodes (10): graphql, loft, naturalGold, NOW, asEntry(), asShopify(), fakeShop(), searchEntries() (+2 more)

### Community 61 - "basket-request.server.js"
Cohesion: 0.32
Nodes (15): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), publicBasket() (+7 more)

### Community 62 - "EncryptedSessionStorage"
Cohesion: 0.20
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 63 - "app.import_.history.jsx"
Cohesion: 0.16
Nodes (17): backgroundRunnerFor(), stopRun(), publishChoice(), badgeFor(), BADGES, headline(), ResultBadge(), ResultRows() (+9 more)

### Community 64 - "catalog.js"
Cohesion: 0.10
Nodes (39): amount(), checkCatalog(), codeMetafield(), collectionInput(), escape(), given(), isHttps(), money() (+31 more)

### Community 65 - "order-status.test.js"
Cohesion: 0.36
Nodes (5): orderIdOf(), updateOrderStatus(), action(), paidRecord, update()

### Community 66 - "specification.server.js"
Cohesion: 0.38
Nodes (9): buildSnapshot(), configurationOf(), ORDER_QUERY, pairLines(), pennies(), readDiscount(), readLine(), sameAttributes() (+1 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "sampleWorkbook"
Cohesion: 0.25
Nodes (9): asValues(), sampleWorkbook(), File Structure, Task 1: Read the workbook and make the sample, Task 2: Check and type each row, Task 4: Find the Shopify products, Task 5: The preview pipeline, Task 6: Admin page and sample download (+1 more)

### Community 69 - "current-options.server.js"
Cohesion: 0.19
Nodes (16): currentOptionsWorkbook(), londonDate(), parseProductIds(), costsOf(), exportRows(), priceColumns(), sheetValues(), sizeList() (+8 more)

### Community 70 - "specification.test.js"
Cohesion: 0.24
Nodes (7): money(), order(), orderLine(), slidestore, slidestoreNotes, twoDrawer, twoDrawerNotes

### Community 72 - "quote-ordinary.test.js"
Cohesion: 0.33
Nodes (4): displayOf(), quoteOrdinaryProduct(), quote(), variant

### Community 73 - "Review Focus"
Cohesion: 0.18
Nodes (10): After all tasks, Global Constraints, Option importer stage 3: write and restore. Implementation plan, Review Focus, Task 1: Read entry IDs and option codes from Shopify, Task 3: Check shared options against live products, Task 4: Shopify write calls, Task 6: Import runs, backups and restore (+2 more)

### Community 74 - "check-basket.test.js"
Cohesion: 0.18
Nodes (14): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), priceProduct(), selectionRequest(), check() (+6 more)

### Community 75 - "basket-request.test.js"
Cohesion: 0.29
Nodes (3): ADD, send(), TOKEN

### Community 76 - "buildProduct"
Cohesion: 0.06
Nodes (37): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+29 more)

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "quote-accessories.test.js"
Cohesion: 0.38
Nodes (5): LIVE_CFS_ACCESSORIES, LIVE_CFS_PLAIN, load(), quote(), variantFor()

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.28
Nodes (16): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+8 more)

### Community 80 - "cost-checks.js"
Cohesion: 0.53
Nodes (5): cents(), costWarnings(), PARTS, pounds(), sizesOf()

### Community 81 - "accessories-flow.test.js"
Cohesion: 0.14
Nodes (15): handleQuoteRequest(), isPlainObject(), matches(), quoteSelection(), readQuantityParams(), refuse(), loader(), reply() (+7 more)

### Community 83 - "app.products.jsx"
Cohesion: 0.50
Nodes (3): adminProductUrl(), loader(), ProductCheck()

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 496 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `exceljs` connect `spreadsheet.server.js` to `package.json`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `prepareImport()` (e.g. with `Task 2: Mark products the sheet does not change` and `Task 3: Check shared options against live products`) actually correct?**
  _`prepareImport()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._
- **Why does `loadConfigurableProduct()` connect `loadConfigurableProduct` to `sampleWorkbook`, `check-basket.test.js`, `quote.server.js`, `buildProduct`, `shopify-writes.server.js`, `import-run.server.js`, `ref_node_assert`, `accessories-flow.test.js`, `import-run.test.js`, `find-products.server.js`, `choices-request.test.js`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `Server Rendering Runtime` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `@shopify/shopify-app-react-router` connect `@shopify/shopify-app-react-router` to `app.import.jsx`, `package.json`, `Server Rendering Runtime`, `react-router`, `app.orders.$id.jsx`, `shopify.server.js`, `app.products.jsx`, `.graphqlrc.js`, `app.orders._index.jsx`, `EncryptedSessionStorage`, `app.import_.history.jsx`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._