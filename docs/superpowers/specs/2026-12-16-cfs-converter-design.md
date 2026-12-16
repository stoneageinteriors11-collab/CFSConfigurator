# CFS converter: turn the CFS export files into upload files

Status: built 16 December 2026.

## Why
There are 4,523 active Rauch products. About 3,100 have options. They cannot be prepared by
hand, and after the move there is no CFS database to read again.

## Goals
- From the CFS files, write the product CSVs and option workbooks the store and app already accept.
- Never guess. A product the rules do not cover is left out and listed with the reason.
- Repeatable: the same input gives the same output, so it can be run again after a fix.
- Not a goal: writing to Shopify, or other brands.

## Approaches
1. **A script run on this computer (chosen).** Writes files that are reviewed, then imported
   through the app's Preview. The attribute file is 260 MB, and the job is done once.
2. Upload the CFS files into the app. Large one-off code in the live app, over its 5 MB limit.
3. Write straight to Shopify. Fast, but skips review and the app's Preview and backup.

## Input
| File | Used for |
|---|---|
| `products.csv 2/products.csv` | Which products are active |
| `products.csv 2/product_attributes.csv` | Sizes and options |
| `products.csv 2/accessories.csv` | Add-ons, inside colour, pictures |
| `6_Froogle_Variant_1797402142.csv` | Sale price |
| `shopify_export-rauch-6-1797402723.csv` | Titles, descriptions, photos, tags (all 4,523 are in it) |

## The main rule: what becomes the Shopify variant
Each product has one variant option. It is the group whose rows carry the full price.

| Product shape | Variant | Options |
|---|---|---|
| Select Option (1,320) | the option rows | colours and others, if any |
| Select Height with Top Unit, Passepartout or Cornice | Height | the other groups |
| Handle and Legs, Handle and Passepartout, Handle only | Handle (the priced group) | the other groups |
| Passepartout only | with or without Passepartout | none |
| Accessories only | each item | none |

- A name ending "- Height : 210cm" or "- Length : 190cm" is one choice offered on that size,
  so the endings are folded into one choice with a price for each size.
- A group where the converter cannot tell the full price from an extra price fails the product.
- Every group on the product is required, as on the old site, which offers a "Without ..."
  or "Standard" choice. Accessories are optional.
- Pictures of a handle or passepartout variant go on its card only, never in the gallery.

## Prices
A setting on each run:

| Setting | Variant price | Compare at price | Choice and accessory price |
|---|---|---|---|
| sale | sale price | regular price | sale price |
| regular | regular price | blank | regular price |

The sale factor is read per product. A product with mixed factors fails.

## Pictures
- Size drawings go on the Sizes sheet, so the app keeps them out of the gallery.
- Gallery photos stay as in the Shopify export. Drawings listed there as variant pictures are removed.
- Accessory picture: `accessories_images/1_<accessImg>`.
- Colour swatch address: confirmed on the old site while building, then every link is checked.

## Which products
A run converts only the product IDs it is given. The whole catalogue is converted only when asked
for by name, and even then only files are written. In the development store, testing uses about
five products, one of each shape, as drafts.

## Output
- `products-NNN.csv` and `options-NNN.xlsx`, matched by number, each within the app's limits
  (100 products, 1,000 size pictures, 5 MB).
- `problems.csv`: every product left out, and why. Products over 250 sizes go here.
- `summary.txt`: counts for each product shape.
- Products are written as drafts.

## How we know it is right
- Rivera, Celle and Zenaya must come out equal to the files already imported and checked.
- One product of each shape is imported in the development store and compared with the old site
  (price, choices, pictures) before any full run.
- Every option workbook passes the app's own row and product checks before it is written.

## Open points
- Staff cost columns: left blank until CFS says which cost fields to use.
- Importing means about 35 or more pairs of files, one pair at a time. If that is too slow,
  a bulk import in the app is a later step.
- Accessory quantity limit is 5, as seen on the old site.

## Needs
Code goes in `tools/cfs-converter/` with tests. It reuses the app's workbook writer and checks.
No new libraries and no new Shopify permission.
