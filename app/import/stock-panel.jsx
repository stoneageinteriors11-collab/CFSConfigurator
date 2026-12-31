// The Stock tab: export the quantities, edit them, preview and import.
import { useRef, useState } from "react";
import { DownloadProblems, useDownload } from "./panels.jsx";
import Button from "../ui/button.jsx";

const FIELD = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };

const messageOf = (error) => (typeof error === "string" ? error : [error.row && `Row ${error.row}`, error.message].filter(Boolean).join(": "));

function Picker({ label, value, onChange, options, blank }) {
  return (
    <label style={LABEL}>
      <span>{label}</span>
      <select style={FIELD} value={value} onChange={(e) => onChange(e.target.value)}>
        {blank && <option value="">{blank}</option>}
        {options.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function List({ tone, heading, items }) {
  return (
    <s-banner tone={tone} heading={heading}>
      <s-unordered-list>
        {items.slice(0, 50).map((item) => (
          <s-list-item key={item}>{item}</s-list-item>
        ))}
      </s-unordered-list>
    </s-banner>
  );
}

export function StockPanel({ canWrite, locations, vendors }) {
  const [location, setLocation] = useState(locations?.[0]?.id ?? "");
  const [brand, setBrand] = useState("");
  const [part, setPart] = useState("1");
  const download = useDownload();
  const fileInput = useRef(null);
  // The file and location that were previewed; only those may be imported.
  const [previewed, setPreviewed] = useState(null);
  const [plan, setPlan] = useState(null);
  const [done, setDone] = useState(null);
  // "preview" or "import", so only the pressed button spins.
  const [busy, setBusy] = useState(null);

  const reset = () => {
    setPreviewed(null);
    setPlan(null);
    setDone(null);
  };

  const send = async (file, intent) => {
    const form = new FormData();
    form.set("file", file);
    form.set("location", location);
    form.set("intent", intent);
    setBusy(intent);
    try {
      const response = await fetch("/app/import/stock", { method: "POST", body: form });
      return (await response.json().catch(() => null)) ?? { errors: [`The app answered ${response.status}`] };
    } catch {
      return { errors: ["The app could not be reached; try again"] };
    } finally {
      setBusy(null);
    }
  };

  const preview = async () => {
    const file = fileInput.current?.files[0];
    if (!file) return;
    reset();
    const answer = await send(file, "preview");
    setPlan(answer);
    setPreviewed(file);
  };

  const apply = async () => {
    const answer = await send(previewed, "import");
    setDone(answer);
    setPlan(null);
    setPreviewed(null);
  };

  if (!locations)
    return (
      <s-section>
        <s-banner tone="warning" heading="The app needs the location and inventory permissions to update stock" />
      </s-section>
    );

  const ready = plan?.changes && !plan.errors.length && plan.changes.length > 0;
  return (
    <>
      <s-section>
        <s-stack direction="block" gap="base">
          <s-paragraph>
            Upload one of the two CFS stock files (product stock by vSKU, or variant stock), or export the sheet here,
            type the new quantity in the Stock column and upload it. A blank cell leaves a value as it is. A size at 0
            stays buyable if it is made to order. Preview first: nothing changes until you press Import.
          </s-paragraph>
          <Picker label="Location" value={location} options={locations.map((l) => [l.id, l.name])} onChange={(v) => {
            setLocation(v);
            reset();
          }} />
          <s-stack direction="inline" gap="base">
            <input ref={fileInput} type="file" accept=".xlsx,.csv" aria-label="Stock file (.xlsx or .csv)" onChange={reset} />
            <Button variant="primary" loading={busy === "preview" || undefined} disabled={busy === "import" || undefined} onClick={preview}>
              Preview
            </Button>
          </s-stack>
        </s-stack>
      </s-section>

      <s-section heading="Export">
        <s-stack direction="block" gap="base">
          <Picker label="Brand" value={brand} blank="All brands" options={vendors.map((v) => [v, v])} onChange={setBrand} />
          <label style={LABEL}>
            <span>Part (2,000 sizes to a file)</span>
            <input style={FIELD} type="number" min="1" value={part} onChange={(e) => setPart(e.target.value)} />
          </label>
          <s-stack direction="inline" gap="base">
            <Button
              loading={download.busy || undefined}
              onClick={() =>
                download.start(`/app/import/stock?${new URLSearchParams({ location, brand, part })}`)
              }
            >
              Download stock
            </Button>
          </s-stack>
          <DownloadProblems errors={download.errors} />
          {download.note && <s-banner tone="info" heading={download.note} />}
        </s-stack>
      </s-section>

      {plan && (
        <s-section heading="Preview">
          <s-stack direction="block" gap="base">
            {plan.errors.length > 0 && (
              <List tone="critical" heading="Not ready. Nothing has been changed." items={plan.errors.map(messageOf)} />
            )}
            {plan.unknown?.length > 0 && (
              <List tone="warning" heading={`${plan.unknown.length} SKUs are not in the shop and are skipped`} items={plan.unknown} />
            )}
            {plan.changes && !plan.errors.length && (
              <s-text>
                {plan.changes.length} to change, {plan.unchanged} already correct.
              </s-text>
            )}
            {plan.changes?.length > 0 && (
              <List
                tone="info"
                heading="Changes"
                items={plan.changes.map((c) =>
                  [`${c.sku} · ${c.title}`, c.to !== null && `${c.from ?? "not stocked"} → ${c.to}`, c.details]
                    .filter(Boolean)
                    .join(" · "),
                )}
              />
            )}
            {ready && canWrite && (
              <s-stack direction="inline" gap="base">
                <Button variant="primary" loading={busy === "import" || undefined} disabled={busy === "preview" || undefined} onClick={apply}>
                  Import {plan.changes.length} changes
                </Button>
              </s-stack>
            )}
            {ready && !canWrite && <s-text>Importing is not switched on for this store.</s-text>}
          </s-stack>
        </s-section>
      )}

      {done && (
        <s-section>
          {done.errors ? (
            <List tone="critical" heading="Not imported" items={done.errors.map(messageOf)} />
          ) : done.problems.length ? (
            <List tone="warning" heading={`${done.updated} updated, some were not`} items={done.problems} />
          ) : (
            <s-banner tone="success" heading={`${done.updated} sizes updated`} />
          )}
        </s-section>
      )}
    </>
  );
}
