import assert from "node:assert/strict";
import { test } from "node:test";
import ExcelJS from "exceljs";
import {
  CHOICE_COLUMNS,
  GROUP_COLUMNS,
  readWorkbook,
  sampleWorkbook,
} from "../../app/import/spreadsheet.server.js";

// Builds a workbook from { sheetName: [headerRow, ...rows] }; a row of null leaves a blank row.
async function workbook(sheets) {
  const book = new ExcelJS.Workbook();
  for (const [name, rows] of Object.entries(sheets)) {
    const sheet = book.addWorksheet(name);
    rows.forEach((row, index) => {
      if (row) sheet.getRow(index + 1).values = row;
    });
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}

const choiceRow = (overrides = {}) =>
  CHOICE_COLUMNS.map((column) => overrides[column] ?? "");

test("reads both sheets into trimmed text rows with spreadsheet row numbers", async () => {
  const bytes = await workbook({
    Groups: [GROUP_COLUMNS, [146477, " Select Fabric ", 1, "Yes", "", "Choose one", ""]],
    Choices: [CHOICE_COLUMNS],
  });
  const { groups, choices, errors } = await readWorkbook(bytes);
  assert.deepEqual(errors, []);
  assert.equal(choices.length, 0);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].row, 2);
  assert.equal(groups[0].values["CFS product ID"], "146477");
  assert.equal(groups[0].values.Group, "Select Fabric");
  assert.equal(groups[0].values["Display order"], "1");
  assert.equal(groups[0].values["Choose after"], "");
});

test("reads numbers, formulas and rich text as the text a person sees", async () => {
  const bytes = await workbook({
    Groups: [GROUP_COLUMNS],
    Choices: [
      CHOICE_COLUMNS,
      choiceRow({ "Price (£)": 89.99000000000001 }),
      choiceRow({ "Price (£)": { formula: "100+79.99", result: 179.99 } }),
      choiceRow({ Choice: { richText: [{ text: "Carlton " }, { text: "Black" }] }, "Price (£)": 0 }),
    ],
  });
  const { choices, errors } = await readWorkbook(bytes);
  assert.deepEqual(errors, []);
  assert.equal(choices[0].values["Price (£)"], "89.99");
  assert.equal(choices[1].values["Price (£)"], "179.99");
  assert.equal(choices[2].values.Choice, "Carlton Black");
  assert.equal(choices[2].values["Price (£)"], "0");
});

test("skips blank rows and matches headers ignoring case and spaces", async () => {
  const header = CHOICE_COLUMNS.map((c) => (c === "Price (£)" ? " price (£) " : c));
  const bytes = await workbook({
    Groups: [GROUP_COLUMNS],
    Choices: [header, choiceRow({ Choice: "A", "Price (£)": 1 }), null, choiceRow({ Choice: "B", "Price (£)": 2 })],
  });
  const { choices, errors } = await readWorkbook(bytes);
  assert.deepEqual(errors, []);
  assert.equal(choices.length, 2);
  assert.equal(choices[0].values["Price (£)"], "1");
  assert.equal(choices[1].row, 4);
  assert.equal(choices[1].values.Choice, "B");
});

test("refuses a workbook without both sheets, or with a missing or unknown column", async () => {
  const noChoices = await readWorkbook(await workbook({ Groups: [GROUP_COLUMNS] }));
  assert.deepEqual(noChoices.errors, [{ sheet: null, row: null, message: 'The file has no "Choices" sheet' }]);

  const bad = await readWorkbook(
    await workbook({
      Groups: [GROUP_COLUMNS.filter((c) => c !== "Required")],
      Choices: [[...CHOICE_COLUMNS, "Colour"]],
    }),
  );
  assert.deepEqual(bad.errors, [
    { sheet: "Groups", row: 1, message: 'Missing column "Required"' },
    { sheet: "Choices", row: 1, message: 'Unknown column "Colour"' },
  ]);

  const extra = await readWorkbook(
    await workbook({ Groups: [GROUP_COLUMNS], Choices: [CHOICE_COLUMNS], Notes: [["hello"]] }),
  );
  assert.deepEqual(extra.errors, [
    { sheet: null, row: null, message: 'Unknown sheet "Notes"; the sheets read are Groups, Choices, Sizes, Products, Variants, Collections, Stock' },
  ]);
});

test("refuses a file that is not an Excel workbook", async () => {
  const { errors } = await readWorkbook(Buffer.from("hello"));
  assert.equal(errors.length, 1);
  assert.equal(errors[0].message, "The file could not be read as an Excel (.xlsx) workbook");
});

test("the sample reads back without errors", async () => {
  const { groups, choices, errors } = await readWorkbook(await sampleWorkbook());
  assert.deepEqual(errors, []);
  assert.equal(groups.length, 3);
  assert.equal(choices.length, 4);
  assert.equal(choices[2].values["Option code"], "FAB-CARLTON-BLACK");
});

test("refuses Excel error cells and formulas with no saved result, naming the cell", async () => {
  const bytes = await workbook({
    Groups: [GROUP_COLUMNS],
    Choices: [
      CHOICE_COLUMNS,
      choiceRow({ Choice: "A", "Price (£)": 1, "Size prices": { error: "#N/A" } }),
      choiceRow({ Choice: "B", "Price (£)": 1, Sizes: { formula: "VLOOKUP(1,X,2)", result: { error: "#REF!" } } }),
      choiceRow({ Choice: "C", "Price (£)": { formula: "1+1" } }),
    ],
  });
  const { errors } = await readWorkbook(bytes);
  assert.deepEqual(errors, [
    { sheet: "Choices", row: 2, message: '"Size prices" shows the Excel error #N/A; fix the cell' },
    { sheet: "Choices", row: 3, message: '"Sizes" shows the Excel error #REF!; fix the cell' },
    {
      sheet: "Choices",
      row: 4,
      message: '"Price (£)" is a formula with no saved result; open the file in Excel and save it again',
    },
  ]);
});

test("cleans float noise from numbers but keeps real extra decimals so the checks can refuse them", async () => {
  const bytes = await workbook({
    Groups: [GROUP_COLUMNS],
    Choices: [
      CHOICE_COLUMNS,
      choiceRow({ "CFS product ID": 146477.004, "Price (£)": 89.999 }),
      choiceRow({ "Price (£)": 0.0000001 }),
      choiceRow({ "Price (£)": 0.1 + 0.2 }),
    ],
  });
  const { choices } = await readWorkbook(bytes);
  assert.equal(choices[0].values["CFS product ID"], "146477.004");
  assert.equal(choices[0].values["Price (£)"], "89.999");
  assert.notEqual(choices[1].values["Price (£)"], "0");
  assert.equal(choices[2].values["Price (£)"], "0.3");
});

test("refuses a file that would unpack to more than 50 MB, before opening it", async () => {
  const bytes = await sampleWorkbook();
  // Claim a huge unpacked size for the first file in the zip's directory.
  const directory = bytes.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
  bytes.writeUInt32LE(60 * 1024 * 1024, directory + 24);
  const { errors } = await readWorkbook(bytes);
  assert.deepEqual(errors, [
    { sheet: null, row: null, message: "The file unpacks to more than 50 MB; split it into smaller files" },
  ]);
});

test("a sheet without the Inside colour column is still read; with it, the text is read", async () => {
  const older = CHOICE_COLUMNS.filter((c) => c !== "Inside colour");
  const without = await readWorkbook(
    await workbook({ Groups: [GROUP_COLUMNS], Choices: [older, older.map(() => "x")] }),
  );
  assert.deepEqual(without.errors, []);
  assert.equal(without.choices[0].values["Inside colour"], "");

  const withColumn = await readWorkbook(
    await workbook({ Groups: [GROUP_COLUMNS], Choices: [CHOICE_COLUMNS, choiceRow({ "Inside colour": "Linen" })] }),
  );
  assert.deepEqual(withColumn.errors, []);
  assert.equal(withColumn.choices[0].values["Inside colour"], "Linen");
});

test("Display order may be left off the Choices sheet, but is still required on Groups", async () => {
  const groupsWithout = GROUP_COLUMNS.filter((c) => c !== "Display order");
  const choicesWithout = CHOICE_COLUMNS.filter((c) => c !== "Display order");
  const read = await readWorkbook(await workbook({ Groups: [groupsWithout], Choices: [choicesWithout] }));
  assert.deepEqual(read.errors, [{ sheet: "Groups", row: 1, message: 'Missing column "Display order"' }]);
});
