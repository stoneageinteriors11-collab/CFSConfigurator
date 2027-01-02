# Graph Report - cfs-configurator  (2026-12-31)

## Corpus Check
- 250 files · ~172,368 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: (none) 8, .csv 7, .toml 3)

## Summary
- 1648 nodes · 3787 edges · 99 communities (95 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 148 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c85ec1f7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- panels.jsx
- Shopify App Template - React Router README
- app.import.jsx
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
- shopify-writes.server.js
- CFS configurator: products and options
- staff.quote.jsx
- callShopify
- shopify.server.js
- Promotion questions for the CFS team
- update.js
- preview.server.js
- package.json
- quote.test.js
- devDependencies
- rules.js
- overrides
- current-options.test.js
- specification.server.js
- CFS configurator MVP: acceptance report
- EncryptedSessionStorage
- start-checkout.server.js
- Option importer stage 3: write and restore. Design
- basket.server.js
- Polaris web components 2.x (polaris-2.js)
- @shopify/shopify-app-template-remix
- qs forced to ^6.16.0
- shopify.app.toml
- polarisUrl option
- Shopify CLI
- app/shopify.server.ts shopify const
- shared-options.server.js
- CFS converter: turn the CFS export files into upload files
- checkout-request.server.js
- catalog.js
- files.server.js
- import-run.server.js
- spreadsheet.server.js
- import-run.test.js
- sampleWorkbook
- Brands and new products without CFS
- app._index.jsx
- ref_node_assert
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- build.js
- writeWorkbook
- brand-form.jsx
- app.orders._index.jsx
- Review Focus
- basket-request.server.js
- bulk-section.jsx
- File Structure
- froogle.test.js
- app.brands.action.jsx
- fields.js
- Size pictures: keep drawings out of the product gallery
- react-router
- catalog.test.js
- app.import_.history.jsx
- panels.jsx
- check-basket.server.js
- authenticate
- check-basket.test.js
- write-product.test.js
- buildProduct
- quote-fargo.test.js
- @react-router/dev
- app.orders.$id.jsx
- writesAllowed
- accessories-flow.test.js
- Brands Page Implementation Plan
- @shopify/shopify-app-react-router
- .graphqlrc.js
- loadConfigurableProduct
- cost-checks.js
- basket-request.test.js
- app.import_.history.jsx
- Go-live checklist
- quote-accessories.test.js
- authenticate
- stock.server.js
- update.test.js
- product-check.server.js
- bulk-section.jsx
- quote.server.js
- app.jsx
- same-product.test.js

## God Nodes (most connected - your core abstractions)
1. `callShopify()` - 55 edges
2. `prepareImport()` - 35 edges
3. `writeWorkbook()` - 35 edges
4. `buildProduct()` - 32 edges
5. `loadConfigurableProduct()` - 30 edges
6. `authenticate` - 29 edges
7. `exportRows()` - 27 edges
8. `readWorkbook()` - 25 edges
9. `runPlans()` - 24 edges
10. `writesAllowed()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Global Constraints` --references--> `allBrands()`  [INFERRED]
  docs/superpowers/plans/2026-12-19-prepare-new-products.md → app/brands/all-brands.server.js
- `Task 1: Read entry IDs and option codes from Shopify` --references--> `fakeShop()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → test/import/fake-shop.js
- `Task 3: Check shared options against live products` --references--> `prepareImport()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/preview.server.js
- `Task 2: Check and type each row` --references--> `checkRows()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/check-rows.js
- `Task 4: Shopify metaobject and image upload` --references--> `callShopify()`  [INFERRED]
  docs/superpowers/plans/2026-12-18-brands-page.md → app/import/shopify-writes.server.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (99 total, 4 thin omitted)

### Community 0 - "panels.jsx"
Cohesion: 0.22
Nodes (14): FIELD, HelpersSection(), LABEL, LinkColours(), DownloadProblems(), useDownload(), FIELD, LABEL (+6 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "app.import.jsx"
Cohesion: 0.15
Nodes (21): listVendors(), listChannels(), listLocations(), CELL, Changes(), CHOICE_CELL, CollectionsPreview(), GroupTable() (+13 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.08
Nodes (23): dependencies, exceljs@4.4.0, isbot@^5.1.31, prisma@^6.16.3, @prisma/client@^6.16.3, react-dom@^18.3.1, @react-router/fs-routes@7.18.2, @react-router/node@7.18.2 (+15 more)

### Community 4 - "copy-cart.server.js"
Cohesion: 0.15
Nodes (15): MAX_BASKET_LINES, validQuantity(), copyCartItems(), isOrdinary(), priceItem(), readCartItems(), upToDate(), validId() (+7 more)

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
Nodes (12): 1. Which kind of product is it?, 2. While the CFS files still exist: Convert from CFS, 3. When there are no CFS files: Excel files, 4. New products tab, and linking colours, 5. Changing products already in the shop, 6. Stock, 7. After an upload, 8. Common messages (+4 more)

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
Nodes (20): cleanupRun(), CREATE_ENTRY_MUTATION, createEntries(), DELETE_ENTRY_MUTATION, deleteEntries(), ENTRY_BY_HANDLE_QUERY, ENTRY_LISTED_QUERY, entryHandle() (+12 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.12
Nodes (16): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Sheet "Choices": one row for each choice (+8 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.07
Nodes (44): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), loader(), loader() (+36 more)

### Community 18 - "callShopify"
Cohesion: 0.09
Nodes (48): brandPrefix(), FIRST_NEW_ID, MAX_IDS_AT_ONCE, reserveProductIds(), callShopify(), escape(), highestSkuNumber(), LAST_CFS_PRODUCT_ID (+40 more)

### Community 19 - "shopify.server.js"
Cohesion: 0.16
Nodes (10): handleRequest(), streamTimeout, recoverAllShops(), startOrderRecovery(), addDocumentResponseHeaders, apiVersion, registerWebhooks, sessionStorage (+2 more)

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "update.js"
Cohesion: 0.23
Nodes (16): escape(), toHtml(), cell(), changed(), collectionDiff(), exportRows(), fixed(), KG (+8 more)

### Community 22 - "preview.server.js"
Cohesion: 0.20
Nodes (15): findCollection(), planCollections(), groupsPreview(), prepareImport(), previewImport(), refused(), TABS, comparable() (+7 more)

### Community 23 - "package.json"
Cohesion: 0.11
Nodes (18): author, eslint-plugin-import@^2.32.0, eslint-plugin-react-hooks@^4.6.2, graphql-config@^5.1.1, @types/eslint@^9.6.1, engines, node, name (+10 more)

### Community 24 - "quote.test.js"
Cohesion: 0.25
Nodes (3): naturalGold, priceChecks, quote()

### Community 25 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, eslint@^8.57.1, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, prettier@^3.6.2, @shopify/polaris-types@^2.0.0, @types/node@^22.18.8 (+17 more)

### Community 26 - "rules.js"
Cohesion: 0.23
Nodes (11): allBrands(), LAST_CFS_BRAND_ID, mergeBrands(), parseBrandRows(), sameName(), squash(), BAD_FILE, listShopBrands() (+3 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 28 - "current-options.test.js"
Cohesion: 0.11
Nodes (13): graphql, loft, naturalGold, NOW, asEntry(), asShopify(), fakeShop(), searchEntries() (+5 more)

### Community 29 - "specification.server.js"
Cohesion: 0.06
Nodes (44): removePaidLines(), lineAttributes(), copyStatus(), orderIdOf(), updateOrderStatus(), CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES (+36 more)

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "EncryptedSessionStorage"
Cohesion: 0.20
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 32 - "start-checkout.server.js"
Cohesion: 0.20
Nodes (13): attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), shopify(), startCheckout() (+5 more)

### Community 33 - "Option importer stage 3: write and restore. Design"
Cohesion: 0.15
Nodes (12): Database (new tables, applied by the Render deploy as before), How a product is written (both options), Not in this stage, Option importer stage 3: write and restore. Design, Permission and setup steps for the user, Restore, Running an import, Tests and trial (+4 more)

### Community 34 - "basket.server.js"
Cohesion: 0.22
Nodes (18): addLine(), changeBasket(), configurationKey(), hashToken(), MAX_LINE_QUANTITY, pricedFields(), Refused, removeLine() (+10 more)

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

### Community 42 - "shared-options.server.js"
Cohesion: 0.17
Nodes (16): checkSharedOptions(), detailsOf(), LIVE_OPTIONS_QUERY, numberOf(), outside(), productList(), queriesFor(), quoted() (+8 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.15
Nodes (15): TOKEN, cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem(), readRequest(), refuse(), saveNewPrices() (+7 more)

### Community 45 - "catalog.js"
Cohesion: 0.25
Nodes (14): codeMetafield(), collectionInput(), given(), isHttps(), money(), newProductProblems(), optionNames(), optionValues() (+6 more)

### Community 46 - "files.server.js"
Cohesion: 0.37
Nodes (10): baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey(), inShopify(), outsidePictures() (+2 more)

### Community 47 - "import-run.server.js"
Cohesion: 0.26
Nodes (10): updateCollection(), updateProduct(), write(), messageFor(), optionKey(), runPlans(), unchangedSince(), publish() (+2 more)

### Community 48 - "spreadsheet.server.js"
Cohesion: 0.10
Nodes (24): asValues(), CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, collectionsWorkbook(), emptySheets(), GROUP_COLUMNS (+16 more)

### Community 49 - "import-run.test.js"
Cohesion: 0.39
Nodes (8): begin(), clean(), fakeDatabase(), load(), noSleep(), run(), setup(), stoppedWithLeftovers()

### Community 50 - "sampleWorkbook"
Cohesion: 0.20
Nodes (9): File Structure, Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, Task 1: Read the workbook and make the sample, Task 2: Check and type each row, Task 4: Find the Shopify products, Task 5: The preview pipeline (+1 more)

### Community 51 - "Brands and new products without CFS"
Cohesion: 0.12
Nodes (15): A. Brands, Approaches considered, B. Numbers, Brands and new products without CFS, C. Linking rows, Constraints and risks, D. Flow, Decisions made after approval (2026-12-19) (+7 more)

### Community 52 - "app._index.jsx"
Cohesion: 0.24
Nodes (5): loadDashboard(), Figure(), loader(), RUN_TONE, NOW

### Community 53 - "ref_node_assert"
Cohesion: 0.10
Nodes (6): naturalGold, noCost, rebuild(), texts, naturalGold, FIXTURES

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "build.js"
Cohesion: 0.07
Nodes (42): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+34 more)

### Community 57 - "writeWorkbook"
Cohesion: 0.14
Nodes (23): currentOptionsWorkbook(), londonDate(), parseProductIds(), costsOf(), exportRows(), priceColumns(), sheetValues(), sizeList() (+15 more)

### Community 58 - "brand-form.jsx"
Cohesion: 0.22
Nodes (13): BrandList(), BrandPage(), CARD, Control(), Field(), HEAD, INPUT, LABEL (+5 more)

### Community 59 - "app.orders._index.jsx"
Cohesion: 0.33
Nodes (8): countNeedingAttention(), listOrders(), NEEDS_ATTENTION, PAGE_SIZE, pageOf(), viewOf(), loader(), pageUrl()

### Community 60 - "Review Focus"
Cohesion: 0.18
Nodes (10): After all tasks, Global Constraints, Option importer stage 3: write and restore. Implementation plan, Review Focus, Task 1: Read entry IDs and option codes from Shopify, Task 3: Check shared options against live products, Task 4: Shopify write calls, Task 5: Write one product safely (+2 more)

### Community 61 - "basket-request.server.js"
Cohesion: 0.31
Nodes (16): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), publicBasket() (+8 more)

### Community 62 - "bulk-section.jsx"
Cohesion: 0.26
Nodes (7): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, TAB_OF, uploadBatch()

### Community 63 - "File Structure"
Cohesion: 0.33
Nodes (9): nextBrandId(), createBrand(), listBrands(), markSynced(), File Structure, Task 1: Rules and the existing brands, Task 2: Database table and store, Task 5: The page (+1 more)

### Community 64 - "froogle.test.js"
Cohesion: 0.05
Nodes (64): asAttributes(), convertFroogle(), inShop(), froogleRows(), pickFroogle(), productSheet(), backupCsv(), cell() (+56 more)

### Community 65 - "app.brands.action.jsx"
Cohesion: 0.17
Nodes (17): splitBrand(), asText(), FIELD_LIST, FIELDS, hasValue(), refuse(), syncBrand(), TYPE (+9 more)

### Community 66 - "fields.js"
Cohesion: 0.17
Nodes (11): DISPLAY_IN_OPTIONS, FIELDS, image(), INTERNAL, isEmpty(), number(), SECTIONS, select() (+3 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "react-router"
Cohesion: 0.47
Nodes (4): checkProducts(), adminProductUrl(), loader(), ProductCheck()

### Community 69 - "catalog.test.js"
Cohesion: 0.33
Nodes (7): book(), choices, groups, newFile(), product(), read(), size()

### Community 70 - "app.import_.history.jsx"
Cohesion: 0.16
Nodes (19): badgeFor(), BADGES, headline(), ResultBadge(), ResultRows(), RunProgress(), titleOf(), LABEL (+11 more)

### Community 71 - "panels.jsx"
Cohesion: 0.31
Nodes (12): CHECK, CollectionExport(), Download(), downloadFile(), ExportSection(), FIELD, Field(), LABEL (+4 more)

### Community 72 - "check-basket.server.js"
Cohesion: 0.46
Nodes (7): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), priceProduct(), selectionRequest()

### Community 73 - "authenticate"
Cohesion: 0.30
Nodes (7): backgroundRunnerFor(), stopRun(), publishChoice(), staffFrom(), action(), action(), refused()

### Community 74 - "check-basket.test.js"
Cohesion: 0.27
Nodes (7): check(), everything(), fixture, shop(), shopifyBed(), shopifyMattress(), STOCK

### Community 75 - "write-product.test.js"
Cohesion: 0.36
Nodes (5): fakeStore(), load(), noSleep(), setup(), write()

### Community 76 - "buildProduct"
Cohesion: 0.11
Nodes (20): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+12 more)

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "@react-router/dev"
Cohesion: 0.29
Nodes (6): @react-router/dev@7.18.2, vite-tsconfig-paths@^5.1.4, vite@^6.3.6, @react-router/dev, vite, vite-tsconfig-paths

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.28
Nodes (17): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+9 more)

### Community 80 - "writesAllowed"
Cohesion: 0.29
Nodes (8): beginRun(), writesAllowed(), addPublishing(), startImport(), Decisions to check, Global Constraints, Prepare New Products Implementation Plan, Review Focus

### Community 81 - "accessories-flow.test.js"
Cohesion: 0.14
Nodes (15): handleQuoteRequest(), isPlainObject(), matches(), quoteSelection(), readQuantityParams(), refuse(), loader(), reply() (+7 more)

### Community 82 - "Brands Page Implementation Plan"
Cohesion: 0.40
Nodes (4): Brands Page Implementation Plan, Decisions to check, Global Constraints, Review Focus

### Community 83 - "@shopify/shopify-app-react-router"
Cohesion: 0.23
Nodes (7): loginErrorMessage(), action(), loader(), loginErrorMessage(), action(), login, @shopify/shopify-app-react-router

### Community 84 - ".graphqlrc.js"
Cohesion: 0.33
Nodes (3): config, @shopify/api-codegen-preset@^1.2.0, @shopify/api-codegen-preset

### Community 85 - "loadConfigurableProduct"
Cohesion: 0.31
Nodes (9): loadConfigurableProduct(), parseJson(), readAllChoices(), choiceNode(), choicePage(), load(), pagedShop(), plainProduct() (+1 more)

### Community 86 - "cost-checks.js"
Cohesion: 0.53
Nodes (5): cents(), costWarnings(), PARTS, pounds(), sizesOf()

### Community 87 - "basket-request.test.js"
Cohesion: 0.29
Nodes (3): ADD, send(), TOKEN

### Community 88 - "app.import_.history.jsx"
Cohesion: 0.27
Nodes (8): hasOptionsToRestore(), runView(), startRestore(), withRestorable(), action(), loader(), loader(), Task 7: Import button, progress and history

### Community 89 - "Go-live checklist"
Cohesion: 0.50
Nodes (3): CFS live store, Go-live checklist, Urban Deco, before the theme is published

### Community 90 - "quote-accessories.test.js"
Cohesion: 0.38
Nodes (5): LIVE_CFS_ACCESSORIES, LIVE_CFS_PLAIN, load(), quote(), variantFor()

### Community 92 - "stock.server.js"
Cohesion: 0.09
Nodes (35): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+27 more)

### Community 93 - "update.test.js"
Cohesion: 0.53
Nodes (5): amount(), checkCatalog(), roundTrip(), shopProduct(), variant()

### Community 95 - "product-check.server.js"
Cohesion: 0.29
Nodes (11): cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), reasonOf(), REASONS, quoteConfiguration(), resolveAssignment(), sizeOnSale() (+3 more)

### Community 96 - "bulk-section.jsx"
Cohesion: 0.57
Nodes (6): answer(), apiFor(), BulkSection(), send(), timeLeft(), PublishChoice()

### Community 97 - "quote.server.js"
Cohesion: 0.17
Nodes (12): accessoryLimit(), ASSIGNMENT_FIELDS, CHOICE_KINDS, displayOf(), GROUP_FIELDS, MAPPING_FIELDS, quoteOrdinaryProduct(), unknownField() (+4 more)

### Community 100 - "same-product.test.js"
Cohesion: 0.50
Nodes (3): cfsIdOf(), FIXTURES, rebuild()

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 585 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@shopify/shopify-app-react-router` connect `@shopify/shopify-app-react-router` to `app.import.jsx`, `app.jsx`, `react-router`, `Server Rendering Runtime`, `app.orders.$id.jsx`, `shopify.server.js`, `app._index.jsx`, `.graphqlrc.js`, `package.json`, `app.import_.history.jsx`, `app.orders._index.jsx`, `EncryptedSessionStorage`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `callShopify()` (e.g. with `Task 4: Shopify metaobject and image upload` and `Task 4: Shopify context, reserving IDs, and pictures`) actually correct?**
  _`callShopify()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.import.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14624505928853754 - nodes in this community are weakly interconnected._
- **Why does `callShopify()` connect `callShopify` to `froogle.test.js`, `app.brands.action.jsx`, `app.import.jsx`, `catalog.js`, `files.server.js`, `import-run.server.js`, `shopify-writes.server.js`, `preview.server.js`, `rules.js`, `stock.server.js`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `prepareImport()` (e.g. with `Task 2: Mark products the sheet does not change` and `Task 3: Check shared options against live products`) actually correct?**
  _`prepareImport()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Server Rendering Runtime` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._