// The Add Brand form: its sections and fields in the order of the CFS page, what is required,
// and which fields shoppers may see. Pure, so the page and the checks share one list.

export const DISPLAY_IN_OPTIONS = [
  "normalDropDown",
  "multipleDropDownWithMappingImperial",
  "rauchPopup",
  "rauchPopupXtend",
  "multipleDropDownWithoutMapping",
];

const text = (name, label, extra = {}) => ({ name, label, type: "text", ...extra });
const area = (name, label, extra = {}) => ({ name, label, type: "textarea", ...extra });
const number = (name, label, extra = {}) => ({ name, label, type: "number", ...extra });
const select = (name, label, options, extra = {}) => ({ name, label, type: "select", options, ...extra });
const image = (name, label, size, extra = {}) => ({ name, label, type: "image", size, ...extra });
const tick = (name, label, hint) => ({ name, label, type: "checkbox", hint });

export const CATEGORIES = [
  ["bedroom", "Bedroom"],
  ["dining", "Dining Room"],
  ["living", "Living Room"],
  ["office", "Home Office"],
  ["decor", "Home Decor"],
  ["outdoor", "Outdoor"],
];

/** Fields that are not sent to Shopify, kept in the app for staff only. */
const INTERNAL = new Set([
  "discountGroup", "madeIn", "cutoffDate", "collectionDisc", "regularDisc", "prepaymentDisc", "prepaymentDays",
  "paymentTerms", "creditProforma", "paymentRemark", "minervaSupplier", "supplierDiscount", "callForPrice",
  "below40", "courier", "email", "phone", "mobile", "address", "addressLine1", "addressLine2", "city", "county",
  "country", "postcode", "vatNo", "companyRegNo",
]);

export const SECTIONS = [
  {
    id: "details", title: "Brand details", column: "left",
    fields: [
      text("name", "Brand Name", { required: true }),
      text("originalName", "Original Name", { required: true }),
      select("discountGroup", "Discount Group", ["Group1", "Group2", "Group3"]),
      select("madeIn", "Made In", ["United Kingdom", "Germany", "Italy", "China", "Poland", "Turkey", "Other"]),
      { name: "cutoffDate", label: "Cutoff Date", type: "date" },
    ],
  },
  {
    id: "content", title: "Content", column: "left",
    fields: [
      area("details", "Details", { required: true }),
      { name: "longDescription", label: "Long Description", type: "html" },
      area("homeText", "Home Page Text", { required: true }),
    ],
  },
  { id: "warranty", title: "Warranty details", column: "left", fields: [area("warranty", "Brand warranty details")] },
  {
    id: "images", title: "Images", column: "left",
    fields: [
      image("logo", "Brand Logo", "150px × auto", { required: true }),
      image("banner", "Brand Banner (Hero)", "1920px × 716px"),
      image("image3", "Image 3 (Product Details)", "478px × auto"),
      image("image4", "Image 4 (Product Details)", "478px × auto"),
      image("image5", "Image 5 (Home Page Top Brands)", "478px × auto"),
    ],
  },
  {
    id: "display", title: "Categories & display", column: "left",
    fields: [
      { name: "categories", label: "Categories", type: "categories", required: true },
      tick("homePagePopular", "Home Page Popular Brand"),
      tick("showInFooter", "Show On Brand List Footer"),
      select("displayVariantsIn", "Display Variants In", DISPLAY_IN_OPTIONS, { required: true }),
      select("status", "Status", ["Active", "Inactive"]),
      number("displayOrder", "Display Order"),
    ],
  },
  {
    id: "seo", title: "SEO", column: "left",
    fields: [
      text("seoTitle", "Brand page: Meta Title", { max: 60 }),
      area("seoDescription", "Brand page: Meta Description", { max: 160 }),
      text("reviewSeoTitle", "Brand review page: Meta Title", { max: 60 }),
      area("reviewSeoDescription", "Brand review page: Meta Description", { max: 160 }),
    ],
  },
  {
    id: "terms", title: "Supplier terms & discounts", column: "right",
    fields: [
      number("collectionDisc", "Collection Disc. %"),
      number("regularDisc", "Regular Disc. %"),
      number("prepaymentDisc", "Pre-Payment Disc. %"),
      select("prepaymentDays", "Pre-Payment Days", ["7 Days", "14 Days", "21 Days", "30 Days"]),
      select("paymentTerms", "Payment Terms", ["before_delivery", "7 Days", "14 Days", "30 Days", "60 Days"]),
      select("creditProforma", "Credit / Proforma", ["credit", "proforma"]),
      text("paymentRemark", "Payment Remark"),
      text("minervaSupplier", "Minerva Supplier"),
    ],
  },
  {
    id: "pricing", title: "Pricing", column: "right", note: "Not for data team",
    fields: [
      number("supplierDiscount", "Supplier Discount %"),
      tick("callForPrice", "Call For Price", "Tick to hide price on the site"),
      tick("below40", "Below £40 price to 110%", "Products under £40 get priced at 110%"),
    ],
  },
  {
    id: "delivery", title: "Delivery", column: "right",
    fields: [text("deliveryInfo", "Delivery Info"), select("courier", "Courier", [])],
  },
  {
    id: "contact", title: "Supplier contact & address", column: "right",
    fields: [
      text("email", "Email ID"), text("phone", "Phone No"), text("mobile", "Mobile"),
      area("address", "Address (full)"), text("addressLine1", "Address Line 1"), text("addressLine2", "Address Line 2"),
      text("city", "City"), text("county", "County"), text("country", "Country"), text("postcode", "Postcode"),
      text("vatNo", "VAT No"), text("companyRegNo", "Company Reg No"),
    ],
  },
];

const FIELDS = SECTIONS.flatMap((s) => s.fields);

const isEmpty = (value) => (Array.isArray(value) ? value.length === 0 : String(value ?? "").trim() === "");

/** The problems with a brand's values, each naming the field. Empty when it can be saved. */
export function validateBrand(values) {
  const problems = [];
  for (const field of FIELDS) {
    const value = values[field.name];
    if (field.required && isEmpty(value)) problems.push(`${field.label} is required`);
    if (field.max && String(value ?? "").length > field.max) problems.push(`${field.label} can be at most ${field.max} characters`);
  }
  return problems;
}

/** Splits the values into what may go to Shopify (shopper) and what stays in the app (internal). */
export function splitBrand(values) {
  const shopper = {};
  const internal = {};
  for (const [key, value] of Object.entries(values)) (INTERNAL.has(key) ? internal : shopper)[key] = value;
  return { shopper, internal };
}
