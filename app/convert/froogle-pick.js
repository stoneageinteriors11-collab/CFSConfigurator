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
