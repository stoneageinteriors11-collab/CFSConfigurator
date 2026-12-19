# Brands and new products without CFS

## Why

After go-live CFS stops, so staff can no longer make brands or products there. The app must give
staff the same steps they use today, in the same layout, with the same files.

## Today in CFS (what staff do)

1. **Add Brand.** The Brand ID is the highest brand ID plus 1 (the brands export ends at 384, so the next is 385).
2. **Product file.** One row per product with `iBrand Id`, `RangeID`, name, price, and a SKU the staff type (`CFSMALIVING-001`). There is no Product ID column. `Product Code` may be empty.
3. CFS generates the Product ID. Staff download the Froogle file to read the IDs.
4. **Variant file** (sizes, step 1), **Type 2 file** (steps 2 and 3, such as ottoman and fabric) and **Gallery file** carry `iProduct Id`. Staff copy the numbers in by hand.
5. Type 2 rows point at their size row with `iProAttrParentId`, a CFS-generated number. Staff must download again to get it.

## Goals

- Same Add Brand page layout as CFS.
- Staff upload the same four files, with no copying of generated numbers.
- Product IDs and SKUs never repeat.

## Non-goals

- "Update Products" and "Update Supplier Price" on the brand page do nothing for now.
- No brand-level pricing or supplier-discount logic.
- No change to how existing products are updated.

## Approaches considered

1. **Assign numbers at import time.** Simple, but uploading the same file twice makes duplicates, and staff can't check the numbers first.
2. **Prepare, then import (chosen).** The app fills in every number, returns the files, and imports from them. Files that already hold numbers only update.
3. **Keep CFS's two-round flow.** No new learning for staff, but it keeps the copying that causes mistakes.

## Design

### A. Brands
- A **Brands** page, laid out like the CFS Add Brand page (11 sections).
- **Brand ID** is the highest existing plus 1. It starts from the CFS brands export (175 brands, last ID 384).
- Shopper-facing fields (name, logo, banners, descriptions, delivery time, SEO) go in a Shopify metaobject so the theme can use them.
- Internal fields (discounts, payment terms, credit, supplier contact, VAT) stay in the app's own database, visible to staff only.
- The brand name becomes the product vendor.

### B. Numbers
- **Product ID** = highest in the whole shop plus 1. The counter starts from the highest ID in the CFS products file and is kept in the shop, so two people never get the same number.
- **Product SKU** is typed by staff. If it is blank, the app makes `CFS<BRAND>-0001`: the brand name in capitals with spaces removed, counted per brand from the brand's highest existing SKU. A typed SKU is checked for duplicates.
- **Variant SKU** = the product SKU plus `-0001`, `-0002` and so on, in size order (`CFSTEST-0001-0001`).
- **Product Code** is optional and kept on the product when given.

### C. Linking rows
- Variant, Type 2 and Gallery rows name their product by **Product ID or SKU**. Either works. Product Code is not needed.
- **Type 2 rows** name the size they hang under by its **size name** (unique within a product). One row can list several sizes, as "without Ottoman" does. This replaces `iProAttrParentId`.
- Title rows (a product name with an empty ID) are ignored. They are only there to make the sheet readable.
- A row that names no product, a SKU used twice, or a size name that isn't found stops the preview with a clear message.

### D. Flow
1. Staff open **Import, New products** and choose the files.
2. **Prepare** checks everything, shows what will be made, and reserves the IDs.
3. The app gives back the same files with Product IDs, SKUs and variant SKUs filled in.
4. **Import** makes the products. Uploading the filled files again updates them and makes no duplicates.
5. Colours of one another can be linked in the same step, using the existing Link colours logic.

## Constraints and risks

- Metaobjects need new app permissions, so the store owner must approve them again after deploy.
- A database change is needed for the internal brand fields.
- Nothing in the new import is tested against real Shopify yet. Test on the dev store first.
- The highest real Product ID must come from the CFS products file, because the dev store holds only part of the catalogue.

## Order of work

1. Brands page and brand ID.
2. Prepare step with Product ID and SKU numbering for the Product and Variant files.
3. Type 2 and Gallery files.
4. Colour links in the same upload.

## Replaced

The "New product IDs" box built earlier (IDs from 2,000,001) is removed once step 2 exists.

## Decisions made after approval (2026-12-19)

- **Brands come from Shopify.** The list is the vendors plus `cfs_brand` entries (which carry the CFS Brand ID). The existing 175 CFS brands were loaded once from the brands export. The type `cfs_brand` is made by hand in Shopify admin, so `cfs-order-status-panel` can read it. The app only writes entries and does not read the definition.
- **Highest CFS IDs** (from the CFS data on 2026-12-17): last Brand ID 384, last Product ID 1,286,134. New Product IDs start at 1,286,135.
- **Pictures (option A, with B as fallback).** Staff drag picture files into a Pictures box in the app (the browser sends them straight to Shopify Files, keeping the exact file name), or into Shopify's own Files page. Picture file names are unique across products (checked in the BedFrames files). A batch can hold thousands of pictures, so uploads are chunked and show progress. Prepare looks each name up in Shopify Files and reports the missing ones.
- **Plans:** plan 2 is Prepare for the Product, Variant and Gallery files and the pictures. Plan 3 is the Type 2 file and colour links.
