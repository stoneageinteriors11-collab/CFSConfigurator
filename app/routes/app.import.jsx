// Options import: upload a sheet, preview it, then import it into Shopify.
import { useRef, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import db from "../db.server";
import { authenticate } from "../shopify.server";
import { backgroundRunnerFor } from "../import/background.server.js";
import { staffFrom } from "../import/staff.server.js";
import { MAX_FILE_BYTES, previewImport } from "../import/preview.server.js";
import { writesAllowed } from "../import/import-run.server.js";
import { ConvertPanel } from "../convert/convert-panel.jsx";
import { RunProgress } from "../import/run-progress.jsx";
import { startImport } from "../import/start-import.server.js";
import { money } from "../orders/format.js";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  return { canWrite: writesAllowed(session.shop) };
};

const refused = (message) => ({
  importable: false,
  errors: [{ sheet: null, row: null, message }],
  products: [],
});

export const action = async ({ request }) => {
  const { admin, session, sessionToken } = await authenticate.admin(request);
  const staff = staffFrom(session, sessionToken);
  const params = new URL(request.url).searchParams;
  const importing = params.get("intent") === "import";
  const only = params.get("tab") ?? undefined;
  // Refuse a very large upload before reading it into memory. The request must state its size:
  // Node's HTTP server never reads more body than the stated length, and browsers always state it
  // for a file upload.
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length <= 0)
    return refused("Choose an Excel (.xlsx) file first");
  if (length > MAX_FILE_BYTES + 64 * 1024)
    return refused("The file is larger than 5 MB");
  const file = (await request.formData()).get("file");
  if (!file || typeof file === "string" || file.size === 0)
    return refused("Choose an Excel (.xlsx) file first");
  // eslint-disable-next-line no-undef
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!importing) return previewImport(admin.graphql, bytes, { only });
  // The file is checked again in full before anything is written.
  return startImport({
    db,
    graphql: admin.graphql,
    shop: session.shop,
    bytes,
    only,
    fileName: file.name,
    createdBy: staff.id,
    createdByName: staff.name,
    runInBackground: backgroundRunnerFor(session.shop),
  });
};

const messageOf = (problem) => problem.message ?? problem;

/** Fetches the sample through the app (so it is signed in) and saves it. */
/**
 * Fetches a file through the app (so it is signed in) and saves it under the name the server gives.
 * Returns { errors } with the problems the server explained, or { note } about what was saved.
 */
async function downloadFile(path) {
  const response = await fetch(path);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    return { errors: body?.errors ?? [`Download failed (${response.status}); try again`] };
  }
  const name = /filename="([^"]+)"/.exec(
    response.headers.get("content-disposition") ?? "",
  )?.[1];
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name ?? "cfs-options.xlsx";
  link.click();
  URL.revokeObjectURL(url);
  const note = response.headers.get("x-export-note");
  return { note: note ? decodeURIComponent(note) : null };
}

/** A button that downloads a file, showing the server's problems underneath when it refuses. */
function useDownload() {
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

function DownloadProblems({ errors }) {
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

const place = (error) =>
  [error.sheet, error.row ? `row ${error.row}` : null]
    .filter(Boolean)
    .join(", ") || "Whole file";

function Problems({ errors }) {
  return (
    <s-section heading={`Problems (${errors.length})`} padding="none">
      <s-table>
        <s-table-header-row>
          <s-table-header listSlot="labeled">Where</s-table-header>
          <s-table-header listSlot="labeled">Product</s-table-header>
          <s-table-header listSlot="primary">Problem</s-table-header>
        </s-table-header-row>
        <s-table-body>
          {errors.map((error, index) => (
            <s-table-row key={index}>
              <s-table-cell>{place(error)}</s-table-cell>
              <s-table-cell>{error.product ?? "–"}</s-table-cell>
              <s-table-cell>{error.message}</s-table-cell>
            </s-table-row>
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}

// A plain table, so the product's one scroll box does all the scrolling: the Choice column and
// the header row stay in view, and every group uses the same size columns.
const CHOICE_WIDTH = 240;
const SIZE_WIDTH = 120;
const CELL = {
  padding: "6px 10px",
  borderBottom: "1px solid #e3e3e3",
  textAlign: "right",
  whiteSpace: "nowrap",
};
const SIZE_HEADER = {
  ...CELL,
  width: `${SIZE_WIDTH}px`,
  whiteSpace: "normal",
  verticalAlign: "bottom",
};
const STICKY_TOP = {
  position: "sticky",
  top: 0,
  background: "#f7f7f7",
  zIndex: 1,
};
const CHOICE_CELL = {
  ...CELL,
  textAlign: "left",
  whiteSpace: "normal",
  width: `${CHOICE_WIDTH}px`,
  position: "sticky",
  left: 0,
  background: "#fff",
};

/** Every size offered anywhere on the product, in the order Shopify lists them. */
function sizesOf(product) {
  const sizes = [];
  for (const group of product.groups) {
    for (const choice of group.choices) {
      for (const price of choice.prices) {
        if (!sizes.some((s) => s.sizeId === price.sizeId)) sizes.push(price);
      }
    }
  }
  return sizes;
}

function GroupTable({ group, sizes }) {
  const rule = [
    group.kind === "accessory"
      ? `Add-on, up to ${group.maxQuantity} each`
      : "Choose one",
    group.required ? "required" : "optional",
    group.after ? `after "${group.after}"` : null,
  ]
    .filter(Boolean)
    .join(", ");

  // The table's real width, so the box scrolls sideways instead of squeezing the columns.
  const width = `${CHOICE_WIDTH + SIZE_WIDTH * sizes.length}px`;
  return (
    <>
      <div
        style={{
          display: "inline-block",
          position: "sticky",
          left: 0,
          fontWeight: 600,
          padding: "12px 10px 6px",
        }}
      >
        {group.name} ({rule})
      </div>
      <table
        style={{
          borderCollapse: "separate",
          borderSpacing: 0,
          fontSize: "13px",
          tableLayout: "fixed",
          width,
          minWidth: width,
        }}
      >
        <thead>
          <tr>
            <th
              scope="col"
              style={{ ...CHOICE_CELL, ...STICKY_TOP, left: 0, zIndex: 2 }}
            >
              Choice
            </th>
            {sizes.map((size) => (
              <th
                key={size.sizeId}
                scope="col"
                style={{ ...SIZE_HEADER, ...STICKY_TOP }}
                title={size.sizeTitle}
              >
                {size.sizeTitle}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {group.choices.map((choice) => (
            <tr key={choice.cfsId}>
              <th scope="row" style={{ ...CHOICE_CELL, fontWeight: 400 }}>
                {choice.label}
              </th>
              {sizes.map((size) => {
                const price = choice.prices.find(
                  (p) => p.sizeId === size.sizeId,
                );
                return (
                  <td
                    key={size.sizeId}
                    style={{ ...CELL, color: price ? undefined : "#8a8a8a" }}
                  >
                    {price ? money(price.cents, "GBP") : "Not offered"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Changes({ changes }) {
  return (
    <s-unordered-list>
      {changes.map((c, i) => (
        <s-list-item key={i}>
          {c.label}: {c.from || "(empty)"} → {c.to || "(empty)"}
        </s-list-item>
      ))}
    </s-unordered-list>
  );
}

function CollectionsPreview({ collections }) {
  const status = (c) => {
    if (!c.exists) return "will be created, not published";
    return c.changes.length ? `${c.changes.length} change${c.changes.length === 1 ? "" : "s"}` : "no changes";
  };
  return (
    <s-section heading={`Collections (${collections.length})`}>
      <s-stack direction="block" gap="small">
        {collections.map((c) => (
          <s-stack direction="block" key={c.name}>
            <s-text>
              {c.name}: {status(c)}
            </s-text>
            {c.changes.length > 0 && <Changes changes={c.changes} />}
          </s-stack>
        ))}
      </s-stack>
    </s-section>
  );
}

function NewProduct({ product }) {
  return (
    <s-banner tone="info" heading={`Will be created as a draft, with ${product.photos} photo${product.photos === 1 ? "" : "s"}`}>
      <s-unordered-list>
        {product.variants.map((v) => (
          <s-list-item key={v.sizeId}>
            {v.name}: £{v.price}
            {v.compareAt ? ` (was £${v.compareAt})` : ""} · {v.sku}
          </s-list-item>
        ))}
      </s-unordered-list>
    </s-banner>
  );
}

/** Ready only when the product has no problems in the sheet and the shop could sell it. */
const isReady = (product) =>
  product.problems.length === 0 && product.check?.ready === true;

/** Where each size picture will show, so a wrong decision is seen before importing. */
function SizePictures({ pictures }) {
  const gallery = (p) => {
    if (!p.gallery) return p.drawing ? "No (drawing)" : "No (set in sheet)";
    if (p.kept) return "Size already has a picture, which is kept";
    return p.drawing ? "Yes (set in sheet)" : "Yes (photo)";
  };
  return (
    <s-section heading={`Size pictures (${pictures.length})`} padding="none">
      <s-table>
        <s-table-header-row>
          <s-table-header listSlot="primary">Size</s-table-header>
          <s-table-header listSlot="labeled">Picture</s-table-header>
          <s-table-header listSlot="labeled">In product gallery</s-table-header>
        </s-table-header-row>
        <s-table-body>
          {pictures.map((picture) => (
            <s-table-row key={picture.sizeId}>
              <s-table-cell>{picture.sizeTitle}</s-table-cell>
              <s-table-cell>
                <img
                  src={picture.url}
                  alt=""
                  referrerPolicy="no-referrer"
                  width="60"
                  height="60"
                  style={{ objectFit: "contain" }}
                />
              </s-table-cell>
              <s-table-cell>{gallery(picture)}</s-table-cell>
            </s-table-row>
          ))}
        </s-table-body>
      </s-table>
    </s-section>
  );
}

function ProductPreview({ product }) {
  const sizes = sizesOf(product);
  const ready = isReady(product);
  return (
    <s-stack direction="block" gap="base">
      <s-heading>
        {product.title ?? "Not found in Shopify"} (ID {product.cfsProductId})
      </s-heading>
      <s-stack direction="inline" gap="small-200">
        <s-badge tone={ready ? "success" : "critical"}>
          {ready
            ? product.unchanged
              ? "No changes"
              : "Ready to import"
            : `${product.problems.length} problem${product.problems.length === 1 ? "" : "s"}`}
        </s-badge>
        {product.check?.fromCents != null && (
          <s-text>From {money(product.check.fromCents, "GBP")}</s-text>
        )}
      </s-stack>
      {product.isNew && <NewProduct product={product} />}
      {product.changes?.length > 0 && (
        <s-banner tone="info" heading={`Will update ${product.changes.length} value${product.changes.length === 1 ? "" : "s"}`}>
          <Changes changes={product.changes} />
        </s-banner>
      )}
      {product.unchanged && (
        <s-banner
          tone="info"
          heading="No changes; this product will be skipped"
        />
      )}
      {product.problems.length > 0 && (
        <s-banner tone="critical" heading="Fix these rows for this product">
          <s-unordered-list>
            {product.problems.map((problem, i) => (
              <s-list-item key={i}>
                {place(problem)}: {problem.message}
              </s-list-item>
            ))}
          </s-unordered-list>
        </s-banner>
      )}
      {product.warnings?.length > 0 && (
        <s-banner tone="warning" heading="Check these">
          <s-unordered-list>
            {product.warnings.map((warning, i) => (
              <s-list-item key={i}>{warning}</s-list-item>
            ))}
          </s-unordered-list>
        </s-banner>
      )}
      {product.removed.length > 0 && (
        <s-banner
          tone="warning"
          heading={`Will remove ${product.removed.length} choices not in the sheet`}
        >
          {product.removed.join(", ")}
        </s-banner>
      )}
      {product.pictures?.length > 0 && <SizePictures pictures={product.pictures} />}
      {/* A scrolling area must be focusable so it can be scrolled from the keyboard. */}
      {product.groups.length > 0 && (
        <div
          role="region"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label={`Choices and prices for ${product.title}`}
          style={{
            maxHeight: "480px",
            overflow: "auto",
            border: "1px solid #e3e3e3",
            borderRadius: "8px",
          }}
        >
          {product.groups.map((group) => (
            <GroupTable key={group.name} group={group} sizes={sizes} />
          ))}
        </div>
      )}
    </s-stack>
  );
}

const shortTitle = (title) => {
  if (!title) return "Not found";
  const plain = title
    .replace(/^CFS TEST - /, "")
    .replace(/ - Sizes Available$/, "");
  return plain.length > 32 ? `${plain.slice(0, 31)}…` : plain;
};

/** One tab per product; the tab strip scrolls sideways so any number of products fit. */
function ProductTabs({ products }) {
  // Open on the first product with a problem, if any.
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      products.findIndex((p) => !isReady(p)),
    ),
  );
  const withProblems = products.filter((p) => !isReady(p)).length;
  const index = Math.min(picked, products.length - 1);
  const product = products[index];
  return (
    <s-section
      heading={`Products (${products.length})${withProblems ? ` · ${withProblems} with problems` : ""}`}
    >
      <s-stack direction="block" gap="base">
        <div
          role="tablist"
          aria-label="Products in the sheet"
          style={{
            display: "flex",
            gap: "6px",
            overflowX: "auto",
            paddingBottom: "6px",
          }}
        >
          {products.map((p, i) => {
            const selected = i === index;
            return (
              <button
                key={p.cfsProductId}
                type="button"
                role="tab"
                aria-selected={selected}
                title={p.title ?? `CFS ${p.cfsProductId}`}
                onClick={() => setPicked(i)}
                style={{
                  flex: "0 0 auto",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: selected
                    ? "1px solid #303030"
                    : isReady(p)
                      ? "1px solid #d4d4d4"
                      : "1px solid #e8a39a",
                  background: selected ? "#303030" : "#fff",
                  color: selected ? "#fff" : "#303030",
                  cursor: "pointer",
                  fontSize: "13px",
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    color: isReady(p)
                      ? selected
                        ? "#fff"
                        : "#0c7a3e"
                      : selected
                        ? "#ffb3b3"
                        : "#c5280c",
                  }}
                >
                  {isReady(p)
                    ? p.unchanged
                      ? "="
                      : "✓"
                    : `✗ ${p.problems.length}`}
                </span>{" "}
                {shortTitle(p.title)} · {p.cfsProductId}
              </button>
            );
          })}
        </div>
        <div role="tabpanel">
          <ProductPreview key={product.cfsProductId} product={product} />
        </div>
      </s-stack>
    </s-section>
  );
}

const TABS = [
  {
    id: "products",
    label: "Products",
    intro:
      "Upload a Products sheet and a Variants sheet. New products are created as drafts. For a product already in the shop, changed prices and text are updated; photos are left as they are. A blank cell leaves a value as it is, and - clears it.",
    sample: "/app/import/sample?kind=new",
  },
  {
    id: "options",
    label: "Options",
    intro:
      "Upload a Groups sheet and a Choices sheet, and a Sizes sheet if sizes have pictures. For every product in the file, its options become exactly what the file says.",
    sample: "/app/import/sample",
  },
  {
    id: "collections",
    label: "Collections",
    intro:
      "Upload a Collections sheet. New collections take every product tagged with their name and are not published. For a collection already in the shop, its description and search text are updated.",
    sample: "/app/import/sample?kind=collections",
  },
];

const FIELD = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };

function Field({ label, value, onChange, ...input }) {
  return (
    <label style={{ display: "grid", gap: "4px", fontSize: "13px" }}>
      <span>{label}</span>
      <input style={FIELD} value={value} onChange={(e) => onChange(e.target.value)} {...input} />
    </label>
  );
}

function DownloadResult({ errors, note }) {
  return (
    <>
      <DownloadProblems errors={errors} />
      {note && <s-banner tone="info" heading={note} />}
    </>
  );
}

function ExportSection({ tab }) {
  const download = useDownload();
  const [fields, setFields] = useState({ ids: "", brand: "", type: "", collection: "", part: "1" });
  const set = (name) => (value) => setFields((f) => ({ ...f, [name]: value }));
  const path = () => {
    if (tab === "options") return `/app/import/current?ids=${encodeURIComponent(fields.ids)}`;
    const params = new URLSearchParams(tab === "collections" ? { kind: "collections", part: fields.part } : fields);
    return `/app/import/export?${params}`;
  };
  return (
    <s-section heading="Export">
      <s-stack direction="block" gap="base">
        <s-paragraph>
          {tab === "collections"
            ? "Get the collections as they are now, ready to edit and upload above. 100 to a file."
            : tab === "options"
              ? "Get products' options as they are now, ready to edit and upload above (up to 100 product IDs)."
              : "Get products as they are now, ready to edit and upload above. Give product IDs, or filter by brand, type or collection. 100 to a file."}
        </s-paragraph>
        {tab !== "collections" && (
          <Field label="Product IDs" value={fields.ids} onChange={set("ids")} placeholder="146477, 69733" />
        )}
        {tab === "products" && (
          <s-stack direction="inline" gap="base">
            <Field label="Brand" value={fields.brand} onChange={set("brand")} placeholder="Rauch" />
            <Field label="Product type" value={fields.type} onChange={set("type")} />
            <Field label="Collection" value={fields.collection} onChange={set("collection")} />
          </s-stack>
        )}
        {tab !== "options" && (
          <Field label="Part" type="number" min="1" value={fields.part} onChange={set("part")} />
        )}
        <s-stack direction="inline" gap="base">
          <s-button loading={download.busy || undefined} onClick={() => download.start(path())}>
            Export
          </s-button>
        </s-stack>
        <DownloadResult errors={download.errors} note={download.note} />
      </s-stack>
    </s-section>
  );
}

function ImportPanel({ tab, canWrite }) {
  const sample = useDownload();
  // Import re-sends the file, so only the file that was previewed may be imported.
  const fileInput = useRef(null);
  const previewer = useFetcher();
  const importer = useFetcher();
  const [previewed, setPreviewed] = useState(null);
  const [chosen, setChosen] = useState(null);
  // Which preview Import was pressed for, so a new preview can be imported again.
  const [previewCount, setPreviewCount] = useState(0);
  const [startedFor, setStartedFor] = useState(null);
  const answer = startedFor === previewCount ? importer.data : undefined;
  const signature = (file) => (file ? `${file.name}|${file.size}|${file.lastModified}` : null);
  const busy = previewer.state !== "idle";
  // The last preview is cleared the moment a new one starts, so nothing from the old file is shown.
  const result = busy ? undefined : previewer.data;
  const importing = importer.state !== "idle";
  const newCollections = result?.collections?.filter((c) => !c.exists).length ?? 0;
  const changedCollections = result?.collections?.filter((c) => c.changes.length).length ?? 0;
  const productCount = result?.products.filter((p) => !p.unchanged).length ?? 0;
  const toImport = productCount + newCollections + changedCollections;
  const nothingNew = result?.importable && !toImport;
  const counted = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const importLabel = [
    productCount && counted(productCount, "product"),
    newCollections + changedCollections && counted(newCollections + changedCollections, "collection"),
  ]
    .filter(Boolean)
    .join(" and ");
  const canImport =
    canWrite &&
    result?.importable &&
    toImport > 0 &&
    previewed !== null &&
    previewed === chosen &&
    !answer?.runId;
  const send = (fetcher, intent) => {
    const data = new FormData();
    data.set("file", fileInput.current.files[0]);
    fetcher.submit(data, {
      method: "post",
      action: `/app/import?tab=${tab.id}${intent}`,
      encType: "multipart/form-data",
    });
  };
  const preview = () => {
    if (!fileInput.current?.files[0]) return;
    setPreviewed(signature(fileInput.current.files[0]));
    setPreviewCount((count) => count + 1);
    send(previewer, "");
  };
  const startImporting = () => {
    setStartedFor(previewCount);
    send(importer, "&intent=import");
  };

  return (
    <>
      <s-section>
        <s-stack direction="block" gap="base">
          <s-paragraph>{tab.intro} Preview first: nothing in the shop changes until you press Import.</s-paragraph>
          <s-stack direction="inline" gap="base">
            <s-button loading={sample.busy || undefined} onClick={() => sample.start(tab.sample)}>
              Download sample
            </s-button>
          </s-stack>
          <DownloadProblems errors={sample.errors} />
          <s-stack direction="inline" gap="base">
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx"
              aria-label={`${tab.label} sheet (.xlsx)`}
              onChange={(event) => setChosen(signature(event.target.files[0]))}
            />
            <s-button variant="primary" loading={busy || undefined} onClick={preview}>
              Preview
            </s-button>
          </s-stack>
        </s-stack>
      </s-section>

      <ExportSection tab={tab.id} />

      {result && (
        <s-section>
          {nothingNew ? (
            <s-banner tone="info" heading="Nothing to import: the sheet matches the store" />
          ) : result.importable ? (
            <s-banner tone="success" heading={`Ready to import: ${importLabel}`}>
              Every row is correct.
              {canImport ? (
                <s-stack direction="block" gap="base">
                  <s-text>
                    Import writes to Shopify now.{" "}
                    {tab.id === "options"
                      ? "Each product is backed up first, and Import history can restore it."
                      : "Updates cannot be undone from here, so export first to keep a copy of the old values."}
                  </s-text>
                  <s-button variant="primary" loading={importing || undefined} onClick={startImporting}>
                    Import {importLabel}
                  </s-button>
                </s-stack>
              ) : (
                !answer?.runId && (
                  <s-text>
                    {canWrite
                      ? "Choose the file again and press Preview before importing."
                      : "Importing is not switched on for this store, so this is a preview only."}
                  </s-text>
                )
              )}
            </s-banner>
          ) : (
            <s-banner tone="critical" heading="Not ready: fix the problems below. Nothing has been changed." />
          )}
        </s-section>
      )}
      {answer?.errors && (
        <s-section>
          <s-banner tone="critical" heading="Not imported. Nothing has been changed.">
            <s-unordered-list>
              {answer.errors.map((problem, i) => (
                <s-list-item key={i}>{messageOf(problem)}</s-list-item>
              ))}
            </s-unordered-list>
          </s-banner>
        </s-section>
      )}
      {answer?.runId && (
        <s-section>
          <RunProgress runId={answer.runId} />
        </s-section>
      )}
      {result?.collections?.length > 0 && <CollectionsPreview collections={result.collections} />}
      {result && result.errors.length > 0 && <Problems errors={result.errors} />}
      {result && result.products.length > 0 && (
        <ProductTabs key={result.products.map((p) => p.cfsProductId).join()} products={result.products} />
      )}
    </>
  );
}

export default function ImportPage() {
  const { canWrite } = useLoaderData();
  const [tabId, setTab] = useState("products");
  const tab = TABS.find((t) => t.id === tabId);
  return (
    <s-page heading="Import and export">
      <s-section>
        <s-stack direction="inline" gap="small-200">
          {[...TABS, { id: "convert", label: "Convert from CFS" }].map((t) => (
            <s-button key={t.id} variant={t.id === tabId ? "primary" : "secondary"} onClick={() => setTab(t.id)}>
              {t.label}
            </s-button>
          ))}
        </s-stack>
      </s-section>
      {/* A new panel per tab, so one tab's file and preview never show under another. */}
      {tab ? <ImportPanel key={tab.id} tab={tab} canWrite={canWrite} /> : <ConvertPanel />}
    </s-page>
  );
}

export const headers = (headersArgs) => boundary.headers(headersArgs);
