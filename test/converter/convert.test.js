import assert from "node:assert/strict";
import { test } from "node:test";
import { convertProduct, pictureSlug } from "../../app/convert/convert.js";

const row = (id, header, name, price, extra = {}) => ({
  iProAttrId: id,
  headerTxt: header,
  vOptions: name,
  fPrice: price,
  iProAttrParentId: "0",
  steps: "1",
  iDispOrder: id,
  iDimensions: "",
  ...extra,
});
const sale = (price) => ({ Price: price, DiscPrice: String(Number(price) * 0.77) });
const convert = (attrs, { accessories = [], prices = [sale("100.00")], mode = "sale" } = {}) =>
  convertProduct({ id: "9", attrs, accessories, prices, mode });

test("sizes become the variant, with sale price and the regular price to compare", () => {
  const out = convert([row("1", "Select Option", "A : 2 Door", "249.99", { iDimensions: "W 47cm x H 212cm x D 56cm" })], {
    prices: [sale("249.99")],
  });
  assert.deepEqual(out.problems, []);
  assert.equal(out.optionName, "Size");
  assert.deepEqual(out.variants, [{ id: "1", name: "A : 2 Door", label: "A : 2 Door (W47 x H212 cm)", price: "192.49", compareAt: "249.99" }]);
  assert.deepEqual(out.groups, []);
});

test("regular mode keeps the full price and compares with nothing", () => {
  const out = convert([row("1", "Select Option", "A", "249.99")], { mode: "regular" });
  assert.deepEqual([out.variants[0].price, out.variants[0].compareAt], ["249.99", ""]);
});

test("a colour under each size becomes a required choice on those sizes", () => {
  const child = { headerTxt: "Select Color", steps: "0" };
  const out = convert([
    row("1", "Select Option", "A", "100"),
    row("2", "Select Option", "B", "200"),
    row("3", "Select Color", "White", "0.00", { ...child, iProAttrParentId: "1", vImage_att: "x.jpg" }),
    row("4", "Select Color", "White", "0.00", { ...child, iProAttrParentId: "2" }),
    row("5", "Select Color", "Oak", "10.00", { ...child, iProAttrParentId: "2" }),
  ]);
  assert.deepEqual(out.problems, []);
  assert.deepEqual(out.groups, [{ name: "Colour", required: true, kind: "option" }]);
  assert.deepEqual(out.choices.map((c) => [c.label, c.price, c.sizes, c.sizePrices]), [
    ["White", "0.00", [], {}],
    ["Oak", "7.70", ["2"], {}],
  ]);
});

test('"- Height : 210cm" endings fold into one choice priced by height', () => {
  const height = (id, name, price) => row(id, "Select Height", name, price);
  const extra = (id, name, price) => row(id, "Select Passepartout", name, price, { steps: "2" });
  const out = convert(
    [
      height("1", "Height : 210cm Chrome", "999.99"),
      height("2", "Height : 229cm Chrome", "1089.99"),
      extra("3", "Without Passepartout", "0.00"),
      extra("4", "With Passepartout - Height : 210cm", "100.00"),
      extra("5", "With Passepartout - Height : 229cm", "200.00"),
    ],
    { mode: "regular" },
  );
  assert.deepEqual(out.problems, []);
  assert.equal(out.optionName, "Size");
  assert.deepEqual(out.choices.map((c) => [c.group, c.label, c.price, c.sizes, c.sizePrices]), [
    ["Passepartout", "Without Passepartout", "0.00", [], {}],
    ["Passepartout", "With Passepartout", "100.00", [], { 2: "200.00" }],
  ]);
});

test("the priced first group is the variant, so a handle product is sold by handle", () => {
  const out = convert([
    row("1", "Select Handle", "Chrome", "359.99"),
    row("2", "Select Legs", "Standard Legs", "0.00", { steps: "2" }),
    row("3", "Select Legs", "Hairpin", "129.99", { steps: "2" }),
  ]);
  assert.deepEqual(out.problems, []);
  assert.equal(out.optionName, "Handle");
  assert.deepEqual(out.variants.map((v) => v.label), ["Chrome"]);
  assert.deepEqual(out.choices.map((c) => [c.group, c.label]), [["Legs", "Standard Legs"], ["Legs", "Hairpin"]]);
});

test("accessories are optional add-ons with the same discount", () => {
  const acc = (size, inside = "Linen") => ({
    iFlag: "1", iProAttrId: size, accessDesc: "Select Lightings", accessOption: "LED", accessPrice: "129.99",
    accessImg: "p.jpg", accessDim: "W 1cm<br>x", insideColor: inside, iDisplayOrder: "1",
  });
  const out = convert([row("1", "Select Option", "A", "100"), row("2", "Select Option", "B", "100")], { accessories: [acc("1")] });
  assert.deepEqual(out.groups, [{ name: "Lighting", required: false, kind: "accessory" }]);
  assert.deepEqual(out.choices.map((c) => [c.label, c.price, c.sizes, c.details, c.accessoryImage]), [["LED", "100.09", ["1"], "W 1cm x", "p.jpg"]]);
  const two = convert([row("1", "Select Option", "A", "100")], { accessories: [acc("1"), acc("1", "Oak")] });
  assert.match(two.problems.join(), /inside colour/);
});

test('an "Accessories" heading becomes optional add-ons, priced on top of the variant', () => {
  const unit = (id, name, price) => row(id, "Select Accessories", name, price, { steps: "2" });
  const out = convert(
    [row("1", "Select Door", "2 Door", "899.99"), row("2", "Select Door", "3 Door", "1359.99"), unit("3", "3 Drawers Unit", "249.99"), unit("4", "Extra Shelf", "49.99")],
    { prices: [sale("100.00")] },
  );
  assert.deepEqual(out.problems, []);
  assert.equal(out.optionName, "Door");
  assert.deepEqual(out.variants.map((v) => v.label), ["2 Door", "3 Door"]);
  assert.deepEqual(out.groups, [{ name: "Accessories", required: false, kind: "accessory" }]);
  assert.deepEqual(out.choices.map((c) => [c.group, c.label, c.price, c.sizes, c.pictureName]), [
    ["Accessories", "3 Drawers Unit", "192.49", [], "3 Drawers Unit"],
    ["Accessories", "Extra Shelf", "38.49", [], "Extra Shelf"],
  ]);
});

test("it leaves a product out rather than guess", () => {
  const bad = (attrs, pattern, options) => assert.match(convert(attrs, options).problems.join("; "), pattern);
  bad([], /no options/);
  bad([row("1", "", "Chrome", "10")], /no heading/);
  bad([row("1", "Select Option", "A", "0.00")], /no price/);
  bad([row("1", "Select Option", "A", "10"), row("2", "Select Legs", "Hairpin", "5", { steps: "2" })], /extra/);
  bad(
    [row("1", "Select Option", "A", "10"), row("2", "Select Color", "W", "0", { iProAttrParentId: "1" }), row("3", "Select Door Color", "X", "0", { iProAttrParentId: "2" })],
    /depends on another option/,
  );
  bad([row("1", "Select Option", "A", "100")], /discounted differently/, { prices: [sale("100"), { Price: "100", DiscPrice: "50" }] });
  bad(Array.from({ length: 251 }, (_, i) => row(String(i + 1), "Select Option", `S${i}`, "10")), /250/);
});

test("picture names follow the old site", () => {
  assert.equal(pictureSlug("69KH : 3 Drawer Bedside Cabinet (Pair)"), "69KH-3-Drawer-Bedside-Cabinet-Pair");
});
