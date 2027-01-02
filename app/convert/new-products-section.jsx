// New normal products: the Shopify export or the Froogle files, with the gallery file.
import { useState } from "react";
import { BulkSection } from "./bulk-section.jsx";
import { csvParser } from "./csv.js";
import { activeIds, exportIds, fileKind, NEW_FILES, newRowPicker, newRowsFor } from "./new-products-pick.js";

const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };
const BOX = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };

// Enough of a file to hold its header and first row.
const HEAD_BYTES = 256 * 1024;

async function headerOf(file) {
  let header = [];
  const parser = csvParser((row) => {
    if (!header.length) header = Object.keys(row);
  });
  parser.write(await file.slice(0, HEAD_BYTES).text());
  parser.end();
  return header;
}

export function NewProductsSection({ read, canWrite, channels, saveProblems }) {
  const [files, setFiles] = useState({});
  const [text, setText] = useState("");
  const [found, setFound] = useState({});
  const [error, setError] = useState(null);
  const given = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  const inFiles = files.shopify ? (found.shopify ?? []) : (found.products ?? []);
  const ids = given.length ? given : inFiles;
  const ready = Boolean(files.products || files.shopify) && ids.length > 0;

  /** Files are added to those already chosen; each is known by its columns. */
  const pick = async (chosen) => {
    setError(null);
    try {
      for (const file of chosen) {
        const key = fileKind(await headerOf(file));
        if (!key) throw new Error(`${file.name}: this is not a Froogle, Shopify export or gallery file`);
        setFiles((f) => ({ ...f, [key]: file }));
        if (key === "shopify") {
          const inExport = exportIds(await read(file, newRowPicker(key, null)));
          setFound((f) => ({ ...f, shopify: inExport }));
        }
        if (key === "products") {
          const active = activeIds(await read(file, newRowPicker(key, null)));
          setFound((f) => ({ ...f, products: active }));
        }
      }
    } catch (problem) {
      setError(problem.message);
    }
  };

  const prepare = async (report) => {
    const chosen = new Set(ids);
    const data = {};
    for (const file of NEW_FILES) {
      report(`Reading ${file.label}…`);
      data[file.key] = files[file.key] ? await read(files[file.key], newRowPicker(file.key, chosen)) : [];
    }
    return async (batch, skipCollections) => {
      const response = await fetch("/app/import/froogle-new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newRowsFor(data, batch), skipCollections }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) throw new Error(body?.errors?.join("; ") ?? `The app answered ${response.status}; try again`);
      return body;
    };
  };

  return (
    <>
      <s-section heading="Upload new products">
        <s-stack direction="block" gap="base">
          <s-paragraph>
            For normal products that are not in the shop yet. Choose the Shopify export or the Froogle files, and the
            gallery file, all in one go. Then use the box below to upload them as drafts.
          </s-paragraph>
          <label style={LABEL}>
            <span>Files</span>
            <input
              type="file"
              accept=".csv"
              multiple
              onChange={(event) => {
                pick([...event.target.files]);
                event.target.value = "";
              }}
            />
          </label>
          {NEW_FILES.filter((file) => files[file.key]).map((file) => (
            <s-text key={file.key}>
              ✓ {file.label}: {files[file.key].name}
            </s-text>
          ))}
          <label style={LABEL}>
            <span>Product IDs, to try a few first. Leave empty for all {inFiles.length} in the files.</span>
            <textarea rows={2} style={BOX} value={text} onChange={(e) => setText(e.target.value)} placeholder="604973, 1273668" />
          </label>
          {error && <s-banner tone="critical" heading={error} />}
        </s-stack>
      </s-section>
      <BulkSection
        ids={ids}
        ready={ready}
        canWrite={canWrite}
        channels={channels}
        prepare={prepare}
        saveProblems={saveProblems}
        // At most 20 pictures a product keeps a batch under the 1,000 links one file may hold.
        batchSize={40}
      />
    </>
  );
}
