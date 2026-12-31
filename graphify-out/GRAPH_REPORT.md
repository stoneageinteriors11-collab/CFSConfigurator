# Graph Report - cfs-configurator  (2026-12-31)

## Corpus Check
- 248 files · ~171,301 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: (none) 8, .csv 7, .toml 3)

## Summary
- 1640 nodes · 3756 edges · 101 communities (97 shown, 4 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 148 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `131c2dc9`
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
- callShopify
- CFS configurator: products and options
- staff.quote.jsx
- prepare.js
- shopify.server.js
- Promotion questions for the CFS team
- convertProduct
- exportRows
- prepare.test.js
- quote.test.js
- devDependencies
- rules.js
- overrides
- current-options.test.js
- recover-orders.test.js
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
- preview.server.js
- CFS converter: turn the CFS export files into upload files
- checkout-request.server.js
- entry.server.jsx
- froogle.test.js
- import-run.server.js
- spreadsheet.server.js
- import-run.test.js
- sampleWorkbook
- Brands and new products without CFS
- importer.test.js
- ref_node_assert
- Product upload in the app: one Excel file creates products with their options
- Urban Deco setup
- picture-check.server.js
- sheetValues
- brand-form.jsx
- build.js
- size-pictures.test.js
- basket-request.server.js
- bulk-section.jsx
- app.brands.action.jsx
- catalog.js
- metaobject.server.js
- fields.js
- Size pictures: keep drawings out of the product gallery
- react-router
- writeWorkbook
- app.import_.history.jsx
- panels.jsx
- build-product.test.js
- authenticate
- check-basket.test.js
- order-status.test.js
- buildProduct
- quote-fargo.test.js
- save-snapshot.server.js
- app.orders.$id.jsx
- Prepare New Products Implementation Plan
- accessories-flow.test.js
- Brands Page Implementation Plan
- @shopify/shopify-app-react-router
- .graphqlrc.js
- loadConfigurableProduct
- cost-checks.js
- app.import.froogle.jsx
- app.import_.history.jsx
- Go-live checklist
- specification.server.js
- specification.test.js
- convert-panel.jsx
- checkout-request.test.js
- save-snapshot.test.js
- quote.server.js
- bulk-section.jsx
- quote-ordinary.test.js
- start-checkout.test.js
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
- `Task 2: Database table and store` --references--> `nextBrandId()`  [INFERRED]
  docs/superpowers/plans/2026-12-18-brands-page.md → app/brands/rules.js
- `Task 1: Read entry IDs and option codes from Shopify` --references--> `fakeShop()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → test/import/fake-shop.js
- `Task 2: Check and type each row` --references--> `checkRows()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-preview.md → app/import/check-rows.js
- `Task 6: Import runs, backups and restore` --references--> `writeProduct()`  [INFERRED]
  docs/superpowers/plans/2026-11-12-option-importer-write.md → app/import/write-product.server.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Expiring offline token session upgrade** — changelog_shopify_shopify_app_react_router, changelog_shopify_shopify_app_session_storage_prisma, changelog_session_refresh_token_fields, changelog_expiring_offline_access_tokens [EXTRACTED 1.00]
- **Production hosting options** — readme_google_cloud_run_deployment, readme_fly_io_deployment, readme_render_deployment, readme_manual_deployment_guide [EXTRACTED 1.00]
- **Webhook subscription pitfalls and remedy** — readme_app_specific_webhooks, readme_afterauth_shop_specific_webhooks, readme_admin_created_webhook_hmac_failure, readme_cli_webhook_admin_undefined [INFERRED 0.85]

## Communities (101 total, 4 thin omitted)

### Community 0 - "panels.jsx"
Cohesion: 0.22
Nodes (13): FIELD, LABEL, LinkColours(), downloadFile(), DownloadProblems(), useDownload(), FIELD, LABEL (+5 more)

### Community 1 - "Shopify App Template - React Router README"
Cohesion: 0.15
Nodes (14): Shopify AI Toolkit, Shopify app development agent guide, Shopify Dev MCP added to template, CLAUDE.md agent instructions, app/routes/app._index.tsx example route, Fly.io deployment, Google Cloud Run deployment, .graphqlrc.ts GraphQL hints config (+6 more)

### Community 2 - "app.import.jsx"
Cohesion: 0.13
Nodes (25): HelpersSection(), listChannels(), listLocations(), CELL, Changes(), CHOICE_CELL, CollectionsPreview(), GroupTable() (+17 more)

### Community 3 - "Server Rendering Runtime"
Cohesion: 0.08
Nodes (24): dependencies, exceljs@4.4.0, prisma@^6.16.3, @prisma/client@^6.16.3, react@^18.3.1, @react-router/dev@7.18.2, @react-router/fs-routes@7.18.2, @react-router/serve@7.18.2 (+16 more)

### Community 4 - "copy-cart.server.js"
Cohesion: 0.16
Nodes (15): setLineQuantity(), validQuantity(), copyCartItems(), isOrdinary(), priceItem(), readCartItems(), upToDate(), validId() (+7 more)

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

### Community 14 - "callShopify"
Cohesion: 0.06
Nodes (53): cleanupRun(), MAX_FILE_BYTES, reserveProductIds(), callShopify(), CREATE_ENTRY_MUTATION, createEntries(), DELETE_ENTRY_MUTATION, deleteEntries() (+45 more)

### Community 16 - "CFS configurator: products and options"
Cohesion: 0.12
Nodes (16): Adding a product, CFS configurator: products and options, Changing and restoring options, Checks that stop an import, How one product is made up, Moving the CFS catalogue, Pictures, Sheet "Choices": one row for each choice (+8 more)

### Community 17 - "staff.quote.jsx"
Cohesion: 0.07
Nodes (44): cardOf(), handleChoicesRequest(), readChoices(), refuse(), loader(), reply(), loader(), loader() (+36 more)

### Community 18 - "prepare.js"
Cohesion: 0.18
Nodes (21): brandPrefix(), FIRST_NEW_ID, MAX_IDS_AT_ONCE, escape(), highestSkuNumber(), LAST_CFS_PRODUCT_ID, pad(), productSku() (+13 more)

### Community 19 - "shopify.server.js"
Cohesion: 0.11
Nodes (12): recoverAllShops(), startOrderRecovery(), action(), reply(), action(), reply(), apiVersion, authenticate (+4 more)

### Community 20 - "Promotion questions for the CFS team"
Cohesion: 0.33
Nodes (5): 1. What kinds of promotion do you run?, 2. For each one, tell us, 3. Cases that need a clear rule, Promotion questions for the CFS team, Why we ask

### Community 21 - "convertProduct"
Cohesion: 0.24
Nodes (14): addAccessories(), byOrder(), cents(), convertProduct(), groupName(), heading(), isTop(), plain() (+6 more)

### Community 22 - "exportRows"
Cohesion: 0.14
Nodes (10): costsOf(), exportRows(), priceColumns(), sizeList(), TYPE_NAMES, naturalGold, noCost, rebuild() (+2 more)

### Community 23 - "prepare.test.js"
Cohesion: 0.26
Nodes (15): clean(), isBlank(), parse(), readBlocks(), readGalleryRows(), readOptionRows(), readProductRows(), readVariantRows() (+7 more)

### Community 24 - "quote.test.js"
Cohesion: 0.25
Nodes (3): naturalGold, priceChecks, quote()

### Community 25 - "devDependencies"
Cohesion: 0.06
Nodes (43): author, devDependencies, eslint@^8.57.1, eslint-import-resolver-typescript@^3.10.1, eslint-plugin-import@^2.32.0, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^4.6.2 (+35 more)

### Community 26 - "rules.js"
Cohesion: 0.26
Nodes (11): allBrands(), LAST_CFS_BRAND_ID, mergeBrands(), nextBrandId(), sameName(), squash(), createBrand(), listBrands() (+3 more)

### Community 27 - "overrides"
Cohesion: 0.40
Nodes (5): overrides, p-map, qs, pnpm, overrides

### Community 28 - "current-options.test.js"
Cohesion: 0.19
Nodes (10): graphql, loft, naturalGold, NOW, asEntry(), asShopify(), fakeShop(), searchEntries() (+2 more)

### Community 29 - "recover-orders.test.js"
Cohesion: 0.21
Nodes (8): CHANGED_ORDERS_QUERY, handleOrder(), PAID_STATUSES, recoverOrders(), fullOrder(), money(), NOW, run()

### Community 30 - "CFS configurator MVP: acceptance report"
Cohesion: 0.06
Nodes (29): 1. Identifiers and breakdowns: Pass, 2. Basket cases: Pass, 3. Shopify discounts: Pass for percentage discounts, 4. Stock and duplicates: Pass, 5. Saved order record: Pass, two fields missing, 6. Price bypass, shipping and VAT, payment methods: Open, CFS configurator MVP: acceptance report, Evidence orders (+21 more)

### Community 31 - "EncryptedSessionStorage"
Cohesion: 0.20
Nodes (4): decrypt(), encrypt(), EncryptedSessionStorage, parseKey()

### Community 32 - "start-checkout.server.js"
Cohesion: 0.33
Nodes (11): attemptTag(), createDraft(), draftInput(), draftLine(), findDraft(), finishAttempt(), lineAttributes(), shopify() (+3 more)

### Community 33 - "Option importer stage 3: write and restore. Design"
Cohesion: 0.15
Nodes (12): Database (new tables, applied by the Render deploy as before), How a product is written (both options), Not in this stage, Option importer stage 3: write and restore. Design, Permission and setup steps for the user, Restore, Running an import, Tests and trial (+4 more)

### Community 34 - "basket.server.js"
Cohesion: 0.19
Nodes (19): addLine(), changeBasket(), configurationKey(), hashToken(), MAX_BASKET_LINES, MAX_LINE_QUANTITY, newBasketToken(), pricedFields() (+11 more)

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
Cohesion: 0.06
Nodes (50): findCollection(), planCollections(), baseName(), chunks(), copyName(), copyPictures(), findCopies(), imageKey() (+42 more)

### Community 43 - "CFS converter: turn the CFS export files into upload files"
Cohesion: 0.14
Nodes (13): Approaches, CFS converter: turn the CFS export files into upload files, Goals, How we know it is right, Input, Needs, Open points, Output (+5 more)

### Community 44 - "checkout-request.server.js"
Cohesion: 0.33
Nodes (12): publicBasket(), view(), getBasket(), cartRefused(), handleCheckoutRequest(), needsReview(), publicProblem(), readRequest() (+4 more)

### Community 45 - "entry.server.jsx"
Cohesion: 0.20
Nodes (9): handleRequest(), streamTimeout, addDocumentResponseHeaders, isbot@^5.1.31, react-dom@^18.3.1, @react-router/node@7.18.2, isbot, react-dom (+1 more)

### Community 46 - "froogle.test.js"
Cohesion: 0.13
Nodes (19): pictureSlug(), asAttributes(), convertFroogle(), inShop(), froogleRows(), pickFroogle(), productSheet(), FILES (+11 more)

### Community 47 - "import-run.server.js"
Cohesion: 0.24
Nodes (12): createCollection(), createProduct(), refused(), updateCollection(), updateProduct(), write(), messageFor(), optionKey() (+4 more)

### Community 48 - "spreadsheet.server.js"
Cohesion: 0.13
Nodes (18): CellProblem, cellText(), CHOICE_COLUMNS, COLLECTION_COLUMNS, emptySheets(), GROUP_COLUMNS, normalise(), OPTIONAL_COLUMNS (+10 more)

### Community 49 - "import-run.test.js"
Cohesion: 0.27
Nodes (12): beginRun(), writesAllowed(), addPublishing(), startImport(), begin(), clean(), fakeDatabase(), load() (+4 more)

### Community 50 - "sampleWorkbook"
Cohesion: 0.18
Nodes (11): asValues(), sampleWorkbook(), File Structure, Global Constraints, Option importer, stage 1 (read-only preview) Implementation Plan, Review Focus, Task 1: Read the workbook and make the sample, Task 2: Check and type each row (+3 more)

### Community 51 - "Brands and new products without CFS"
Cohesion: 0.12
Nodes (15): A. Brands, Approaches considered, B. Numbers, Brands and new products without CFS, C. Linking rows, Constraints and risks, D. Flow, Decisions made after approval (2026-12-19) (+7 more)

### Community 52 - "importer.test.js"
Cohesion: 0.23
Nodes (14): checkChoice(), checkGroup(), checkRows(), parseSizePrices(), productId(), rowChecker(), TYPES, isProductKey() (+6 more)

### Community 53 - "ref_node_assert"
Cohesion: 0.10
Nodes (6): shop, noSleep(), write(), texts, naturalGold, FIXTURES

### Community 54 - "Product upload in the app: one Excel file creates products with their options"
Cohesion: 0.18
Nodes (10): Added 16 December 2026: three tabs, export and update, Approaches, Collections for the CFS move, Limits, Not in the first version, Product upload in the app: one Excel file creates products with their options, Rules, The file (+2 more)

### Community 55 - "Urban Deco setup"
Cohesion: 0.17
Nodes (11): 1. Register the app, 2. Database, 3. Render service, 4. Install on Urban Deco, 5. Store data definitions, 6. Matera product, 7. Theme (draft copy), 8. Test before going live (+3 more)

### Community 56 - "picture-check.server.js"
Cohesion: 0.15
Nodes (13): MAX_IDS, checkedUrl(), downloadPicture(), isDrawing(), isPublicAddress(), PRIVATE, inspectUrl(), action() (+5 more)

### Community 57 - "sheetValues"
Cohesion: 0.27
Nodes (10): currentOptionsWorkbook(), londonDate(), parseProductIds(), sheetValues(), loader(), Global Constraints, Option importer stage 2: Download current options. Implementation plan, Review Focus (+2 more)

### Community 58 - "brand-form.jsx"
Cohesion: 0.22
Nodes (13): BrandList(), BrandPage(), CARD, Control(), Field(), HEAD, INPUT, LABEL (+5 more)

### Community 59 - "build.js"
Cohesion: 0.28
Nodes (14): appProblems(), buildFiles(), catalogRows(), cell(), collectionRows(), foldersOf(), groupBy(), limited() (+6 more)

### Community 60 - "size-pictures.test.js"
Cohesion: 0.32
Nodes (4): inspect(), naturalGold, run(), sheet()

### Community 61 - "basket-request.server.js"
Cohesion: 0.23
Nodes (14): add(), changed(), changeQuantity(), handleBasketRequest(), matches(), NOT_FOUND, numericId(), refuse() (+6 more)

### Community 62 - "bulk-section.jsx"
Cohesion: 0.26
Nodes (7): BULK_BATCH, bulkUpload(), importFile(), messages(), Refused, TAB_OF, uploadBatch()

### Community 63 - "app.brands.action.jsx"
Cohesion: 0.23
Nodes (12): parseBrandRows(), BAD_FILE, listShopBrands(), loadCfsBrands(), readBrandFile(), markSynced(), action(), FIELDS (+4 more)

### Community 64 - "catalog.js"
Cohesion: 0.07
Nodes (59): amount(), checkCatalog(), codeMetafield(), collectionInput(), escape(), given(), isHttps(), money() (+51 more)

### Community 65 - "metaobject.server.js"
Cohesion: 0.27
Nodes (9): asText(), FIELD_LIST, FIELDS, hasValue(), refuse(), syncBrand(), TYPE, uploadImage() (+1 more)

### Community 66 - "fields.js"
Cohesion: 0.14
Nodes (17): DISPLAY_IN_OPTIONS, FIELDS, image(), INTERNAL, isEmpty(), number(), SECTIONS, select() (+9 more)

### Community 67 - "Size pictures: keep drawings out of the product gallery"
Cohesion: 0.25
Nodes (7): Approaches considered, Goals, Needs, Not in this step, Size pictures: keep drawings out of the product gallery, The rule, Why

### Community 68 - "react-router"
Cohesion: 0.24
Nodes (6): checkProducts(), adminProductUrl(), loader(), ProductCheck(), react-router@7.18.2, react-router

### Community 69 - "writeWorkbook"
Cohesion: 0.16
Nodes (9): collectionsWorkbook(), newProductWorkbook(), writeWorkbook(), SAMPLES, graphql, loft, naturalGold, OTHER_BED (+1 more)

### Community 70 - "app.import_.history.jsx"
Cohesion: 0.19
Nodes (16): badgeFor(), BADGES, headline(), ResultBadge(), ResultRows(), RunProgress(), titleOf(), LABEL (+8 more)

### Community 71 - "panels.jsx"
Cohesion: 0.35
Nodes (11): CHECK, CollectionExport(), Download(), ExportSection(), FIELD, Field(), LABEL, OptionExport() (+3 more)

### Community 72 - "build-product.test.js"
Cohesion: 0.18
Nodes (6): build(), cfsIdOf(), FIXTURES, naturalGold, rebuild(), SIZES

### Community 73 - "authenticate"
Cohesion: 0.28
Nodes (7): backgroundRunnerFor(), stopRun(), publishChoice(), write(), staffFrom(), action(), action()

### Community 74 - "check-basket.test.js"
Cohesion: 0.18
Nodes (14): checkBasket(), checkLine(), loadProducts(), quantityByVariant(), stockIsLimited(), priceProduct(), selectionRequest(), check() (+6 more)

### Community 75 - "order-status.test.js"
Cohesion: 0.33
Nodes (6): copyStatus(), orderIdOf(), updateOrderStatus(), action(), paidRecord, update()

### Community 76 - "buildProduct"
Cohesion: 0.20
Nodes (14): assignmentsFor(), buildProduct(), checkChoices(), checkGroups(), checkRequiredGroups(), choiceIdFor(), costsFor(), hasCost() (+6 more)

### Community 77 - "quote-fargo.test.js"
Cohesion: 0.25
Nodes (9): cents(), fargo, groups, inGroup(), LIVE_CFS, pick(), priceOf(), quote() (+1 more)

### Community 78 - "save-snapshot.server.js"
Cohesion: 0.36
Nodes (8): removePaidLines(), findAttempt(), isUniqueClash(), saveOrderSnapshot(), TRANSACTION_LIMITS, attemptIdOf(), readOrder(), action()

### Community 79 - "app.orders.$id.jsx"
Cohesion: 0.18
Nodes (24): adminOrderUrl(), dateTime(), discountText(), groupName(), MATCH, matchBadge(), money(), needsAttention() (+16 more)

### Community 80 - "Prepare New Products Implementation Plan"
Cohesion: 0.40
Nodes (4): Decisions to check, Global Constraints, Prepare New Products Implementation Plan, Review Focus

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
Cohesion: 0.18
Nodes (14): findOne(), VARIANTS_BY_SKU_QUERY, loadConfigurableProduct(), parseJson(), readAllChoices(), Task 4: Find the Shopify products, load(), setup() (+6 more)

### Community 86 - "cost-checks.js"
Cohesion: 0.53
Nodes (5): cents(), costWarnings(), PARTS, pounds(), sizesOf()

### Community 87 - "app.import.froogle.jsx"
Cohesion: 0.29
Nodes (9): backupCsv(), cell(), COLUMNS, removeExtras(), download(), RemoveSection(), skuSearch(), action() (+1 more)

### Community 88 - "app.import_.history.jsx"
Cohesion: 0.29
Nodes (8): hasOptionsToRestore(), runView(), startRestore(), withRestorable(), action(), loader(), loader(), Task 7: Import button, progress and history

### Community 89 - "Go-live checklist"
Cohesion: 0.50
Nodes (3): CFS live store, Go-live checklist, Urban Deco, before the theme is published

### Community 90 - "specification.server.js"
Cohesion: 0.38
Nodes (9): buildSnapshot(), configurationOf(), ORDER_QUERY, pairLines(), pennies(), readDiscount(), readLine(), sameAttributes() (+1 more)

### Community 91 - "specification.test.js"
Cohesion: 0.24
Nodes (7): money(), order(), orderLine(), slidestore, slidestoreNotes, twoDrawer, twoDrawerNotes

### Community 92 - "convert-panel.jsx"
Cohesion: 0.22
Nodes (15): BOX, ConvertPanel(), csvCell(), LABEL, readRows(), Result(), save(), saveProblems() (+7 more)

### Community 93 - "checkout-request.test.js"
Cohesion: 0.25
Nodes (4): fakeShopify(), product(), send(), TOKEN

### Community 94 - "save-snapshot.test.js"
Cohesion: 0.32
Nodes (5): clash(), fakeDatabase(), money(), order(), save()

### Community 95 - "quote.server.js"
Cohesion: 0.14
Nodes (24): cheapestSelection(), CHECKED_PRODUCTS_QUERY, checkProduct(), reasonOf(), REASONS, accessoryLimit(), ASSIGNMENT_FIELDS, CHOICE_KINDS (+16 more)

### Community 96 - "bulk-section.jsx"
Cohesion: 0.57
Nodes (6): answer(), apiFor(), BulkSection(), send(), timeLeft(), PublishChoice()

### Community 97 - "quote-ordinary.test.js"
Cohesion: 0.33
Nodes (4): displayOf(), quoteOrdinaryProduct(), quote(), variant

### Community 100 - "same-product.test.js"
Cohesion: 0.50
Nodes (3): cfsIdOf(), FIXTURES, rebuild()

## Knowledge Gaps
- **28 isolated node(s):** `npx`, `@shopify/dev-mcp`, `npx`, `@shopify/dev-mcp`, `Shopify Dev MCP added to template` (+23 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 583 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@shopify/shopify-app-react-router` connect `@shopify/shopify-app-react-router` to `app.import.jsx`, `app.jsx`, `react-router`, `Server Rendering Runtime`, `app.orders.$id.jsx`, `shopify.server.js`, `.graphqlrc.js`, `app.import_.history.jsx`, `devDependencies`, `EncryptedSessionStorage`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `callShopify()` (e.g. with `Task 4: Shopify metaobject and image upload` and `Task 4: Shopify context, reserving IDs, and pictures`) actually correct?**
  _`callShopify()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `npx`, `@shopify/dev-mcp`, `npx` to the rest of the system?**
  _28 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `app.import.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13105413105413105 - nodes in this community are weakly interconnected._
- **Why does `authenticate` connect `shopify.server.js` to `catalog.js`, `app.import.jsx`, `app.jsx`, `react-router`, `writeWorkbook`, `authenticate`, `order-status.test.js`, `callShopify`, `app.orders.$id.jsx`, `save-snapshot.server.js`, `staff.quote.jsx`, `accessories-flow.test.js`, `app.import.froogle.jsx`, `picture-check.server.js`, `sheetValues`, `rules.js`, `app.import_.history.jsx`, `app.brands.action.jsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `prepareImport()` (e.g. with `Task 2: Mark products the sheet does not change` and `Task 3: Check shared options against live products`) actually correct?**
  _`prepareImport()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `Server Rendering Runtime` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._