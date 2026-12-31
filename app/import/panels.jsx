// The Export box of each Import tab, and the choice of what to publish on import.
import { useEffect, useState } from "react";
import Button from "../ui/button.jsx";

const FIELD = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };
const CHECK = { display: "flex", gap: "8px", alignItems: "center", fontSize: "13px" };

/** Fetches a file through the app (so it is signed in) and saves it under the name the server gives. */
async function downloadFile(path) {
  const response = await fetch(path);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    return { errors: body?.errors ?? [`Download failed (${response.status}); try again`] };
  }
  const name = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1];
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name ?? "cfs-options.xlsx";
  link.click();
  URL.revokeObjectURL(url);
  const note = response.headers.get("x-export-note");
  return { note: note ? decodeURIComponent(note) : null };
}

/** A button's download: busy, and what the server said about it. */
export function useDownload() {
  const [state, setState] = useState({ busy: false, errors: null, note: null });
  const start = async (path) => {
    setState({ busy: true, errors: null, note: null });
    let result;
    try {
      result = await downloadFile(path);
    } catch {
      result = { errors: ["Download failed; check the connection and try again"] };
    }
    setState({ busy: false, errors: null, note: null, ...result });
  };
  return { ...state, start };
}

export function DownloadProblems({ errors }) {
  if (!errors) return null;
  return (
    <s-banner tone="critical" heading="Nothing was downloaded">
      <s-unordered-list>
        {errors.map((error) => (
          <s-list-item key={error}>{error}</s-list-item>
        ))}
      </s-unordered-list>
    </s-banner>
  );
}

/** How many there are to export, and the size of one file, or null while being counted. */
function useCount(path) {
  const [answer, setAnswer] = useState(null);
  useEffect(() => {
    if (!path) return undefined;
    let current = true;
    setAnswer(null);
    fetch(path)
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => current && setAnswer(body))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [path]);
  return answer;
}

/** Offered only when there is more than one file's worth: "101 to 200". */
function Range({ total, part, onChange }) {
  if (!total || total.count <= total.perFile) return null;
  const parts = Array.from({ length: Math.ceil(total.count / total.perFile) }, (_, i) => i + 1);
  return (
    <label style={LABEL}>
      <span>Which ones ({total.perFile} to a file)</span>
      <select style={FIELD} value={part} onChange={(e) => onChange(e.target.value)}>
        {parts.map((n) => (
          <option key={n} value={n}>
            {(n - 1) * total.perFile + 1} to {Math.min(n * total.perFile, total.count)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Download({ label, path }) {
  const download = useDownload();
  return (
    <>
      <s-stack direction="inline" gap="base">
        <Button loading={download.busy || undefined} onClick={() => download.start(path())}>
          {label}
        </Button>
      </s-stack>
      <DownloadProblems errors={download.errors} />
      {download.note && <s-banner tone="info" heading={download.note} />}
    </>
  );
}

function Field({ label, value, onChange, ...input }) {
  return (
    <label style={LABEL}>
      <span>{label}</span>
      <input style={FIELD} value={value} onChange={(e) => onChange(e.target.value)} {...input} />
    </label>
  );
}

function ProductExport({ vendors }) {
  const [brand, setBrand] = useState("");
  const [part, setPart] = useState("1");
  const [other, setOther] = useState({ ids: "", type: "", collection: "" });
  const total = useCount(`/app/import/export?count=1&brand=${encodeURIComponent(brand)}`);
  const set = (name) => (value) => setOther((f) => ({ ...f, [name]: value }));
  const chosen = other.ids || other.type || other.collection;
  return (
    <s-stack direction="block" gap="base">
      <label style={LABEL}>
        <span>Brand</span>
        <select
          style={FIELD}
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPart("1");
          }}
        >
          <option value="">All brands</option>
          {vendors.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <s-text>{total ? `${total.count.toLocaleString("en-GB")} products` : "Counting…"}</s-text>
      {!chosen && <Range total={total} part={part} onChange={setPart} />}
      <details>
        <summary>Only some products (by ID, type or collection)</summary>
        <s-stack direction="block" gap="base">
          <Field label="Product IDs" value={other.ids} onChange={set("ids")} placeholder="146477, 69733" />
          <Field label="Product type" value={other.type} onChange={set("type")} />
          <Field label="Collection" value={other.collection} onChange={set("collection")} />
        </s-stack>
      </details>
      <Download
        label="Download products and variants"
        path={() => `/app/import/export?${new URLSearchParams({ ...other, brand, part: chosen ? "1" : part })}`}
      />
    </s-stack>
  );
}

function CollectionExport() {
  const [part, setPart] = useState("1");
  const total = useCount("/app/import/export?count=1&kind=collections");
  return (
    <s-stack direction="block" gap="base">
      <s-text>{total ? `${total.count.toLocaleString("en-GB")} collections` : "Counting…"}</s-text>
      <Range total={total} part={part} onChange={setPart} />
      <Download label="Download collections" path={() => `/app/import/export?kind=collections&part=${part}`} />
    </s-stack>
  );
}

function OptionExport() {
  const [ids, setIds] = useState("");
  return (
    <s-stack direction="block" gap="base">
      <Field label="Product IDs (up to 100)" value={ids} onChange={setIds} placeholder="146477, 69733" />
      <Download label="Download options" path={() => `/app/import/current?ids=${encodeURIComponent(ids)}`} />
    </s-stack>
  );
}

export function ExportSection({ tab, vendors }) {
  return (
    <s-section heading="Export">
      {tab === "products" && <ProductExport vendors={vendors} />}
      {tab === "collections" && <CollectionExport />}
      {tab === "options" && <OptionExport />}
    </s-section>
  );
}

/** choice: { active, channels: [publication IDs] }. channels: the shop's, or null without permission. */
export function PublishChoice({ tab, channels, choice, onChange }) {
  const all = channels?.length > 0 && choice.channels.length === channels.length;
  const toggle = (id, on) =>
    onChange({ ...choice, channels: on ? [...choice.channels, id] : choice.channels.filter((c) => c !== id) });
  const box = (label, checked, change) => (
    <label key={label} style={CHECK}>
      <input type="checkbox" checked={checked} onChange={(e) => change(e.target.checked)} />
      {label}
    </label>
  );
  return (
    <s-stack direction="block" gap="small-200">
      {tab !== "collections" &&
        box("Make the products active", choice.active, (active) => onChange({ ...choice, active }))}
      {channels ? (
        <>
          <s-text>Publish to</s-text>
          {box("All sales channels", all, (on) => onChange({ ...choice, channels: on ? channels.map((c) => c.id) : [] }))}
          {channels.map((c) => box(c.name, choice.channels.includes(c.id), (on) => toggle(c.id, on)))}
        </>
      ) : (
        <s-text>To publish to sales channels from here, the app needs the publishing permission.</s-text>
      )}
    </s-stack>
  );
}
