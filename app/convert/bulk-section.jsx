// "Upload straight to the shop": runs the bulk upload and shows how far it is.
import { useRef, useState } from "react";
import { PublishChoice } from "../import/panels.jsx";
import { BULK_BATCH, bulkUpload } from "./bulk.js";
import Button from "../ui/button.jsx";

const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function answer(response) {
  const body = await response.json().catch(() => null);
  if (!body || (!response.ok && !body.errors)) throw new Error(`The app answered ${response.status}`);
  return body;
}

function send(file, tab, publish) {
  const form = new FormData();
  const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
  form.set("file", new Blob([bytes], { type: XLSX_TYPE }), file.name);
  form.set("tab", tab);
  if (publish?.active) form.set("active", "1");
  for (const id of publish?.channels ?? []) form.append("channel", id);
  for (const id of publish?.hold ?? []) form.append("hold", id);
  return fetch("/app/import/bulk", { method: "POST", body: form }).then(answer);
}

const apiFor = (convertIds) => ({
  convert: convertIds,
  start: send,
  run: (id) => fetch(`/app/import/runs/${id}`).then(answer),
});

const timeLeft = (ms) => {
  const minutes = Math.ceil(ms / 60000);
  return minutes < 90 ? `${minutes} minutes` : `${(minutes / 60).toFixed(1)} hours`;
};

/** prepare(report) reads the chosen files and resolves to convert(ids, skipCollections). */
export function BulkSection({ ids, ready, canWrite, channels, prepare, saveProblems, batchSize = BULK_BATCH }) {
  const [agreed, setAgreed] = useState(false);
  const [choice, setChoice] = useState({ active: false, channels: [] });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(null);
  const stop = useRef(false);

  const upload = async () => {
    setError(null);
    setRunning(true);
    stop.current = false;
    const started = Date.now();
    setProgress({ done: 0, total: ids.length, uploaded: 0, problems: [], warnings: [] });
    try {
      const convert = await prepare(setStep);
      await bulkUpload(apiFor(convert), ids, {
        publish: choice.active || choice.channels.length ? choice : null,
        stopped: () => stop.current,
        onStep: setStep,
        batchSize,
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        onProgress: (p) => setProgress({ ...p, left: ((Date.now() - started) / p.done) * (p.total - p.done) }),
      });
    } catch (problem) {
      setError(problem.message);
    } finally {
      setRunning(false);
      setStep(null);
    }
  };

  return (
    <s-section heading="Upload straight to the shop">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          Converts and uploads all {ids.length.toLocaleString("en-GB")} products given above, {batchSize} at a time: collections,
          products, then options. Keep this page open and the computer awake. If it stops, press it again: what is already
          uploaded is skipped.
        </s-paragraph>
        {!canWrite && <s-text>Importing is not switched on for this store.</s-text>}
        <PublishChoice tab="products" channels={channels} choice={choice} onChange={setChoice} />
        <label style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "13px" }}>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          This writes to the shop now, and changes products already there to match CFS
        </label>
        <s-stack direction="inline" gap="base">
          <Button
            variant="primary"
            disabled={!ready || !agreed || !canWrite || undefined}
            loading={running || undefined}
            onClick={upload}
          >
            Convert and upload
          </Button>
          {running && (
            <Button
              onClick={() => {
                stop.current = true;
              }}
            >
              Stop after this batch
            </Button>
          )}
        </s-stack>
        {running && step && <s-text>{step}</s-text>}
        {progress && (
          <s-banner
            tone={progress.problems.length ? "warning" : "info"}
            heading={`${progress.done} of ${progress.total} done: ${progress.uploaded} uploaded, ${progress.problems.length} to look at`}
          >
            {running && progress.left > 0 && <s-text>About {timeLeft(progress.left)} left.</s-text>}
            {progress.problems.length > 0 && (
              <>
                <s-unordered-list>
                  {progress.problems.slice(-10).map((p, i) => (
                    <s-list-item key={`${p.id}-${i}`}>
                      {p.id} {p.name}: {p.reason}
                    </s-list-item>
                  ))}
                </s-unordered-list>
                <Button onClick={() => saveProblems(progress.problems)}>Download the full list</Button>
              </>
            )}
          </s-banner>
        )}
        {progress?.warnings?.length > 0 && (
          <s-banner tone="info" heading={`Check these (${progress.warnings.length})`}>
            <s-unordered-list>
              {progress.warnings.slice(-20).map((warning) => (
                <s-list-item key={warning}>{warning}</s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        )}
        {error && <s-banner tone="critical" heading={error} />}
      </s-stack>
    </s-section>
  );
}
