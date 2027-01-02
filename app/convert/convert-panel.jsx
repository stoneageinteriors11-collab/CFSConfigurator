// The "Convert from CFS" tab: reads the CFS files here in the browser, sends the app only the
// rows of the chosen products, and offers the upload files it makes.
import { useState } from "react";
import { BulkSection } from "./bulk-section.jsx";
import { csvParser } from "./csv.js";
import { FroogleSection } from "./froogle-section.jsx";
import { NewProductsSection } from "./new-products-section.jsx";
import { FILES, rowPicker, rowsFor } from "./pick.js";
import Button from "../ui/button.jsx";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MAX_IDS = 40000;
// What the app converts in one request.
const PER_BATCH = 100;
const BOX = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };

async function readRows(file, picker) {
  const parser = csvParser(picker.add);
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parser.write(value);
  }
  parser.end();
  return picker.rows;
}

function save(name, parts, type) {
  const url = URL.createObjectURL(new Blob(parts, { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

const saveWorkbook = ({ name, data }) =>
  save(name, [Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], XLSX_TYPE);

const csvCell = (value) => `"${String(value).replace(/"/g, '""')}"`;
function saveProblems(problems) {
  const rows = [["Product ID", "Product", "Reason"], ...problems.map((p) => [p.id, p.name, p.reason])];
  save("problems.csv", ["\uFEFF", rows.map((r) => r.map(csvCell).join(",")).join("\r\n")], "text/csv");
}

function Result({ result }) {
  return (
    <s-section heading={`Converted ${result.written} product${result.written === 1 ? "" : "s"}`}>
      <s-stack direction="block" gap="base">
        {result.files.length > 0 && (
          <>
            <s-paragraph>Download each file and upload it on its tab, in the order of the numbers.</s-paragraph>
            <s-stack direction="inline" gap="base">
              {result.files.length > 3 && (
                <Button variant="primary" onClick={() => result.files.forEach(saveWorkbook)}>
                  Download all
                </Button>
              )}
              {result.files.map((file) => (
                <Button key={file.name} onClick={() => saveWorkbook(file)}>
                  {file.name}
                </Button>
              ))}
            </s-stack>
          </>
        )}
        {result.problems.length > 0 && (
          <s-banner tone="warning" heading={`${result.problems.length} left out`}>
            <s-unordered-list>
              {result.problems.slice(0, 20).map((p) => (
                <s-list-item key={p.id}>
                  {p.id} {p.name}: {p.reason}
                </s-list-item>
              ))}
            </s-unordered-list>
            <Button onClick={() => saveProblems(result.problems)}>Download the full list</Button>
          </s-banner>
        )}
        {result.warnings.length > 0 && (
          <s-banner tone="info" heading="Check these">
            <s-unordered-list>
              {result.warnings.slice(0, 20).map((warning) => (
                <s-list-item key={warning}>{warning}</s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        )}
      </s-stack>
    </s-section>
  );
}

export function ConvertPanel({ canWrite, channels }) {
  const [files, setFiles] = useState({});
  const [text, setText] = useState("");
  const [mode, setMode] = useState("sale");
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const ids = [...new Set(text.split(/[\s,;]+/).filter(Boolean))];
  const ready = FILES.every((f) => f.optional || files[f.key]) && ids.length > 0 && ids.length <= MAX_IDS;

  /** The rows of the chosen products from the chosen files. */
  const read = async (report) => {
    const data = { ids, mode };
    const chosen = new Set(ids);
    let titles = new Set();
    // The ranges file is last: it is filtered by the ranges of the chosen products.
    for (const file of FILES) {
      report(`Reading ${file.label}…`);
      const picker = rowPicker(file.key, { ids: chosen, titles });
      data[file.key] = files[file.key] ? await readRows(files[file.key], picker) : [];
      if (file.key === "shopify") titles = new Set(data.shopify.map((r) => r["Mapped Range Name"].trim()));
    }
    return data;
  };

  const send = async (data) => {
    const response = await fetch("/app/import/convert", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body)
      throw new Error(body?.errors?.join("; ") ?? `The app answered ${response.status}; try again`);
    return body;
  };

  // The bulk upload reports on its own, so the Convert button above stays as it is.
  const prepare = async (report) => {
    const data = await read(report);
    return (batch, skipCollections) => send({ ...rowsFor(data, batch), skipCollections });
  };

  const allFromExport = async () => {
    setStatus("Reading the Shopify export…");
    const found = new Set();
    await readRows(files.shopify, {
      rows: [],
      add: (row) => {
        const id = /^UD-(\d+)/.exec(row["Variant SKU"])?.[1];
        if (id) found.add(id);
      },
    });
    setText([...found].join(", "));
    setStatus(null);
  };

  const convert = async () => {
    setError(null);
    setResult(null);
    try {
      const data = await read(setStatus);
      const batches = Math.ceil(ids.length / PER_BATCH);
      const total = { files: [], written: 0, problems: [], warnings: [] };
      for (let i = 0; i < batches; i += 1) {
        setStatus(`Converting and checking pictures${batches > 1 ? `, batch ${i + 1} of ${batches}` : ""}. This can take a few minutes…`);
        const body = await send(rowsFor(data, ids.slice(i * PER_BATCH, (i + 1) * PER_BATCH)));
        const prefix = batches > 1 ? `batch${String(i + 1).padStart(2, "0")}-` : "";
        total.files.push(...body.files.map((file) => ({ ...file, name: prefix + file.name })));
        total.written += body.written;
        total.problems.push(...body.problems);
        total.warnings.push(...body.warnings);
        // Shown as it grows, so what is done can be downloaded if a later batch fails.
        setResult({ ...total });
      }
    } catch (problem) {
      setError(problem.message);
    } finally {
      setStatus(null);
    }
  };

  return (
    <>
      <NewProductsSection read={readRows} canWrite={canWrite} channels={channels} saveProblems={saveProblems} />
      <FroogleSection read={readRows} Result={Result} />
      <s-section>
        <s-stack direction="block" gap="base">
          <s-paragraph>
            Makes the upload files for chosen products from the CFS files. The files are read on this computer and only
            the rows of those products are sent. Nothing in the shop changes.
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
          <label style={LABEL}>
            <span>
              Product IDs, up to {MAX_IDS} ({ids.length} given)
            </span>
            <textarea rows={3} style={BOX} value={text} onChange={(e) => setText(e.target.value)} placeholder="35210, 87792" />
          </label>
          {files.shopify && (
            <s-stack direction="inline" gap="base">
              <Button onClick={() => allFromExport().catch((problem) => setError(problem.message))}>
                Use every product in the Shopify export
              </Button>
            </s-stack>
          )}
          <label style={LABEL}>
            <span>Prices</span>
            <select style={BOX} value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="sale">CFS sale price, with the full price crossed out</option>
              <option value="regular">Full price only</option>
            </select>
          </label>
          <s-stack direction="inline" gap="base">
            <Button
              variant="primary"
              disabled={!ready || undefined}
              loading={status ? true : undefined}
              onClick={convert}
            >
              Convert
            </Button>
          </s-stack>
          {status && <s-text>{status}</s-text>}
          {error && <s-banner tone="critical" heading={error} />}
        </s-stack>
      </s-section>
      {result && <Result result={result} />}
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
