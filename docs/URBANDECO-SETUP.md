# Urban Deco setup

How to run the configurator on Urban Deco's store (www.urbandeco.co.uk), starting with one product: the **Matera Italian Wood Grain wardrobe**.

## Background

- CFS and Urban Deco are both on the Shopify **Advanced** plan, not Plus. A custom-distribution app can be installed on only one store, so the existing `cfs-configurator` app cannot go on Urban Deco.
- Urban Deco therefore gets a **second app registration running the same code**, on its own Render service and with its own settings. Nothing in the code changes. A fix pushed to `main` reaches both stores when each service redeploys.
- Every database table is keyed by `shop`, and product data lives in each store's own metafields and metaobjects, so the two stores never see each other's data.
- Theme work happens on an **unpublished copy of Urban Deco's live theme**. The live theme is never edited, and the copy is published only when the store owner decides.

| | CFS | Urban Deco |
|---|---|---|
| App | `cfs-configurator` | `ud-configurator` (new) |
| Config file | `shopify.app.toml` | `shopify.app.urbandeco.toml` (new) |
| Host | `cfsconfigurator.onrender.com` | `udconfigurator.onrender.com` (new, name to suit) |
| Database | existing Supabase project | new Supabase project |
| App proxy | `/apps/cfs` | `/apps/cfs` (kept the same so theme code ports unchanged) |

---

## 1. Register the app

1. In the Dev Dashboard, under the same developer organisation as `cfs-configurator`, create a new app called `ud-configurator`.
2. Set its distribution to **Custom distribution** for Urban Deco's `*.myshopify.com` domain. Keep the install link for step 4.
3. From the repo root:

   ```sh
   npm run config:link
   ```

   Choose the new app and name the file `urbandeco`. This creates `shopify.app.urbandeco.toml`.
4. Edit `shopify.app.urbandeco.toml` so it matches `shopify.app.toml` in everything except the app's own details:
   - `client_id`: the new app's (filled in by the link step)
   - `name = "ud-configurator"`
   - `application_url = "https://udconfigurator.onrender.com"`
   - `[auth] redirect_urls = [ "https://udconfigurator.onrender.com/api/auth" ]`
   - Copy across `[access_scopes]`, `[app_proxy]` (`prefix = "apps"`, `subpath = "cfs"`, `url = "/proxy"`) and every `[[webhooks.subscriptions]]` block, with `api_version = "2026-10"`.
5. Push the config:

   ```sh
   npm run config:use -- urbandeco
   npm run deploy
   npm run config:use -- shopify.app.toml   # switch back so CFS work is not affected
   ```

> Always check which config is active (`npm run config:use`) before running `deploy` or `dev`. Deploying with the wrong file pushes one store's URLs to the other app.

## 2. Database

1. Create a new Supabase project in the **Frankfurt (eu-central-1)** region, next to Render.
2. Note the two connection strings:
   - `DATABASE_URL`: the pooled connection (port 6543, with `?pgbouncer=true`)
   - `DIRECT_URL`: the direct connection (port 5432), used for migrations
3. Nothing else to do. The tables are created by `prisma migrate deploy` the first time Render starts the app.

## 3. Render service

1. New **Web Service** from the same GitHub repo, branch `main`, **Docker** runtime, region **Frankfurt**.
2. Start Command: `npm run docker-start`. This runs the migrations and then starts the app.
3. Plan: a **paid, always-on** instance. On the free plan the service sleeps, and the basket shows a loading message for about 40 seconds after a quiet spell (see PLAN.md, E7d).
4. Environment variables:

   | Name | Value |
   |---|---|
   | `SHOPIFY_API_KEY` | new app's Client ID |
   | `SHOPIFY_API_SECRET` | new app's Client secret |
   | `SHOPIFY_APP_URL` | `https://udconfigurator.onrender.com` |
   | `SCOPES` | same as the toml: `read_products,write_products,read_metaobjects,write_metaobjects,read_inventory,write_draft_orders,read_orders,read_discounts,write_discounts,write_app_proxy,read_publications,write_publications,read_files,write_files,read_locations,write_inventory` |
   | `DATABASE_URL` | from step 2 |
   | `DIRECT_URL` | from step 2 |
   | `SESSION_ENCRYPTION_KEY` | a **new** random value, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
   | `SHOP_CUSTOM_DOMAIN` | `www.urbandeco.co.uk` |
   | `IMPORT_WRITE_SHOPS` | Urban Deco's `xxxx.myshopify.com` domain (leave empty at first to keep Import hidden, see step 6) |
   | `STAFF_API_SECRET` | a **new** random value; only needed if Urban Deco uses the Orders app |
   | `NODE_ENV` | `production` |

   Never reuse CFS's secrets.
5. Deploy, then open `https://udconfigurator.onrender.com`. It should load the app's login page with no errors in the Render log.

## 4. Install on Urban Deco

1. Open the install link from step 1.2, signed in as Urban Deco staff, and approve the permissions.
2. The app should open inside Urban Deco's admin.
3. Check the app proxy: visiting `https://www.urbandeco.co.uk/apps/cfs/quote` should get an answer from the app (an error message about missing input is fine), not a Shopify 404.

## 5. Store data definitions

These must exist on Urban Deco before any import. Copy them exactly from CFS's store (Settings → Custom data) so the types match. The keys the app reads and writes are:

**Metaobject definition `cfs_import_option`**, with fields `cfs_id`, `label`, `group_name`, `source_mappings`, `image_url`, `option_code`. Storefront access must be **on** so the theme can read the choices.

**Product metafield definitions**, namespace `cfs_import`:

| Key | Type | Storefront access |
|---|---|---|
| `options` | List of metaobject references (`cfs_import_option`) | On |
| `workflow` | JSON | On |
| `model_cards` | JSON | On |
| `option_costs` | JSON | **Off**: cost prices are staff-only |

## 6. Matera product

1. Create the product on Urban Deco with one variant per size, each with its price and **stock tracked**. The app refuses a size whose stock is not tracked.

   | Variant | Price | Width |
   |---|---|---|
   | 2 Door Wardrobe | £1,000.99 | 99.6cm |
   | 3 Door Wardrobe | £1,532.29 | 148.5cm |
   | 3 Door 1 Mirror Wardrobe | £1,570.79 | 148.5cm |
   | 4 Door Wardrobe | £1,794.09 | 197.3cm |
   | 4 Door 2 Mirror Wardrobe | £1,863.39 | 197.3cm |
   | 6 Door Wardrobe | £2,587.19 | 295cm |
   | 6 Door 2 Mirror Wardrobe | £2,664.19 | 295cm |

   All variants are D 61.2cm × H 227.5cm. These prices are taken from the CFS page on 1 December 2026; confirm them before going live.
2. Keep the product **unpublished** (or not on the Online Store channel) until the theme is ready.
3. Set `IMPORT_WRITE_SHOPS` on Render (step 3) and redeploy so Import appears.
4. In the app, download the sample spreadsheet from **Import** and fill in the option groups:
   - **Interior Shelf**: choices and prices still to be supplied. Use *Size prices* if the price changes with width.
   - **Interior Chest**: same.
   - **5-Year Protection Cover**: optional group with one £139 choice. Alternatively sell it as an ordinary product.
5. Run **Check**, fix anything it reports, then **Import**. **Products** should list Matera as ready with a "From" price.

See `docs/option-import-guide.pdf` for the spreadsheet columns.

## 7. Theme (draft copy)

1. Online Store → Themes → live theme → **Duplicate**. Rename the copy to `Configurator – draft`. Do **not** publish it.
2. Port the CFS theme changes into the copy:
   - `snippets/cfs-import-options.liquid`: the option picker on the product page
   - Product page: price from `/apps/cfs/quote`; Add to Cart blocked until all required options are chosen; Add to Cart saves to `/apps/cfs/basket`
   - Product cards and quick add: link to the product page for configured products instead of adding to cart
   - Cart drawer and basket page: read the app basket, show configured and ordinary items together with one total, and use the app's Checkout (`/apps/cfs/checkout`)
   - The retry message while the app wakes up ("Loading your basket…")
3. If Urban Deco's theme is a different theme from CFS's (Dwell), the product page and cart drawer markup will differ, so this is a port rather than a copy. Note the theme name and version here: `________`.
4. Preview the draft theme with the theme preview link only.

## 8. Test before going live

On the draft theme preview:

- [ ] Each of the 7 sizes shows the right price, and each shelf/chest/cover choice adds the right amount
- [ ] Add to Cart stays blocked until every required option is picked
- [ ] The basket shows the options, quantity and total; quantity change and remove work
- [ ] An ordinary Urban Deco product and the wardrobe check out together
- [ ] A test order is paid: the options appear on the order lines, the app's **Orders** page shows the record as matched, stock goes down and both baskets are empty afterwards
- [ ] Shipping and VAT are correct on the order (never proven on the CFS dev store)
- [ ] A discount code (e.g. a sale code) applies correctly at checkout
- [ ] Checked on a real phone

Then refund or cancel the test order and have the store owner publish the theme.

## Open questions

1. **Interior Shelf and Interior Chest**: the choices and their prices, and whether the prices change with width.
2. **Measurements**: the CFS page says the wardrobe is made to order from customer measurements. Taking measurements on the order needs a new input in the app. If staff collect them after the order, nothing changes.
3. **Protection cover**: an option group on the wardrobe, or a separate ordinary product?
4. **Orders app**: will Urban Deco staff use it? If not, `STAFF_API_SECRET` can be left unset.
5. **Theme**: which theme and version Urban Deco runs (step 7.3).
