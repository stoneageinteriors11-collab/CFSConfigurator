// The Add Brand page: the form laid out like the CFS page, and the list of brands.
import { useRef, useState } from "react";
import { useRevalidator } from "react-router";
import { CATEGORIES, SECTIONS } from "./fields.js";
import Button from "../ui/button.jsx";

const INPUT = { font: "inherit", padding: "8px 10px", borderRadius: "8px", border: "1px solid #c9cccf", width: "100%", boxSizing: "border-box" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px", fontWeight: 600 };
const CARD = { border: "1px solid #e1e3e5", borderRadius: "12px", background: "#fff", overflow: "hidden" };
const HEAD = { padding: "10px 16px", background: "#e8eef5", fontWeight: 700, fontSize: "14px" };

function Control({ field }) {
  const { name, type, options } = field;
  if (type === "textarea" || type === "html")
    return <textarea name={name} rows={type === "html" ? 8 : 4} maxLength={field.max} style={INPUT} />;
  if (type === "select")
    return (
      <select name={name} style={INPUT} defaultValue="">
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  if (type === "image") return <input type="file" name={name} accept="image/*" />;
  if (type === "categories")
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
        {CATEGORIES.map(([id, label]) => (
          <label key={id} style={{ ...INPUT, display: "flex", gap: "8px", alignItems: "center", fontWeight: 400 }}>
            <input type="checkbox" name={name} value={id} />
            {label}
          </label>
        ))}
      </div>
    );
  return <input name={name} type={type} maxLength={field.max} style={INPUT} />;
}

function Field({ field }) {
  if (field.type === "checkbox")
    return (
      <label style={{ ...INPUT, display: "flex", gap: "8px", alignItems: "center", background: "#f6f7f8" }}>
        <input type="checkbox" name={field.name} />
        <span>
          <strong>{field.label}</strong>
          {field.hint && <small style={{ display: "block", fontWeight: 400 }}>{field.hint}</small>}
        </span>
      </label>
    );
  return (
    <label style={LABEL}>
      <span>
        {field.label}
        {field.required && " *"}
        {field.type === "image" && field.size && <small style={{ fontWeight: 400 }}> {field.size}</small>}
      </span>
      <Control field={field} />
    </label>
  );
}

function Section({ section }) {
  return (
    <div style={CARD}>
      <div style={HEAD}>
        {section.title}
        {section.note && <small style={{ color: "#c0392b", marginLeft: "8px", fontWeight: 400 }}>{section.note}</small>}
      </div>
      <div style={{ padding: "16px", display: "grid", gap: "14px" }}>
        {section.fields.map((field) => (
          <Field key={field.name} field={field} />
        ))}
        {section.id === "display" && (
          <div>
            <Button>Update Products</Button>
          </div>
        )}
        {section.id === "pricing" && (
          <div>
            <Button>Update Supplier Price</Button>
          </div>
        )}
      </div>
    </div>
  );
}

async function post(form) {
  try {
    const response = await fetch("/app/brands/action", { method: "POST", body: form });
    return (await response.json().catch(() => null)) ?? { errors: [`The app answered ${response.status}`] };
  } catch {
    return { errors: ["The app could not be reached; try again"] };
  }
}

function BrandList({ brands, canWrite, onSync, syncing }) {
  const noId = brands.filter((b) => b.brandId === null).length;
  return (
    <s-section heading={`Brands (${brands.length})`}>
      <s-paragraph>
        The vendors in Shopify and the brands added here.
        {noId > 0 && ` ${noId} vendors have no Brand ID yet; load the CFS brands file below to give them one.`}
      </s-paragraph>
      <div style={{ maxHeight: "320px", overflow: "auto", fontSize: "13px" }}>
        {[...brands].reverse().map((b) => (
          <div key={b.brandId ?? `vendor-${b.name}`} style={{ display: "flex", gap: "12px", padding: "4px 0", borderBottom: "1px solid #eee" }}>
            <span style={{ width: "48px", color: "#6d7175" }}>{b.brandId ?? "–"}</span>
            <span style={{ flex: 1 }}>{b.name}</span>
            {b.syncError && (
              <span style={{ color: "#c0392b" }}>
                Not in Shopify yet: {b.syncError}{" "}
                {canWrite && (
                  <Button loading={syncing === b.brandId || undefined} onClick={() => onSync(b.brandId)}>
                    Sync again
                  </Button>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
    </s-section>
  );
}

function LoadBrands({ canWrite, onLoaded }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(null);
  const load = async () => {
    const file = input.current?.files?.[0];
    if (!file) return setAnswer({ errors: ["Choose the CFS brands file first"] });
    setBusy(true);
    setAnswer(null);
    const form = new FormData();
    form.set("intent", "load");
    form.set("file", file);
    setAnswer(await post(form));
    setBusy(false);
    onLoaded();
  };
  return (
    <s-section heading="Load CFS brands">
      <s-paragraph>
        Once: gives each existing brand its CFS Brand ID in Shopify. Choose the CFS brands export (.xlsx or .csv). It
        needs the columns iBrandId and vTitle. Loading it again changes nothing that is already right.
      </s-paragraph>
      <input ref={input} type="file" accept=".xlsx,.csv" />
      <div style={{ marginTop: "8px" }}>
        <Button loading={busy || undefined} disabled={!canWrite || undefined} onClick={load}>
          Load CFS brands
        </Button>
      </div>
      {answer?.errors && (
        <s-banner tone="critical" heading="Nothing was loaded">
          <s-unordered-list>
            {answer.errors.map((e) => (
              <s-list-item key={e}>{e}</s-list-item>
            ))}
          </s-unordered-list>
        </s-banner>
      )}
      {answer?.loaded && (
        <s-banner
          tone={answer.loaded.failed.length ? "warning" : "success"}
          heading={`${answer.loaded.made} brands are in Shopify${answer.loaded.failed.length ? `, ${answer.loaded.failed.length} failed` : ""}`}
        >
          {answer.loaded.failed.slice(0, 10).join("; ")}
        </s-banner>
      )}
    </s-section>
  );
}

export function BrandPage({ canWrite, brands, nextId }) {
  const formRef = useRef(null);
  const revalidator = useRevalidator();
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(null);
  const [answer, setAnswer] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const add = async (event) => {
    event.preventDefault();
    setBusy(true);
    setAnswer(null);
    const result = await post(new FormData(formRef.current));
    setBusy(false);
    setAnswer(result);
    if (result.brandId) {
      setFormKey((k) => k + 1);
      revalidator.revalidate();
    }
  };

  const sync = async (brandId) => {
    setSyncing(brandId);
    const form = new FormData();
    form.set("intent", "sync");
    form.set("brandId", String(brandId));
    setAnswer(await post(form));
    setSyncing(null);
    revalidator.revalidate();
  };

  return (
    <s-page heading="Brands">
      <s-section heading="Add Brand">
        <s-paragraph>
          Next Brand ID: <strong>{nextId}</strong>. It is given when you press Add Brand. Fields marked * are required.
        </s-paragraph>
        {!canWrite && <s-banner tone="warning" heading="Saving is not switched on for this store" />}
        {answer?.errors && (
          <s-banner tone="critical" heading="Not saved">
            <s-unordered-list>
              {answer.errors.map((e) => (
                <s-list-item key={e}>{e}</s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        )}
        {answer?.brandId && !answer.syncError && (
          <s-banner tone="success" heading={`Brand ${answer.brandId}, ${answer.name}, is saved`} />
        )}
        {answer?.brandId && answer.syncError && (
          <s-banner tone="warning" heading={`Brand ${answer.brandId} is saved, but not in Shopify yet`}>
            {answer.syncError}
          </s-banner>
        )}
        <form ref={formRef} key={formKey} onSubmit={add}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "16px", alignItems: "start" }}>
            {["left", "right"].map((column) => (
              <div key={column} style={{ display: "grid", gap: "16px" }}>
                {SECTIONS.filter((s) => s.column === column).map((s) => (
                  <Section key={s.id} section={s} />
                ))}
              </div>
            ))}
          </div>
          <div style={{ marginTop: "16px", display: "flex", justifyContent: "flex-end" }}>
            <button
              type="submit"
              disabled={!canWrite || busy}
              style={{ font: "inherit", fontWeight: 600, padding: "10px 28px", borderRadius: "8px", border: 0, background: "#334155", color: "#fff", cursor: busy ? "wait" : "pointer" }}
            >
              {busy ? "Saving…" : "Add Brand"}
            </button>
          </div>
        </form>
      </s-section>
      <BrandList brands={brands} canWrite={canWrite} onSync={sync} syncing={syncing} />
      <LoadBrands canWrite={canWrite} onLoaded={() => revalidator.revalidate()} />
    </s-page>
  );
}
