// A CSV reader fed piece by piece, used in the browser: the CFS attribute export is 260 MB.
// Handles quotes, doubled quotes and new lines inside quotes.

/** write(text) as often as needed, then end(). onRow gets each row as { header: value }. */
export function csvParser(onRow) {
  let header = null;
  let row = [];
  let cell = "";
  let quoted = false;
  let pendingQuote = false;
  const finish = () => {
    row.push(cell);
    cell = "";
    const done = row;
    row = [];
    if (done.length === 1 && done[0] === "") return;
    if (!header) header = done.map((h) => h.replace(/^\uFEFF/, ""));
    else onRow(Object.fromEntries(header.map((h, i) => [h, done[i] ?? ""])));
  };
  return {
    write(text) {
      for (const c of text) {
        if (pendingQuote) {
          pendingQuote = false;
          if (c === '"') {
            cell += '"';
            continue;
          }
          quoted = false;
        }
        if (quoted) {
          if (c === '"') pendingQuote = true;
          else cell += c;
        } else if (c === '"') quoted = true;
        else if (c === ",") {
          row.push(cell);
          cell = "";
        } else if (c === "\n") finish();
        else if (c !== "\r") cell += c;
      }
    },
    end() {
      if (cell || row.length) finish();
    },
  };
}
