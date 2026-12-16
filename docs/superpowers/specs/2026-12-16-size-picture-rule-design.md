# Size pictures: keep drawings out of the product gallery

## Why
Size drawings added as Shopify variant images show in the product gallery. The old CFS site
shows them only in the size popup. The catalogue is too large to sort pictures by hand.

## The rule
| Size picture | Size card | Product gallery |
|---|---|---|
| White border (drawing or cut-out) | yes | no |
| Anything else (real photo) | yes | yes |

The test is the one already used in variant-sync-tool (`edgeWhiteness`): the share of the
picture's border that is near-white (all channels >= 235, channel spread <= 18). At 0.75 or
more the picture is a drawing.

CFS size drawings are often cropped so tightly that the furniture reaches the edges, and the
border test alone missed most of them (2 of 14 on Zenaya). So a picture with at least three
corners white and at least half of it white is a drawing too (a dimension line often fills one). The rule judges size pictures only: most
Rauch gallery photos are also on white, and they are never checked or removed.

## Goals
- The options workbook takes an optional third sheet, "Sizes": CFS product ID, Size ID,
  Image URL, and an optional "Show in gallery" (Yes/No) that overrides the rule.
- Preview shows each decision before anything changes.
- A drawing is stored on the size card only (`cfs_import.model_cards[sku].image`).
- A real photo becomes the size's variant image.
- A workbook without the sheet behaves as it does today.
- A picture that cannot be downloaded or read is a row error, never a guess.

## Not in this step
- Copying drawings into Shopify Files (needs the new `write_files` permission). Until then the
  card shows the picture from its link, which must be moved before the old site closes.
- Removing drawings already added to a product (Zenaya). Done by hand, once.
- The converter and full product upload.

## Approaches considered
1. Rule in the app (chosen): one rule for the move and for daily uploads.
2. Rule in a converter script: less app work, but daily uploads would not get it.
3. Hide drawings in the theme: they would still sit in the product's images and feeds.

## Needs
`sharp` to read pictures (the library variant-sync-tool uses). Downloads are https only,
with a size limit and a time limit, and private network addresses are refused.
