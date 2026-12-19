// Brands as Shopify holds them: the cfs_brand entries (which carry the CFS Brand ID), and the
// one-off load of the existing CFS brands from the brands export.
import ExcelJS from "exceljs";
import { callShopify } from "../import/shopify-writes.server.js";
import { readCsvRows } from "../import/stock-file.js";
import { ensureDefinition, syncBrand, TYPE } from "./metaobject.server.js";
import { parseBrandRows } from "./rules.js";

const LIST = `#graphql
  query CfsListBrands($after: String) {
    metaobjects(type: "${TYPE}", first: 250, after: $after) {
      nodes { id fields { key value } }
      pageInfo { hasNextPage endCursor }
    }
  }`;

/** The brands in Shopify: [{ brandId, name, shopifyId }]. None when the shop has no definition yet. */
export async function listShopBrands(graphql) {
  const brands = [];
  let after = null;
  try {
    do {
      const { metaobjects } = await callShopify(graphql, LIST, { after });
      for (const node of metaobjects.nodes) {
        const value = (key) => node.fields.find((f) => f.key === key)?.value;
        const brandId = Number(value("brand_id"));
        if (Number.isInteger(brandId) && value("name")) brands.push({ brandId, name: value("name"), shopifyId: node.id });
      }
      after = metaobjects.pageInfo.hasNextPage ? metaobjects.pageInfo.endCursor : null;
    } while (after);
  } catch (error) {
    if (/definition/i.test(error.message)) return [];
    throw error;
  }
  return brands;
}

const BAD_FILE = { rows: [], errors: ["The file could not be read; use the CFS brands export as .xlsx or .csv"] };

/** Reads a CFS brands export (.xlsx or .csv) -> { rows: [{ id, name }], errors }. */
export async function readBrandFile(bytes, fileName) {
  let objects;
  try {
    if (/\.csv$/i.test(fileName)) objects = readCsvRows(bytes.toString("utf8").replace(/^\uFEFF/, ""));
    else {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(bytes);
      const sheet = book.worksheets[0];
      const header = sheet.getRow(1).values.slice(1).map((v) => String(v ?? "").trim());
      objects = [];
      sheet.eachRow((row, number) => {
        if (number === 1) return;
        const cells = row.values.slice(1);
        objects.push(Object.fromEntries(header.map((h, i) => [h, cells[i]?.result ?? cells[i]?.text ?? cells[i] ?? ""])));
      });
    }
  } catch {
    return BAD_FILE;
  }
  return parseBrandRows(objects);
}

/** Makes a cfs_brand entry for each CFS brand. Running it again only refreshes them. */
export async function loadCfsBrands(graphql, rows) {
  await ensureDefinition(graphql);
  let made = 0;
  const failed = [];
  for (const { id, name } of rows) {
    try {
      await syncBrand(graphql, { brandId: id, shopper: { name }, images: {} });
      made += 1;
    } catch (error) {
      failed.push(`${id} (${name}): ${error.message}`);
    }
  }
  return { made, failed };
}
