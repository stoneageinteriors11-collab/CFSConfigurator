// For products already in the shop: the two Froogle files in, one options file out.
import { useState } from "react";
import { froogleRows, pickFroogle } from "./froogle-pick.js";
import { RemoveSection } from "./remove-section.jsx";
import Button from "../ui/button.jsx";

const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };
const FILES = [
  { key: "products", label: "Froogle product file", columns: ["Product Id", "Product Name", "Thumb Image"] },
  {
    key: "variants",
    label: "Froogle variant file",
    columns: ["Product Id", "iProAttrId", "headerTxt", "Option", "Price", "CostPrice", "DisplayOrder", "steps", "iProAttrParentId"],
  },
];

export function FroogleSection({ read, Result }) {
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const post = async (data) => {
    const response = await fetch("/app/import/froogle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) throw new Error(body?.errors?.join("; ") ?? `The app answered ${response.status}; try again`);
    return body;
  };

  const make = async () => {
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const [products, all] = [
        await read(files.products, froogleRows(FILES[0])),
        await read(files.variants, froogleRows(FILES[1])),
      ];
      const variants = pickFroogle(all);
      const ids = new Set(variants.map((r) => r["Product Id"]));
      const sent = { products: products.filter((p) => ids.has(p["Product Id"])), variants };
      setResult({ ...(await post(sent)), sent });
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
            put in one options file for the Options tab. Add-ons take the price the shop has now. Choices still listed
            as variants are shown with a backup, and deleted only if you confirm.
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
            <Button variant="primary" disabled={!(files.products && files.variants) || undefined} loading={busy ? true : undefined} onClick={make}>
              Make the options file
            </Button>
          </s-stack>
          {error && <s-banner tone="critical" heading={error} />}
        </s-stack>
      </s-section>
      {result && <Result result={result} />}
      {result?.removals.length > 0 && (
        <RemoveSection
          key={result.removals[0].variants[0].id}
          removals={result.removals}
          backup={result.backup}
          send={(remove) => post({ ...result.sent, remove })}
        />
      )}
    </>
  );
}
