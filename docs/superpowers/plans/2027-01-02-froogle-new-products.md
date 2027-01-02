# New products from the Froogle files: implementation plan

**Spec:** `docs/superpowers/specs/2027-01-02-froogle-new-products-design.md`

**Goal:** staff add four files and the app uploads a brand's normal products with codes and metafields.

**Approach:** a new converter makes the same collections and products workbooks the bulk upload
already sends. The Products sheet gains `Product code` and `Metafields` (JSON), Variants gains
`Variant code`. Executed in the session, tests first, no commits (the user commits).

## Tasks

1. `app/import/metafields.js`: the metafield table (key, name, type), value cleaning per type, and
   creating missing definitions. Test: `test/import/metafields.test.js`.
2. `spreadsheet.server.js`, `catalog.js`: the three new columns, written on a new product and its
   variants. Test: `test/import/catalog.test.js`.
3. `update.js`, `details.server.js`: a product already in the shop gets changed or missing codes
   and metafields. Test: `test/import/metafields.test.js`.
4. `app/convert/new-products.js`: the four files to workbooks. Test: `test/converter/new-products.test.js`.
5. Route `app.import.froogle-new.jsx`, section `new-products-section.jsx`, warnings in the bulk
   upload. Test: `test/converter/bulk.test.js`.
6. `docs/TEAM-GUIDE.md`, `docs/PRODUCTS-AND-OPTIONS.md`: how to use it, and the metafields.

## Review focus

- A value the metafield type refuses must be dropped and reported, not fail the product.
- A picture link that does not load must not fail the product.
- A size with no name in the variant file must be reported.
- Running the same files twice must change nothing.
- A store where a definition already exists must not error.

## Metafields filled (46, filled in the Maze Rattan export)

All in namespace `custom`. From the Froogle file: `cfssku` (`SKU`), `product_code` (`Product Code`).
On variants: `variant_code` (the size's `var_code`, or the Product Code).

From the export: `assembly`, `assembly_required`, `bulletpoint1`, `bulletpoint2`, `bulletpoint3`,
`bulletpoint4`, `bulletpoint6`, `color`, `color_group`, `condition`, `depth_1`, `dimension_1`,
`display_order`, `duedate`, `features`, `filt_color`, `filter_material_finish`, `finish`,
`finish0`, `height`, `height_1`, `inoutstock`, `iproductid`, `material`, `material0`, `material2`,
`on_water_stock`, `runners`, `seat`, `seat_type`, `seatheight`, `seatingdepth`, `shape`,
`stock_status`, `style`, `swatchstyle`, `type`, `vnotificationtitle`, `volume`, `volume_cbm`,
`weightval`, `width`, `width_1`, `withbench`.

Another brand's export may fill other `custom.*` columns the live store defines; those are copied
too. A column the table does not know is left out and reported.
