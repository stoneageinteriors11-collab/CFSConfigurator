# New products from the Froogle files

Status: approved 2027-01-02.

## Intent

A staff member can put a brand's new normal products into the shop from the files they have,
without building or splitting Excel files.

## Files the staff member adds

| File | What the app takes from it |
|---|---|
| Froogle product file | Product list, cost price, SKU, Product Code |
| Froogle variant file | Sizes, and each size's code (`var_code`) |
| Shopify export | Title, description, brand, type, tags, price, crossed-out price, barcode, weight, SEO, collection, `custom.*` metafields |
| Gallery file | Main picture, then gallery pictures 1 to 19, matched by `iProductId` |

The gallery file covers all brands. The browser sends only the rows of the chosen products.
If a product has no gallery row, the export's pictures are used.

**Changed 2027-01-02:** staff need either the Shopify export or the Froogle files, not both, plus
the gallery file. One file box takes them all and knows each by its columns. The export alone has no
cost price. The Froogle files alone upload Active products and fill no SEO text.

## What the screen does

A section "New products from Froogle files" on the Convert from CFS tab: four file boxes, an
optional box of product IDs (for a trial run; empty means all), publish choice, confirmation
tick, and **Convert and upload**. It reuses the existing bulk upload: 20 products at a time,
progress, stop, list of problems, safe to run again.

Order: collections (from the export's mapped range), then products as drafts.

## Rules

- Scope is the products in the Shopify export (433 Maze Rattan, all Active). The 254 Inactive
  products have no export rows and are not uploaded.
- Variant SKU comes from the export (`UD-<product ID>`, or `UD-<product ID>-<size ID>`).
- Codes:

| Metafield | On | Value |
|---|---|---|
| `custom.product_code` ("Product Code") | product | Froogle `Product Code` |
| `custom.variant_code` ("Variant Code") | variant | size's `var_code`; for a one-size product, the Product Code |
| `custom.cfssku` ("CFS SKU") | product | Froogle `SKU` (`CFSMR-111`) |

  These are the names the live Urban Deco store uses. The app creates any of the three
  definitions that the target store lacks. Variant Code is readable by the storefront, as live.
- Stock: `IN STOCK` products can be sold past zero. `OUT OF STOCK` products cannot be bought.
  This replaces the export's `deny` on every variant. No quantities are set.
- A product listed under more than one heading in the variant file is created with its sizes,
  and listed as needing the existing "Options for products already in the shop" step.
- A product already in the shop is updated as a Products upload does today; photos are left.
- A picture link that does not load is skipped and reported, not a reason to fail the product.

## Also copied

The export's other filled `custom.*` product metafields (46 columns are filled for Maze Rattan,
such as dimensions, bullet points and delivery details), so new products match live ones.
Definitions the store lacks are created with the live store's type. Not copied: `shopify.*`
category fields, Google fields, and fields that point to other products.

## Not included

- The 254 Inactive products.
- Stock quantities (Stock tab, as now).
- Changes to the New products tab.

## Approaches

1. **Upload straight from the app (chosen).** One button, no file handling. More to build.
2. **Download Excel files.** Less to build, but staff upload six or more files by hand.
3. **Extend the New products tab.** Rejected: it gives new IDs and SKUs, and these have them.

## Left to the builder

Module layout, how metafields travel through the existing product import, tests.
