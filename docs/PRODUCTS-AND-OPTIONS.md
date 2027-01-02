# CFS configurator: products and options

Context for anyone working on product data: the team, the CFS developer, or an AI assistant.
Last updated 16 December 2026.

## What the app is for

Choice Furniture Superstore (CFS) is moving its catalogue to Shopify. Some furniture is sold
with many sizes, colours and add-ons, each with its own price. This is more than Shopify's
product variants can hold well.

The CFS configurator app keeps the sizes as Shopify variants and keeps everything else as its
own option data on the product. It shows the choices on the product page, works out the price
on its server and creates the checkout with that price.

After the move there will be no CFS database. Products and options will then be maintained
only through Shopify and this app.

## How one product is made up

| Part | Where it lives | Notes |
|---|---|---|
| Sizes | Shopify variants, under one option called "Size" | The variant price is the price of the size |
| Colours, handles, lights and other choices | Product metafield `cfs_import.options`, a list of metaobjects | Added to the size price |
| Rules (which groups, required, order) | Product metafield `cfs_import.workflow` | |
| Size cards (size ID, picture, dimensions) | Product metafield `cfs_import.model_cards` | Keyed by variant SKU |
| Staff costs | Product metafield `cfs_import.option_costs` | Never shown to shoppers |

**The rule we follow:** a product has only one Shopify variant option, the size. Colours and
every other option come from the options import, never from Shopify variants.

A product with no option data is an ordinary product and is sold as normal Shopify sells it.

## SKUs link everything

Each size variant needs a SKU in one of these forms:

- `CFS-<product ID>-<size ID>`
- `UD-<product ID>-<size ID>`
- `CFS-TYPE-<product ID>-<size ID>`

Example: `UD-70426-4748451` is size `4748451` of CFS product `70426`. Every size of a product
must follow the pattern, or the import is refused.

## Adding a product

1. **Upload the product to Shopify** with a product CSV: one row for each size, with its SKU
   and price. Keep it as a draft until it is checked.
2. **Upload the options in the app** (Import options) with an Excel file.
3. **Preview.** Nothing changes until you press Import.
4. **Publish** the product to the Online Store.

A made-to-order size should be set to "continue selling when out of stock" with inventory
tracked. A size is on sale when its inventory is tracked and it either has stock or continues
selling. An untracked size cannot be bought on a configurable product.

## The options Excel file

Column headings must match exactly.

### Sheet "Groups": one row for each set of choices

| Column | Meaning |
|---|---|
| CFS product ID | The number in the SKU |
| Group | Name shown to the shopper, such as Colour |
| Display order | 1, 2, 3 on the page |
| Required | Yes or No |
| Choose after | Name of an earlier group, or blank |
| Type | "Choose one" or "Add-on with quantity" |
| Max quantity | Add-ons only, 1 to 99 |

### Sheet "Choices": one row for each choice

| Column | Meaning |
|---|---|
| CFS product ID, Group | Which product and group |
| Choice | Name shown to the shopper |
| Display order | Optional place within the group |
| Price (£) | Extra price; 0 if free |
| Sizes | Size IDs it is offered on, separated by `;`. Blank means every size |
| Size prices | Different prices for some sizes, like `4748458=25.00; 4748459=30.00` |
| CFS choice ID | The CFS ID if there is one; otherwise blank |
| Option code | Optional shared code, such as `FAB-CARLTON-BLACK` |
| Image URL | Swatch picture, starting `https://` |
| Details, Inside colour | Optional text |
| Cost price, Size cost prices, Supplier cost price, Size supplier cost prices | Optional staff costs |

### Sheet "Sizes" (optional): one picture for each size

| Column | Meaning |
|---|---|
| CFS product ID, Size ID | Which size |
| Image URL | Picture link, starting `https://` |
| Show in gallery | Blank to let the app decide, or Yes or No |

### Checks that stop an import

- A required group must offer at least one choice on every size.
- All add-on groups of one product must have the same Max quantity.
- A product can hold at most 250 sizes and 1,024 choices.
- A file can be at most 5 MB, with at most 100 products and 1,000 size pictures.

## Pictures

| Size picture | Size card | Product gallery |
|---|---|---|
| Drawing or cut-out on white | Yes | No |
| Real photo | Yes | Yes |

The app looks at each picture and decides. A picture counts as a drawing when its border is
mostly white, or when at least three corners are white and at least half of the picture is.
A real variant photo taken on white also counts as a drawing, so put Yes in "Show in gallery"
for it. A size that already has a picture in Shopify keeps it.

This rule applies only to the Sizes sheet. Gallery pictures from the product CSV are never
checked or removed.

## Changing and restoring options

- For every product in the file, the options become exactly what the file says. A choice left
  out of the file is removed.
- "Download current options" gives a file in the upload layout, to edit and upload again. It
  does not include the Sizes sheet; size pictures stay as they are.
- Each product is backed up before an import. Import history can restore the options, but it
  does not remove pictures that the import added to the gallery.

## What the shopper sees

1. Picks a size.
2. Picks a colour and any other choices. Only those offered on that size appear.
3. Sees the total: size price, plus choices, plus add-ons times their quantity.
4. Adds to basket. At checkout the app checks the price again and creates a Shopify draft
   order, so a changed price in the browser has no effect.

The product page needs the CFS theme files. They are installed in the theme by hand.

## Moving the CFS catalogue

The older CFS "Froogle" exports hold products and sizes but no wardrobe colours. Three fuller
files were received on 16 December 2026:

| File | Holds |
|---|---|
| `products.csv` | Rauch products: 5,597, of which 4,523 are active |
| `product_attributes.csv` | Sizes and options. `headerTxt` names the option type; a colour row points to its size through `iProAttrParentId`; the choice name is in `vOptions` |
| `accessories.csv` | Add-ons for each size (`iProAttrId`), with group, name, price, picture, dimensions, inside colour and costs |

`product_attributes.csv` also holds other brands. Use only the product IDs in `products.csv`.

## Where things stand

- Live in the app: the options import with Preview, Restore and download; the Sizes picture
  rule; the basket and checkout price check.
- Tried on three Rauch wardrobes in the development store: Rivera (3746), Celle (11539) and
  Zenaya (70426).
- Built: the converter, on the Import page's "Convert from CFS" tab (`app/convert/`). From the
  CFS files and chosen product IDs it makes the collections, products and options files, and
  lists what it cannot convert.
- Built: product upload on the app's Import page. `Products`, `Variants` and `Collections`
  sheets create draft products and unpublished automatic collections (by tag), then set options.
- Built: the Import page has Products, Options and Collections tabs, each with export. Uploading
  an exported file updates text and prices (blank keeps a value, `-` clears it); photos stay.
- Built: bulk upload, on the "Convert from CFS" tab. It converts and imports 20 products at a
  time from the browser, and can be run again safely.
- Built: two kinds of product on conversion. A configurator product (accessories, or a second kind
  of choice in CFS) has its sizes as variants and its choices as options. A normal product has
  colour and size as variants, the other colours listed on its CFS export page included, each
  under its own SKU.
- Built: stock quantities, on the "Stock" tab: export SKUs with their stock at a location, edit,
  preview and import.
- Built: on import, choice and size pictures are copied into Shopify's Files. Products can be
  made active and published from the Import page. Until that copy is made, drawings load from the
  old CFS site and would stop showing if it closed.

## Where to look in the code

| Area | Folder or file |
|---|---|
| Reading and checking the Excel file | `app/import/spreadsheet.server.js`, `check-rows.js`, `build-product.js` |
| Size pictures | `app/import/size-pictures.server.js`, `picture-check.server.js` |
| Writing to Shopify and backups | `app/import/write-product.server.js`, `import-run.server.js` |
| Pricing | `app/pricing/` |
| Checkout | `app/checkout/` |

## Product and variant codes, and other metafields

New products uploaded from the Froogle files carry:

| Field | On | From |
|---|---|---|
| `custom.cfssku` (CFS SKU) | product | Froogle `SKU` |
| `custom.product_code` (Product Code) | product | Froogle `Product Code` |
| `custom.variant_code` (Variant Code) | variant | variant file `var_code`, else the Product Code |

The Shopify export's other `custom.*` columns are copied too. `app/import/metafields.js` holds the
keys and types the app can fill. The Products sheet carries them in `Product code` and `Metafields`
(JSON), and the Variants sheet in `Variant code`. See `TEAM-GUIDE.md` section 2a for the steps.
