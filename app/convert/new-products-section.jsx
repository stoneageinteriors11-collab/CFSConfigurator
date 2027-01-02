// New products from the Froogle files: four files in, straight into the shop.
import { useState } from "react";
import { BulkSection } from "./bulk-section.jsx";
import { exportIds, NEW_FILES, newRowPicker, newRowsFor } from "./new-products-pick.js";

const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };
const BOX = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };

export function NewProductsSection({ read, canWrite, channels, saveProblems }) {
  const [files, setFiles] = useState({});
  const [text, setText] = useState("");
  const [inExport, setInExport] = useState([]);
  const [error, setError] = useState(null);
  const given = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  const ids = given.length ? given : inExport;
  const ready = NEW_FILES.every((f) => files[f.key]) && ids.length > 0;

  const pick = async (key, file) => {
    setFiles((f) => ({ ...f, [key]: file }));
    if (key !== "shopify") return;
    setError(null);
    setInExport([]);
    try {
      if (file) setInExport(exportIds(await read(file, newRowPicker("shopify", null))));
    } catch (problem) {
      setError(problem.message);
    }
  };

  const prepare = async (report) => {
    const chosen = new Set(ids);
    const data = {};
    for (const file of NEW_FILES) {
      report(`Reading ${file.label}…`);
      data[file.key] = await read(files[file.key], newRowPicker(file.key, chosen));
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
      <s-section heading="New products from the Froogle files">
        <s-stack direction="block" gap="base">
          <s-paragraph>
            For normal products that are not in the shop yet. Add the four files, then use the box below to upload them
            as drafts, with their collections, codes and metafields. A size in stock can be sold past zero; a product out
            of stock cannot be bought.
          </s-paragraph>
          {NEW_FILES.map((file) => (
            <label key={file.key} style={LABEL}>
              <span>{file.label}</span>
              <input type="file" accept=".csv" onChange={(event) => pick(file.key, event.target.files[0])} />
            </label>
          ))}
          <label style={LABEL}>
            <span>Product IDs, to try a few first. Leave empty for all {inExport.length} in the export.</span>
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
      />
    </>
  );
}
