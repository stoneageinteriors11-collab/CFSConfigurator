# Graph Report - cfs-configurator  (2027-01-02)

## Corpus Check
- 262 files · ~177,932 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: (none) 8, .csv 7, .toml 3)

## Summary
- 1715 nodes · 3993 edges · 105 communities (103 shown, 2 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 150 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1aa92da2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- convertProduct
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
- catalog.js
- preview.server.js
- new-products.js
- quote.test.js
- devDependencies
- rules.js
- overrides
- start-import.test.js
- specification.server.js
- CFS configurator MVP: acceptance report
- ref_node_assert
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
- build.js
- files.server.js
- import-run.server.js
- spreadsheet.server.js
- import-run.test.js
- sampleWorkbook
- Brands and new products without CFS
- convert-panel.jsx
- costs.test.js
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- picture-check.server.js
- writeWorkbook
- brand-form.jsx
- app.orders._index.jsx
- Review Focus
- basket-request.server.js
- bulk-section.jsx
- froogle.test.js
- app.import.froogle.jsx
- app.brands.action.jsx
- fields.js
- Size pictures: keep drawings out of the product gallery
- check-rows.js
- details.server.js
- react
- panels.jsx
- update.js
- authenticate
- accessories-flow.test.js
- stock-panel.jsx
- buildProduct
- quote-fargo.test.js
- @react-router/dev
- app.orders.$id.jsx
- metafields.js
- accessories-flow.test.js
- Brands Page Implementation Plan
- @shopify/shopify-app-react-router
- .graphqlrc.js
- loadConfigurableProduct
- entry.server.jsx
- app.import_.history.jsx
- size-pictures.test.js
- Go-live checklist
- quote-accessories.test.js
- preview.test.js
- stock.server.js
- EncryptedSessionStorage
- metaobject.server.js
- product-check.server.js
- writesAllowed
- quote.server.js
- build-product.test.js
- react-router
- New products from the Froogle files
- catalog.test.js
- find-products.server.js
- load-product.test.js
- New products from the Froogle files: implementation plan

## God Nodes (most connected - your core abstractions)
1. `callShopify()` - 55 edges
2. `writeWorkbook()` - 37 edges
3. `prepareImport()` - 35 edges
4. `buildProduct()` - 32 edges
5. `Button()` - 30 edges
6. `loadConfigurableProduct()` - 30 edges
7. `authenticate` - 30 edges
8. `readWorkbook()` - 28 edges
9. `exportRows()` - 27 edges
10. `runPlans()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Task 3: Check shared options against live products` --references--> `prepareImport()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/preview.server.js
- `Task 2: Database table and store` --references--> `nextBrandId()`  [INFERRED]
  docs/superpowers/plans/2026-12-18-brands-page.md → app/brands/rules.js
- `Task 1: Read entry IDs and option codes from Shopify` --references--> `fakeShop()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → test/import/fake-shop.js
- `Task 2: Page control and download route` --references--> `readWorkbook()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-download-current.md → app/import/spreadsheet.server.js
- `Task 1: Read the workbook and make the sample` --references--> `readWorkbook()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/spreadsheet.server.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (105 total, 2 thin omitted)

### Community 0 - "convertProduct"
Cohesion: 0.24
Nodes (14): addAccessories(), byOrder(), cents(), convertProduct(), groupName(), heading(), isTop(), plain() (+6 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "app.import.jsx"
Cohesion: 0.14
Nodes (21): listChannels(), listLocations(), CELL, Changes(), CHOICE_CELL, CollectionsPreview(), GroupTable(), isReady() (+13 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.11
Nodes (18): dependencies, exceljs@4.4.0, prisma@^6.16.3, @prisma/client@^6.16.3, react@^18.3.1, @react-router/fs-routes@7.18.2, @react-router/serve@7.18.2, @shopify/app-bridge-react@^4.2.4 (+10 more)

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
Cohesion: 0.13
Nodes (14): 1. Which kind of product is it?, 2. While the CFS files still exist: Convert from CFS, 2a. New normal products from the Froogle files, 3. When there are no CFS files: Excel files, 4. New products tab, and linking colours, 5. Changing products already in the shop, 6. Stock, 7. After an upload (+6 more)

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
Nodes (16): cleanupRun(), CREATE_ENTRY_MUTATION, createEntries(), DELETE_ENTRY_MUTATION, deleteEntries(), ENTRY_BY_HANDLE_QUERY, ENTRY_LISTED_QUERY, entryHandle() (+8 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.11
Nodes (17): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Product and variant codes, and other metafields (+9 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.07
Nodes (44): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), loader(), loader() (+36 more)

### Community 18 - "callShopify"
Cohesion: 0.08
Nodes (49): brandPrefix(), FIRST_NEW_ID, MAX_IDS_AT_ONCE, reserveProductIds(), callShopify(), escape(), highestSkuNumber(), LAST_CFS_PRODUCT_ID (+41 more)

### Community 19 - "shopify.server.js"
Cohesion: 0.16
Nodes (9): action(), reply(), action(), reply(), apiVersion, authenticate, registerWebhooks, sessionStorage (+1 more)

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "catalog.js"
Cohesion: 0.17
Nodes (20): amount(), checkCatalog(), codeMetafield(), collectionInput(), escape(), given(), isHttps(), metafieldCell() (+12 more)

### Community 22 - "preview.server.js"
Cohesion: 0.23
Nodes (13): findCollection(), planCollections(), groupsPreview(), prepareImport(), previewImport(), refused(), TABS, comparable() (+5 more)

### Community 23 - "new-products.js"
Cohesion: 0.17
Nodes (20): build(), buildNewProducts(), cell(), groupBy(), limited(), link(), EXPORT_COLUMNS, exportIds() (+12 more)

### Community 24 - "quote.test.js"
Cohesion: 0.17
Nodes (4): naturalGold, priceChecks, quote(), FIXTURES

### Community 25 - "devDependencies"
Cohesion: 0.06
Nodes (43): author, devDependencies, eslint@^8.57.1, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^4.6.2 (+35 more)

### Community 26 - "rules.js"
Cohesion: 0.18
Nodes (15): allBrands(), LAST_CFS_BRAND_ID, mergeBrands(), nextBrandId(), sameName(), squash(), createBrand(), listBrands() (+7 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 28 - "start-import.test.js"
Cohesion: 0.21
Nodes (9): graphql, loft, naturalGold, NOW, asEntry(), asShopify(), fakeShop(), searchEntries() (+1 more)

### Community 29 - "specification.server.js"
Cohesion: 0.05
Nodes (46): removePaidLines(), copyStatus(), orderIdOf(), updateOrderStatus(), CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES, recoverOrders() (+38 more)

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "ref_node_assert"
Cohesion: 0.17
Nodes (8): colourFile(), colourRows(), parseColours(), price(), parseSku(), loader(), refuse(), shop

### Community 32 - "start-checkout.server.js"
Cohesion: 0.19
Nodes (13): attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), lineAttributes(), shopify() (+5 more)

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

### Community 42 - "shared-options.server.js"
Cohesion: 0.17
Nodes (16): checkSharedOptions(), detailsOf(), LIVE_OPTIONS_QUERY, numberOf(), outside(), productList(), queriesFor(), quoted() (+8 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.15
Nodes (17): publicBasket(), TOKEN, view(), getBasket(), cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem() (+9 more)

### Community 45 - "build.js"
Cohesion: 0.28
Nodes (14): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+6 more)

### Community 46 - "files.server.js"
Cohesion: 0.37
Nodes (10): baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey(), inShopify(), outsidePictures() (+2 more)

### Community 47 - "import-run.server.js"
Cohesion: 0.24
Nodes (11): updateCollection(), updateProduct(), write(), messageFor(), optionKey(), optionsPlan(), runPlans(), unchangedSince() (+3 more)

### Community 48 - "spreadsheet.server.js"
Cohesion: 0.10
Nodes (25): asValues(), CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, collectionsWorkbook(), emptySheets(), GROUP_COLUMNS (+17 more)

### Community 49 - "import-run.test.js"
Cohesion: 0.39
Nodes (8): begin(), clean(), fakeDatabase(), load(), noSleep(), run(), setup(), stoppedWithLeftovers()

### Community 50 - "sampleWorkbook"
Cohesion: 0.22
Nodes (8): File Structure, Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, Task 1: Read the workbook and make the sample, Task 4: Find the Shopify products, Task 5: The preview pipeline, graphql()

### Community 51 - "Brands and new products without CFS"
Cohesion: 0.12
Nodes (15): A. Brands, Approaches considered, B. Numbers, Brands and new products without CFS, C. Linking rows, Constraints and risks, D. Flow, Decisions made after approval (2026-12-19) (+7 more)

### Community 52 - "convert-panel.jsx"
Cohesion: 0.17
Nodes (17): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+9 more)

### Community 53 - "costs.test.js"
Cohesion: 0.21
Nodes (8): cents(), costWarnings(), PARTS, pounds(), sizesOf(), naturalGold, noCost, rebuild()

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "picture-check.server.js"
Cohesion: 0.14
Nodes (15): MAX_IDS, checkedUrl(), downloadPicture(), isDrawing(), isPublicAddress(), PRIVATE, inspectUrl(), MAX_SIZE_ROWS (+7 more)

### Community 57 - "writeWorkbook"
Cohesion: 0.19
Nodes (18): currentOptionsWorkbook(), londonDate(), parseProductIds(), costsOf(), exportRows(), priceColumns(), sheetValues(), sizeList() (+10 more)

### Community 58 - "brand-form.jsx"
Cohesion: 0.22
Nodes (13): BrandList(), BrandPage(), CARD, Control(), Field(), HEAD, INPUT, LABEL (+5 more)

### Community 59 - "app.orders._index.jsx"
Cohesion: 0.18
Nodes (11): loadDashboard(), countNeedingAttention(), getOrder(), listOrders(), NEEDS_ATTENTION, PAGE_SIZE, pageOf(), viewOf() (+3 more)

### Community 60 - "Review Focus"
Cohesion: 0.18
Nodes (10): After all tasks, Global Constraints, Option importer stage 3: write and restore. Implementation plan, Review Focus, Task 1: Read entry IDs and option codes from Shopify, Task 3: Check shared options against live products, Task 4: Shopify write calls, Task 6: Import runs, backups and restore (+2 more)

### Community 61 - "basket-request.server.js"
Cohesion: 0.24
Nodes (14): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), refuse() (+6 more)

### Community 62 - "bulk-section.jsx"
Cohesion: 0.19
Nodes (13): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, answer(), apiFor(), BulkSection() (+5 more)

### Community 63 - "froogle.test.js"
Cohesion: 0.13
Nodes (19): pictureSlug(), asAttributes(), convertFroogle(), inShop(), froogleRows(), pickFroogle(), productSheet(), FILES (+11 more)

### Community 64 - "app.import.froogle.jsx"
Cohesion: 0.29
Nodes (9): backupCsv(), cell(), COLUMNS, removeExtras(), download(), RemoveSection(), skuSearch(), action() (+1 more)

### Community 65 - "app.brands.action.jsx"
Cohesion: 0.18
Nodes (13): TYPE, parseBrandRows(), BAD_FILE, listShopBrands(), loadCfsBrands(), readBrandFile(), markSynced(), staffFrom() (+5 more)

### Community 66 - "fields.js"
Cohesion: 0.14
Nodes (17): DISPLAY_IN_OPTIONS, FIELDS, image(), INTERNAL, isEmpty(), number(), SECTIONS, select() (+9 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "check-rows.js"
Cohesion: 0.21
Nodes (15): checkChoice(), checkGroup(), checkRows(), parseSizePrices(), productId(), rowChecker(), TYPES, isProductKey() (+7 more)

### Community 69 - "details.server.js"
Cohesion: 0.32
Nodes (13): allPages(), countCollections(), countProducts(), findProductIds(), listCollections(), loadProductDetail(), PER_PART, quoted() (+5 more)

### Community 70 - "react"
Cohesion: 0.21
Nodes (15): badgeFor(), BADGES, headline(), ResultBadge(), ResultRows(), RunProgress(), titleOf(), LABEL (+7 more)

### Community 71 - "panels.jsx"
Cohesion: 0.35
Nodes (11): CHECK, CollectionExport(), Download(), ExportSection(), FIELD, Field(), LABEL, OptionExport() (+3 more)

### Community 72 - "update.js"
Cohesion: 0.28
Nodes (16): cell(), changed(), collectionDiff(), exportRows(), fixed(), KG, productDiff(), seoChanges() (+8 more)

### Community 73 - "authenticate"
Cohesion: 0.31
Nodes (8): backgroundRunnerFor(), stopRun(), MAX_FILE_BYTES, publishChoice(), action(), action(), action(), refused()

### Community 74 - "accessories-flow.test.js"
Cohesion: 0.13
Nodes (17): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), selectionRequest(), ask(), loft (+9 more)

### Community 75 - "stock-panel.jsx"
Cohesion: 0.22
Nodes (14): FIELD, HelpersSection(), LABEL, LinkColours(), downloadFile(), DownloadProblems(), useDownload(), FIELD (+6 more)

### Community 76 - "buildProduct"
Cohesion: 0.16
Nodes (16): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+8 more)

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "@react-router/dev"
Cohesion: 0.29
Nodes (6): @react-router/dev@7.18.2, vite-tsconfig-paths@^5.1.4, vite@^6.3.6, @react-router/dev, vite, vite-tsconfig-paths

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.22
Nodes (19): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+11 more)

### Community 80 - "metafields.js"
Cohesion: 0.26
Nodes (13): metafieldsOf(), cleanValue(), ensureDefinitions(), input(), listValue(), NAMES, oneLine(), OTHER_TYPES (+5 more)

### Community 81 - "accessories-flow.test.js"
Cohesion: 0.22
Nodes (11): handleQuoteRequest(), isPlainObject(), matches(), quoteSelection(), readQuantityParams(), refuse(), loader(), reply() (+3 more)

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
Cohesion: 0.26
Nodes (12): switchProduct(), listedNow(), sameList(), writeProduct(), loadConfigurableProduct(), parseJson(), readAllChoices(), Task 5: Write one product safely (+4 more)

### Community 86 - "entry.server.jsx"
Cohesion: 0.20
Nodes (9): handleRequest(), streamTimeout, addDocumentResponseHeaders, isbot@^5.1.31, react-dom@^18.3.1, @react-router/node@7.18.2, isbot, react-dom (+1 more)

### Community 87 - "app.import_.history.jsx"
Cohesion: 0.29
Nodes (7): hasOptionsToRestore(), runView(), withRestorable(), ImportHistory(), loader(), when(), loader()

### Community 88 - "size-pictures.test.js"
Cohesion: 0.32
Nodes (4): inspect(), naturalGold, run(), sheet()

### Community 89 - "Go-live checklist"
Cohesion: 0.50
Nodes (3): CFS live store, Go-live checklist, Urban Deco, before the theme is published

### Community 90 - "quote-accessories.test.js"
Cohesion: 0.38
Nodes (5): LIVE_CFS_ACCESSORIES, LIVE_CFS_PLAIN, load(), quote(), variantFor()

### Community 91 - "preview.test.js"
Cohesion: 0.29
Nodes (4): graphql, loft, naturalGold, OTHER_BED

### Community 92 - "stock.server.js"
Cohesion: 0.15
Nodes (20): csvParser(), cfsStockRows(), PRODUCT_DETAILS, readCsvRows(), VARIANT_DETAILS, applyStock(), checkStockRows(), detailChanges() (+12 more)

### Community 93 - "EncryptedSessionStorage"
Cohesion: 0.20
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 94 - "metaobject.server.js"
Cohesion: 0.27
Nodes (8): asText(), FIELD_LIST, FIELDS, hasValue(), refuse(), syncBrand(), uploadImage(), withHint()

### Community 95 - "product-check.server.js"
Cohesion: 0.18
Nodes (11): cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), checkProducts(), reasonOf(), REASONS, sizeOnSale(), adminProductUrl() (+3 more)

### Community 96 - "writesAllowed"
Cohesion: 0.27
Nodes (7): beginRun(), startRestore(), writesAllowed(), addPublishing(), startImport(), naturalGold, start()

### Community 97 - "quote.server.js"
Cohesion: 0.15
Nodes (18): accessoryLimit(), ASSIGNMENT_FIELDS, CHOICE_KINDS, displayOf(), GROUP_FIELDS, MAPPING_FIELDS, priceProduct(), quoteConfiguration() (+10 more)

### Community 98 - "build-product.test.js"
Cohesion: 0.18
Nodes (6): build(), cfsIdOf(), FIXTURES, naturalGold, rebuild(), SIZES

### Community 99 - "react-router"
Cohesion: 0.20
Nodes (3): BUTTON_CSS, react-router@7.18.2, react-router

### Community 100 - "New products from the Froogle files"
Cohesion: 0.20
Nodes (9): Also copied, Approaches, Files the staff member adds, Intent, Left to the builder, New products from the Froogle files, Not included, Rules (+1 more)

### Community 101 - "catalog.test.js"
Cohesion: 0.33
Nodes (7): book(), choices, groups, newFile(), product(), read(), size()

### Community 102 - "find-products.server.js"
Cohesion: 0.38
Nodes (3): findOne(), findProducts(), VARIANTS_BY_SKU_QUERY

### Community 103 - "load-product.test.js"
Cohesion: 0.43
Nodes (6): choiceNode(), choicePage(), load(), pagedShop(), plainProduct(), shopifyProduct()

### Community 104 - "New products from the Froogle files: implementation plan"
Cohesion: 0.40
Nodes (4): Metafields filled (46, filled in the Maze Rattan export), New products from the Froogle files: implementation plan, Review focus, Tasks

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 611 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `exceljs` connect `spreadsheet.server.js` to `app.brands.action.jsx`, `Server Rendering Runtime`, `devDependencies`, `froogle.test.js`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `callShopify()` (e.g. with `Task 4: Shopify metaobject and image upload` and `Task 4: Shopify context, reserving IDs, and pictures`) actually correct?**
  _`callShopify()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.import.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `NPM Scripts` to `devDependencies`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `writeWorkbook()` (e.g. with `Option importer stage 2: Download current options. Implementation plan` and `Task 1: Build the current-options workbook`) actually correct?**
  _`writeWorkbook()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Server Rendering Runtime` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._