// Drag pictures in; they go straight from the browser to Shopify's Files under their own names.
import { useRef, useState } from "react";

const CHUNK = 25;
const AT_ONCE = 3;

async function call(body) {
  const response = await fetch("/app/import/new-products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const answer = await response.json().catch(() => null);
  if (!response.ok) throw new Error(answer?.errors?.join("; ") ?? `The app answered ${response.status}`);
  return answer;
}

const sendOne = async (target, file) => {
  const form = new FormData();
  for (const { name, value } of target.parameters) form.append(name, value);
  form.append("file", file);
  const response = await fetch(target.url, { method: "POST", body: form });
  if (!response.ok) throw new Error(`${file.name} could not be uploaded`);
};

export function PicturesBox({ canWrite }) {
  const input = useRef(null);
  const [state, setState] = useState({ busy: false, done: 0, total: 0, skipped: 0, failed: [] });

  const upload = async (list) => {
    const files = [...list].filter((f) => /^image\//.test(f.type));
    if (!files.length) return;
    setState({ busy: true, done: 0, total: files.length, skipped: 0, failed: [] });
    const failed = [];
    let done = 0;
    let skipped = 0;
    try {
      const there = new Set();
      for (let i = 0; i < files.length; i += 200) {
        const { found } = await call({ intent: "pictures-check", names: files.slice(i, i + 200).map((f) => f.name) });
        found.forEach((n) => there.add(n));
      }
      const todo = files.filter((f) => !there.has(f.name));
      skipped = files.length - todo.length;
      done = skipped;
      setState((s) => ({ ...s, done, skipped }));
      const groups = [];
      for (let i = 0; i < todo.length; i += CHUNK) groups.push(todo.slice(i, i + CHUNK));
      let next = 0;
      const worker = async () => {
        while (next < groups.length) {
          const group = groups[next++];
          try {
            const { targets } = await call({ intent: "pictures-stage", files: group.map((f) => ({ name: f.name, type: f.type, size: f.size })) });
            await Promise.all(targets.map((t, i) => sendOne(t, group[i])));
            const result = await call({ intent: "pictures-commit", items: targets.map((t) => ({ name: t.name, resourceUrl: t.resourceUrl })) });
            failed.push(...result.failed);
            done += result.made;
          } catch (error) {
            failed.push(...group.map((f) => `${f.name}: ${error.message}`));
          }
          setState((s) => ({ ...s, done, failed: [...failed] }));
        }
      };
      await Promise.all(Array.from({ length: Math.min(AT_ONCE, groups.length) }, worker));
    } catch (error) {
      failed.push(error.message);
    }
    setState({ busy: false, done, total: files.length, skipped, failed });
  };

  return (
    <s-section heading="Pictures">
      <s-paragraph>
        Drag the picture files here (or choose them). They keep their exact file names, which is how the Gallery file
        finds them. Pictures already in Shopify are skipped. Thousands at once are fine.
      </s-paragraph>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (canWrite && !state.busy) upload(e.dataTransfer.files);
        }}
        style={{ border: "2px dashed #8a8a8a", borderRadius: "12px", padding: "24px", textAlign: "center" }}
      >
        <input ref={input} type="file" accept="image/*" multiple disabled={!canWrite || state.busy} onChange={(e) => upload(e.target.files)} />
        {state.total > 0 && (
          <p>
            {state.done} of {state.total} done{state.skipped ? ` (${state.skipped} were already in Shopify)` : ""}
            {state.busy ? "…" : ""}
          </p>
        )}
      </div>
      {state.failed.length > 0 && (
        <s-banner tone="critical" heading={`${state.failed.length} pictures were not added`}>
          <s-unordered-list>
            {state.failed.slice(0, 20).map((f) => (
              <s-list-item key={f}>{f}</s-list-item>
            ))}
          </s-unordered-list>
        </s-banner>
      )}
    </s-section>
  );
}
