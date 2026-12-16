# Product upload in the app: one Excel file creates products with their options

Status: approved 16 December 2026, being built.

## Why
After the move there is no CFS system. The team needs one place to add a product, instead of a
product CSV in Shopify followed by an options file in the app.

## What the team does
Fills one Excel file, uploads it on the existing Import page, reads the preview and presses
Import. New products are created as drafts, with options, accessories and size pictures.

## The file
The three sheets used today (Groups, Choices, Sizes) stay as they are. Three are added.

**Products**, one row for each product:

| Column | Needed | Notes |
|---|---|---|
| Product ID | yes | A number. It goes into every SKU. New products start at 900000000 so they never meet a CFS ID |
| Title | yes | |
| Description | no | Plain text; a blank line starts a new paragraph |
| Brand, Product type, Tags | no | Tags separated by `;` |
| Option name | no | Size unless filled in, for example Handle |
| Photo links | no | `https://` links separated by `;`, first is the main photo |
| SEO title, SEO description | no | |
| Collections | no | Collection names separated by `;` |

**Variants**, one row for each size:

| Column | Needed | Notes |
|---|---|---|
| Product ID | yes | |
| Size ID | yes | A number, unique in the product; 1, 2, 3 is enough for new products |
| Name | yes | What the shopper sees |
| Price | yes | |
| Compare at price, Cost price, Barcode, Weight (kg) | no | |
| Made to order | no | Yes unless filled in: the size can be bought with no stock |

The app builds the SKU as `UD-<Product ID>-<Size ID>`.

**Collections**, one row for each new collection:

| Column | Needed | Notes |
|---|---|---|
| Name | yes | For example Rauch Aditio Box |
| Tag | no | The name unless filled in |
| Description | no | |
| Picture link | no | |
| SEO title, SEO description | no | |

Collections are automatic (Shopify smart collections): every product with the tag is in it. The
app adds the tag to each product that names the collection. A collection with no products in the
file can be created on its own.

A product with no rows in Groups and Choices is an ordinary product.

## Rules
- Creates only. If the Product ID already has a product in the shop, its details, variants and
  photos are not touched; only its options and size pictures update, as today.
- Preview checks the whole file, including every photo link, before anything is created.
- Each product is created in one step (Shopify `productSet`). If its options then fail, the
  draft stays and uploading the file again finishes it.
- Drafts only. New collections are not published. The team publishes both in Shopify.
- A collection that already exists under that name is left as it is. An existing automatic
  collection takes the product by its tag; an existing manual one has the product added.
- A name in a product's Collections column must be in the Collections sheet or already in the shop.
- A file with no Products sheet behaves exactly as today.

## Approaches
1. **One workbook on the Import page (chosen).** One thing to learn, and the existing preview,
   history and checks apply.
2. A form in the app for one product at a time. Easier for a single item, far slower for many.
3. Keep Shopify's product CSV and add only checks. No work, but two uploads and easy mistakes.

## Not in the first version
- Changing details or prices of existing products (Shopify admin does this).
- Editing or deleting existing collections.
- Category and custom product metafields such as assembly details.
- Stock quantities and publishing.
- Uploading photo files; links only.

## Added 16 December 2026: three tabs, export and update
The Import page has Products, Options and Collections tabs; each reads only its own sheets and has
its own sample and export. This replaces "Creates only" above for text and prices:

- A product already in the shop: changed title, description, brand, type, tags, SEO text, option
  and size names, prices, cost, barcode, weight and made to order are updated. Photos are not, and
  no size is added or removed.
- A collection already in the shop: description and SEO text are updated.
- A blank cell leaves a value as it is; `-` clears it.
- Exports give 100 products or collections a file, products filtered by IDs, brand, type or
  collection. Products without SKUs like `UD-<product ID>-<size ID>` are left out and named.
- Updates have no Restore button: export before updating.

## Limits
100 products and 5 MB per file. No new Shopify permission.

## Collections for the CFS move
The converter will also write the Collections sheet from the CFS ranges export. All 86 ranges used
by the Rauch products are in that file by the same name, with a picture at
`https://images.choicefurnituresuperstore.co.uk/images/6/3-<vImage>`. Name and tag are the
`vTitle` value as it is, brand name included (Rauch Aditio Box). CFS text that
mentions CFS is not copied.
