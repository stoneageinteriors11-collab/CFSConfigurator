// For products already in the shop: the two Froogle files in, one options file out.
import { useState } from "react";
import { pickFroogle } from "./froogle-pick.js";

const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };
const FILES = [
  { key: "products", label: "Froogle product file", columns: ["Product Id", "Product Name", "Thumb Image"] },
  {
    key: "variants",
    label: "Froogle variant file",
    columns: ["Product Id", "iProAttrId", "headerTxt", "Option", "Price", "CostPrice", "DisplayOrder", "steps", "iProAttrParentId"],
  },
];

/** The wanted columns of every row, refusing a file that lacks one. */
async function rowsOf(read, file, picked) {
  const rows = await read(picked, {
    rows: [],
    add(row) {
      const missing = file.columns.filter((c) => !(c in row));
      if (missing.length) throw new Error(`${file.label}: this file has no "${missing[0]}" column`);
      this.rows.push(Object.fromEntries([...file.columns, "iDimensions"].map((c) => [c, row[c] ?? ""])));
    },
  });
  return rows;
}

export function FroogleSection({ read, Result }) {
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const make = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const [products, all] = [await rowsOf(read, FILES[0], files.products), await rowsOf(read, FILES[1], files.variants)];
      const variants = pickFroogle(all);
      const ids = new Set(variants.map((r) => r["Product Id"]));
      const response = await fetch("/app/import/froogle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: products.filter((p) => ids.has(p["Product Id"])), variants }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) throw new Error(body?.errors?.join("; ") ?? `The app answered ${response.status}; try again`);
      setResult(body);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <s-section heading="Options for products already in the shop">
        <s-stack direction="block" gap="base">
          <s-paragraph>
            Add the two Froogle files. Every product listed under more than one heading, such as Door and Accessories, is
            put in one options file for the Options tab. Add-ons take the price the shop has now. Nothing in the shop
            changes.
          </s-paragraph>
          {FILES.map((file) => (
            <label key={file.key} style={LABEL}>
              <span>{file.label}</span>
              <input
                type="file"
                accept=".csv"
                onChange={(event) => {
                  const picked = event.target.files[0];
                  setFiles((f) => ({ ...f, [file.key]: picked }));
                }}
              />
            </label>
          ))}
          <s-stack direction="inline" gap="base">
            <s-button variant="primary" disabled={!(files.products && files.variants) || undefined} loading={busy ? true : undefined} onClick={make}>
              Make the options file
            </s-button>
          </s-stack>
          {error && <s-banner tone="critical" heading={error} />}
        </s-stack>
      </s-section>
      {result && <Result result={result} />}
    </>
  );
}
