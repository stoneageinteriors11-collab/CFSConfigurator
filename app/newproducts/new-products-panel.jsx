// The New products tab: choose the team's files, upload pictures, Prepare, then Import.
import { useRef, useState } from "react";
import { useFetcher } from "react-router";
import { RunProgress } from "../import/run-progress.jsx";
import { PicturesBox } from "./pictures-box.jsx";
import Button from "../ui/button.jsx";

const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };

function save(name, text, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

const toFile = (base64, name) => {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new File([bytes], name, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
};

export function NewProductsPanel({ canWrite }) {
  const refs = { products: useRef(null), variants: useRef(null), gallery: useRef(null), options: useRef(null) };
  const importer = useFetcher();
  const optionImporter = useFetcher();
  const [busy, setBusy] = useState(false);
  const [prepared, setPrepared] = useState(null);

  const prepare = async () => {
    const form = new FormData();
    for (const [name, ref] of Object.entries(refs)) if (ref.current?.files?.[0]) form.set(name, ref.current.files[0]);
    setBusy(true);
    setPrepared(null);
    try {
      const response = await fetch("/app/import/new-products", { method: "POST", body: form });
      setPrepared((await response.json().catch(() => null)) ?? { problems: [`The app answered ${response.status}`] });
    } catch {
      setPrepared({ problems: ["The app could not be reached; try again"] });
    }
    setBusy(false);
  };

  const startImport = () => {
    const form = new FormData();
    form.set("file", toFile(prepared.workbookBase64, "new-products.xlsx"));
    importer.submit(form, { method: "post", action: "/app/import?tab=products&intent=import", encType: "multipart/form-data" });
  };
  const startOptions = () => {
    const form = new FormData();
    form.set("file", toFile(prepared.optionsBase64, "new-product-options.xlsx"));
    optionImporter.submit(form, { method: "post", action: "/app/import?tab=options&intent=import", encType: "multipart/form-data" });
  };

  const ready = prepared && !prepared.problems?.length && prepared.workbookBase64;
  const answer = importer.data;
  return (
    <>
      <PicturesBox canWrite={canWrite} />
      <s-section heading="New products">
        <s-paragraph>
          Choose the files you would upload to CFS. Leave Product ID and SKU empty (or type a SKU). Prepare gives every
          product its ID and SKUs, checks everything, and shows what it will make. Nothing is created until you press Import.
        </s-paragraph>
        <s-stack direction="block" gap="base">
          <label style={LABEL}>
            <span>Product file (.csv)</span>
            <input ref={refs.products} type="file" accept=".csv" />
          </label>
          <label style={LABEL}>
            <span>Variant file (.csv)</span>
            <input ref={refs.variants} type="file" accept=".csv" />
          </label>
          <label style={LABEL}>
            <span>Gallery file (.csv, optional)</span>
            <input ref={refs.gallery} type="file" accept=".csv" />
          </label>
          <label style={LABEL}>
            <span>Type 2 file for ottoman, fabric and other choices (.csv, optional)</span>
            <input ref={refs.options} type="file" accept=".csv" />
          </label>
          <s-stack direction="inline" gap="base">
            <Button loading={busy || undefined} disabled={!canWrite || undefined} onClick={prepare}>
              Prepare
            </Button>
          </s-stack>
        </s-stack>
        {prepared?.problems?.length > 0 && (
          <s-banner tone="critical" heading={`${prepared.problems.length + (prepared.moreProblems ?? 0)} problems; nothing was prepared`}>
            <s-unordered-list>
              {prepared.problems.slice(0, 50).map((p) => (
                <s-list-item key={p}>{p}</s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        )}
      </s-section>
      {ready && (
        <s-section heading="Ready">
          <s-paragraph>
            {prepared.counts.products} products, {prepared.counts.variants} sizes and {prepared.counts.pictures} pictures.
            Check which sizes go with which product:
          </s-paragraph>
          <div style={{ maxHeight: "240px", overflow: "auto", fontSize: "13px" }}>
            {prepared.pairings.map((p, i) => (
              <div key={i} style={{ padding: "3px 0", borderBottom: "1px solid #eee" }}>
                {p.block || "(sizes with an ID)"} → <strong>{p.product}</strong> <span style={{ color: "#6d7175" }}>({p.how})</span>
              </div>
            ))}
          </div>
          <s-stack direction="inline" gap="base">
            <Button onClick={() => save("Product.csv", prepared.files.products)}>Download Product file</Button>
            <Button onClick={() => save("Variant.csv", prepared.files.variants)}>Download Variant file</Button>
            <Button onClick={() => save("Gallery.csv", prepared.files.gallery)}>Download Gallery file</Button>
          </s-stack>
          <p>
            <Button variant="primary" loading={importer.state !== "idle" || undefined} disabled={!canWrite || undefined} onClick={startImport}>
              Import {prepared.counts.products} products
            </Button>
          </p>
          {answer?.errors && (
            <s-banner tone="critical" heading="Not imported">
              <s-unordered-list>
                {answer.errors.map((e) => (
                  <s-list-item key={typeof e === "string" ? e : e.message}>{typeof e === "string" ? e : e.message}</s-list-item>
                ))}
                {(answer.problems ?? []).slice(0, 20).map((e) => (
                  <s-list-item key={e.message ?? e}>{e.message ?? e}</s-list-item>
                ))}
              </s-unordered-list>
            </s-banner>
          )}
          {answer?.runId && <RunProgress runId={answer.runId} />}
          {prepared.optionsBase64 && (
            <>
              <s-paragraph>
                {prepared.counts.groups} groups and {prepared.counts.choices} choices are ready. Press this only after the products above have
                finished importing.
              </s-paragraph>
              <p>
                <Button loading={optionImporter.state !== "idle" || undefined} disabled={!canWrite || undefined} onClick={startOptions}>
                  Import choices
                </Button>
              </p>
              {optionImporter.data?.errors && (
                <s-banner tone="critical" heading="Choices not imported">
                  <s-unordered-list>
                    {optionImporter.data.errors.map((e) => (
                      <s-list-item key={typeof e === "string" ? e : e.message}>{typeof e === "string" ? e : e.message}</s-list-item>
                    ))}
                  </s-unordered-list>
                </s-banner>
              )}
              {optionImporter.data?.runId && <RunProgress runId={optionImporter.data.runId} />}
            </>
          )}
        </s-section>
      )}
    </>
  );
}
