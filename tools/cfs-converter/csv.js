// A small streaming CSV reader and a writer: the attribute export is 260 MB.
import { createReadStream } from "node:fs";

/** Yields each row as { header: value }. Handles quotes, doubled quotes and new lines inside quotes. */
export async function* readCsv(path) {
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
    if (done.length === 1 && done[0] === "") return null;
    if (!header) {
      header = done.map((h) => h.replace(/^\uFEFF/, ""));
      return null;
    }
    return Object.fromEntries(header.map((h, i) => [h, done[i] ?? ""]));
  };
  for await (const chunk of createReadStream(path, { encoding: "utf8" })) {
    for (const c of chunk) {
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
      } else if (c === "\n") {
        const done = finish();
        if (done) yield done;
      } else if (c !== "\r") cell += c;
    }
  }
  if (cell || row.length) {
    const done = finish();
    if (done) yield done;
  }
}

const field = (value) => {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (header, rows) =>
  "\uFEFF" + [header, ...rows.map((r) => header.map((h) => r[h] ?? ""))].map((r) => r.map(field).join(",")).join("\r\n") + "\r\n";
