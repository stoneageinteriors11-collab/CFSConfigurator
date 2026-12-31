# Go-live checklist

Written 31 December 2026.

## CFS live store

- [ ] **Decide how the app reaches the CFS live store.** The store will not be in the Urban Deco UK organization. `cfs-configurator` belongs to that organization, so it cannot be installed there as it is.
  - Option 1 (suggested): register a second app in the CFS store's own organization. Same code, its own `shopify.app.<name>.toml`, keys and Render service. `URBANDECO-SETUP.md` steps 1 to 4 show the shape of this, but choose the CFS store's organization and skip custom distribution.
  - Option 2: ask Shopify Support, before the store is opened, whether it can be placed in the Urban Deco UK organization. Not confirmed that this is possible.
- [ ] Make the same decision for `cfs-order-status-panel`, which has the same limit.
- [ ] Create the metafield and metaobject definitions on the CFS store.
- [ ] Port the theme changes to the CFS live theme.

## Urban Deco, before the theme is published

- [ ] Paid test order checked: options on the order, stock, shipping, VAT, discount code (BOX15 or the current one).
- [ ] Add-on variants removed from each real product, after checking the Google feed and stock system.
- [ ] Trial copies of products deleted or archived.
- [ ] Draft theme brought up to date with the live theme of that day, then published by the store owner.
- [ ] Render on a paid plan that does not sleep.
- [ ] Database backups on.
