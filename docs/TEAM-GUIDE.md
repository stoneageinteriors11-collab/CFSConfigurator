# Uploading products: team guide

Everything is done in the app, on the **Import** page. It has five tabs:
**Products, Options, Collections, Stock, Convert from CFS.**

Nothing changes in the shop until you press **Import**. Always press **Preview** first.

## 1. Which kind of product is it?

| Kind | What it is | Example |
|---|---|---|
| **Normal product** | Sizes and colours only. The shopper picks a size and a colour, nothing more. | Milan Dining Table |
| **Configurator product** | The shopper also picks extras: handle, legs, top unit, passepartout, lighting, accessories. | Celle wardrobe with a top unit |

Rule: if the product has **accessories** or **more than one kind of choice**, it is a configurator
product. Otherwise it is normal.

## 2. While the CFS files still exist: Convert from CFS

This is the easiest way. It works out the kind for you, so you can give it a mixed list.

1. Open the **Convert from CFS** tab.
2. Choose the files, one in each box: `products.csv`, `product_attributes.csv`, `accessories.csv`,
   the Froogle variant file, the Shopify product export, and (if you have it) the ranges export.
3. Type the product IDs, separated by commas. Give **every colour of a product** (for example the
   White and the Dark Grey wardrobe), because each colour has its own page.
4. Choose how prices show: **sale price with the full price crossed out**, or **full price only**.
5. Under **Upload straight to the shop**: tick **Make the products active**, tick the sales
   channels, tick the confirmation box, then press **Convert and upload**.
6. Keep the page open and the computer awake. The line under the button shows the step and how many
   products are done.
7. If it stops, press the button again. What is already in the shop is skipped.
8. The box shows how many were uploaded and how many need a look. **Download the full list** gives
   the reasons.

If you would rather check first, press **Convert** instead. It makes upload files (numbered 1, 2, 3)
and changes nothing. Upload them on the tabs in that order.

## 2a. Upload new products

Use this for a brand's normal products that are **not in the shop yet**.

1. Open the **Convert from CFS** tab. Find **Upload new products**.
2. Press **Choose files** and select them all in one go. Use either set, plus the gallery file:
   - the **Shopify product export**, or
   - the **Froogle product file** and **Froogle variant file**.
   The app recognises each file and ticks it. Giving both sets fills the most.
3. To try a few first, type their product IDs. Leave the box empty for all.
4. Under **Upload straight to the shop**, tick the confirmation box and press **Convert and upload**.
   Leave **Make the products active** unticked to keep them as drafts.
5. Keep the page open. Read **Check these** and **Download the full list** when it ends.
6. If it stops, press the button again. Nothing is made twice.

| You give | What is different |
|---|---|
| Shopify export only | No cost price. |
| Froogle files only | Active products only (type the ID for an inactive one). No SEO text, and fewer metafields. |
| Both | Everything above is filled. |

A size marked IN STOCK can be sold past zero; a product out of stock cannot be bought. Add quantities
on the **Stock** tab. A product listed as having other choices also needs **Options for products already
in the shop**.

### Fields the app fills

The app creates any field the store does not have. All are product metafields in `custom`, except
`variant_code`, which is on each variant.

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

## 3. When there are no CFS files: Excel files

Make an Excel file (.xlsx) and upload it on its tab. **Download a sample** or **export a product of the
same kind** and copy its layout. Leave a cell blank to keep the value as it is. Write `-` to clear it.

Upload in this order: **Collections, then Products, then Options.**

### Normal product: one file, two sheets, on the Products tab

**Products sheet**, one row per product:

| Column | Notes |
|---|---|
| Product ID | A number nobody else has used. It becomes part of the SKU. Leave it empty on the **New products** tab; the app gives it (section 4). |
| Title | Required |
| Description, Brand, Product type, Tags | Brand fills the brand list. Separate tags with `;` |
| Option name | `Size` for sizes only. `Color; Size` for colours and sizes. |
| Photo links | Pictures, separated by `;`. The first is the main picture. |
| Collections | The range name, exactly as it is written in Collections |
| SEO title, SEO description | Optional |

**Variants sheet**, one row per size (or per colour and size):

| Column | Notes |
|---|---|
| Product ID | The same as on the Products sheet |
| Size ID | 1, 2, 3 ... one for each row of the product |
| Name | The size, such as `160cm`. For colour and size write `White / 160cm`. |
| Price | Required, for example `589.99` |
| Compare at price | The full price, if it shows crossed out |
| Made to order | `Yes` means it can be bought with no stock |
| Picture link | The picture for this variant |
| SKU | Only for a colour that is another product (see below) |

**Other colours are other products.** On the Milan table, White, Grey and Beige are three products.
Each product's page lists all three colours. Do not type those rows by hand. Use **Link colours**
(section 4).

### Configurator product: the Products file as above, plus an Options file

Upload the Products file first (Option name `Size`, one row per size). Then upload an **Options**
file on the Options tab:

| Sheet | One row per | What it holds |
|---|---|---|
| Groups | Group of choices | Group name, **Required**, **Type** (`Choose one` or `Add-on with quantity`), **Display order** |
| Choices | Choice | Group, choice name, **Price (£)**, **Sizes** it is offered on, **Size prices**, **Image URL** |
| Sizes (optional) | Size | A picture for each size, and **Show in gallery** |

Notes:

- Prices on a choice are **extra** to the size price. Free choices have `0`.
- A choice offered only on some sizes lists them in **Sizes**.
- A mixed Products file is fine: normal and configurator products can share it. Only the
  configurator products have rows in the Options file.

### Collections

On the **Collections** tab, one row per range, with the name, description and a picture link. The
name is the one CFS uses for the range. The app makes it an automatic collection: every product
tagged with that name joins it, so put the name in the product's **Collections** column.

## 4. New products tab, and linking colours

**New products tab.** This is the same as uploading to CFS, without the copying:

1. Brand first. On the **Brands** page, check the brand is there (its Brand ID is in the list).
   For a new brand press **Add Brand**.
2. **Pictures.** Drag the picture files into the Pictures box. They keep their file names.
   Thousands at once are fine, and pictures already in Shopify are skipped.
3. Choose the **Product file**, the **Variant file** and the **Gallery file**, with the brand's `iBrand Id`.
   Leave Product ID empty. Type a SKU, or leave it empty. Under each product's title row, list its sizes.
4. Press **Prepare**. The app gives every product its Product ID (after the last one) and its SKU
   (`CFS<BRAND>-0001`), and every size its own SKU (`…-0001-0001`). It lists which sizes go with which product:
   read that list. It also names any picture it cannot find.
5. **Ottoman, fabric and other choices (Type 2 file).** Choose it as well if the products have them. Under
   each product's title row, give every choice its **Option**, **Price**, **headerTxt** (the group, such as
   Select Ottoman) and **steps** (2 for the first group, 3 for the next). In **iProAttrParentId** list the sizes the
   choice is for, either by size name (`Double`) or by the number in the filled Variant file's `iProAttrId` column,
   separated by commas. Leave it empty for all sizes. A choice that costs different amounts on different sizes
   gets one row per size, with the same name.
6. When there are no problems, press **Import**. The products are made as drafts. You can also download
   the three files with all the numbers filled in. If there was a Type 2 file, press **Import choices** once
   the products have finished importing.

Prepare the same files again later and no number changes, so nothing is made twice.

**Link colours.** For products that are colours of one another:

1. Make and upload each colour as its own product first (sections 3).
2. Under **Link colours**, type each Product ID and its colour, like `1286135=White, 1286136=Grey`.
3. Press **Download the colours file**.
4. Upload that file on the Products tab, **Preview**, then **Import**.

Every colour page now lists all the colours. Each page's own colour comes first, and each colour keeps
its own price, picture and SKU. Run it again later to add another colour.

## 5. Changing products already in the shop

1. On the Products, Options or Collections tab, choose the brand, then **Download**.
2. Change what you need. Do not change the Product ID or the Size ID.
3. Upload the same file, **Preview** and **Import**.

An upload updates prices and text. It also **adds** a new size or colour, and a new option if the file
needs one. It **never deletes** anything: remove a variant in Shopify.

## 6. Stock

On the **Stock** tab:

1. Choose the **location**.
2. Either upload a CFS stock file (the product stock file, or the variant stock file), or press
   **Download stock** for a brand, type the new numbers in **Stock** and upload that file.
3. **Preview** shows each old and new number. A blank cell leaves a value as it is.
4. Press **Import**.

A size with 0 stock can still be bought if it is made to order.

## 7. After an upload

- Open a few products on the storefront. Check the pictures, sizes, colours, extras and the price.
- Place one test order for a configurator product with extras.
- **Not ready to sell** next to a product in the results means something is missing. Open it, read the
  reason and fix the file.
- Pictures with a white background and a size drawing are kept out of the picture gallery by the app.

## 8. Common messages

| Message | What to do |
|---|---|
| *Product ... is not on the Products sheet* | The Variants sheet names a Product ID that is not on the Products sheet. |
| *The name ... is listed twice* | Two variants of one product have the same name. Rename one. |
| *needs a value for each of Color and Size* | The Name has to be `Colour / Size` when Option name is `Color; Size`. |
| *Another import is running* | Wait a minute and press again. One import runs at a time. |
| *has no page of its own in the Shopify export* | Convert from CFS only: the product has no page in the Shopify export. |
