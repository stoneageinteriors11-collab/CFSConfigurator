// Which rows of the CFS "Froogle" variant file belong to products that need options: the ones
// listed under more than one heading. Used in the browser, so it imports nothing from the server.

export function pickFroogle(variants) {
  const headings = new Map();
  for (const row of variants) {
    if (!headings.has(row["Product Id"])) headings.set(row["Product Id"], new Set());
    headings.get(row["Product Id"]).add(row.headerTxt);
  }
  return variants.filter((row) => headings.get(row["Product Id"]).size > 1);
}

/** Keeps the wanted columns of every row. add is called on its own by the file reader. */
export function froogleRows(file) {
  const rows = [];
  const add = (row) => {
    const missing = file.columns.filter((c) => !(c in row));
    if (missing.length) throw new Error(`${file.label}: this file has no "${missing[0]}" column`);
    rows.push(Object.fromEntries([...file.columns, "iDimensions"].map((c) => [c, row[c] ?? ""])));
  };
  return { rows, add };
}
