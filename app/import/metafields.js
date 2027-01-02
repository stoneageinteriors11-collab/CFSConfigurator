// The product metafields the live Urban Deco store defines in "custom", with their types. A new
// product is given the ones its files fill. No Shopify client is imported here.
const LINE = "single_line_text_field";
const LINES = "multi_line_text_field";

// Keys whose type is not one line of text.
const OTHER_TYPES = {
  dimension_1: LINES,
  features: LINES,
  dimensions_text: LINES,
  bulletpoint1: LINES,
  bulletpoint2: LINES,
  bulletpoint3: LINES,
  bulletpoint4: LINES,
  bulletpoint5: LINES,
  bulletpoint6: LINES,
  filtercategorytags: "list.single_line_text_field",
  assembly_pdf: "url",
  display_order: "number_integer",
};

// key: the name the shop shows.
const NAMES = {
  cfssku: "CFS SKU",
  product_code: "Product Code",
  iproductid: "Internal Product ID",
  assembly: "assembly",
  assembly_info: "Assembly Info",
  assembly_pdf: "assembly PDF",
  assembly_required: "assembly required",
  backpanel: "backPanel",
  backtype: "backType",
  base_type: "Base Type",
  baselength: "baseLength",
  basethickness: "baseThickness",
  basetype: "baseType",
  basewidth: "baseWidth",
  bottle_capacity: "bottle_capacity",
  bulletpoint1: "bulletpoint1",
  bulletpoint2: "bulletpoint2",
  bulletpoint3: "bulletpoint3",
  bulletpoint4: "bulletpoint4",
  bulletpoint5: "bulletpoint5",
  bulletpoint6: "bulletpoint6",
  chairarmheight: "chairArmHeight",
  chairheight: "chairHeight",
  chairlegcolour: "chairLegColour",
  chairlegheight: "chairLegHeight",
  chairlegmaterial: "chairLegMaterial",
  chairpaddingthickness: "chairPaddingThickness",
  chairseatcolour: "chairSeatColour",
  chairseatmaterial: "chairSeatMaterial",
  chairwidth: "chairWidth",
  color: "Color",
  color_group: "Color Group",
  comfort: "comfort",
  condition: "Condition",
  delivery_time: "Delivery Time",
  depth: "Depth",
  depth_1: "Depth_1",
  design: "design",
  dimension_1: "Dimension Details",
  dimensions_text: "Dimensions Text",
  display_order: "Display Order",
  duedate: "DueDate",
  dvd_capacity: "dvd_capacity",
  extending_table: "extending_table",
  extendingtable: "extendingTable",
  features: "features",
  filt_color: "filt_color",
  filter_material_finish: "Filter Material",
  filtercategorytags: "filterCategoryTags",
  finish: "finish",
  finish0: "Finish0",
  floor_to_cushion_height: "Floor to Cushion Height",
  handletype: "handletype",
  hangingrails: "hangingRails",
  height: "Height",
  height_1: "Height",
  inoutstock: "inOutStock",
  material: "material",
  material0: "material0",
  material2: "material2",
  maxseatingcapacity: "maxSeatingCapacity",
  no_of_boxes: "No of Boxes",
  no_of_doors: "no_of_doors",
  no_of_drawers: "no of drawers",
  no_of_seat: "no_of_seat",
  number_of_boxes: "Number of Boxes",
  numberofseatswithextension: "numberOfSeatsWithExtension",
  on_water_stock: "On Water Stock",
  packaging_weight: "packaging weight",
  runners: "Runners",
  seat: "seat",
  seat_type: "seat_type",
  seatheight: "seatHeight",
  seating_capacity: "Seating Capacity",
  seatingdepth: "seatingDepth",
  seatweightcapacity: "seatWeightCapacity",
  secondarytype: "secondaryType",
  shape: "shape",
  shelves: "shelves",
  size_1: "Size_1",
  stock_status: "Stock Status",
  storage_included: "Storage Included",
  storageincluded: "storageIncluded",
  style: "style",
  surfacethickness: "surfaceThickness",
  swatchstyle: "swatchstyle",
  table_base: "Table Base",
  table_top: "Table Top",
  tableprimarycolour: "tablePrimaryColour",
  tablesecondarycolour: "tableSecondaryColour",
  tableweightcapacity: "tableWeightCapacity",
  tv_size: "tv_size",
  type: "type",
  vnotificationtitle: "vNotificationTitle",
  volume: "Volume",
  volume_cbm: "Volume CBM",
  warehouse_code: "Warehouse Code",
  weightcapacity: "weightCapacity",
  weightval: "weightVal",
  width: "Width",
  width_1: "Width_1",
  withbench: "withBench",
};

export const typeOf = (key) => (Object.hasOwn(NAMES, key) ? (OTHER_TYPES[key] ?? LINE) : null);

const oneLine = (text) => text.replace(/\s*[\r\n]+\s*/g, " ");

function listValue(text) {
  let items;
  try {
    items = JSON.parse(text);
  } catch {
    items = null;
  }
  if (!Array.isArray(items)) items = text.split(/[;\n]/);
  items = items.map((item) => oneLine(String(item)).trim()).filter(Boolean);
  return items.length ? JSON.stringify(items) : "";
}

/** The value as the type takes it, or "" when it cannot be held. */
export function cleanValue(type, value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  if (type === LINES) return text.replace(/\r/g, "");
  if (type === "number_integer") return /^-?\d+$/.test(text) ? text : "";
  if (type === "url") return /^https?:\/\/\S+$/i.test(text) ? text : "";
  if (type === "list.single_line_text_field") return listValue(text);
  return oneLine(text);
}

const input = (key, type, value) => ({ namespace: "custom", key, type, value });

/** The metafields of one product besides "CFS SKU", as Shopify takes them. */
export function productMetafields({ productCode, metafields }) {
  return Object.entries({ product_code: productCode, ...metafields }).flatMap(([key, raw]) => {
    const type = typeOf(key);
    const value = type ? cleanValue(type, raw) : "";
    return value ? [input(key, type, value)] : [];
  });
}

export const variantCodeMetafield = (value) => input("variant_code", LINE, oneLine(value.trim()));

const CREATE = `#graphql
  mutation CfsCreateMetafieldDefinition($definition: MetafieldDefinitionInput!) {
    metafieldDefinitionCreate(definition: $definition) { userErrors { code message } }
  }`;

/** Makes the definitions the store lacks for these product keys, and for the variant code. */
export async function ensureDefinitions(graphql, keys) {
  const definitions = [
    ...keys.filter(typeOf).map((key) => ({ ownerType: "PRODUCT", namespace: "custom", key, name: NAMES[key], type: typeOf(key) })),
    {
      ownerType: "PRODUCTVARIANT",
      namespace: "custom",
      key: "variant_code",
      name: "Variant Code",
      type: LINE,
      access: { storefront: "PUBLIC_READ" },
    },
  ];
  for (const definition of definitions) {
    const response = await graphql(CREATE, { variables: { definition } });
    const { data } = await response.json();
    const errors = (data?.metafieldDefinitionCreate.userErrors ?? []).filter((e) => e.code !== "TAKEN");
    if (!data || errors.length)
      throw new Error(`The "${definition.name}" field could not be set up: ${errors.map((e) => e.message).join("; ")}`);
  }
}
