// Under the Products tab: reserve new product IDs, and make the file that links colours.
import { useState } from "react";
import { DownloadProblems, useDownload } from "./panels.jsx";

const FIELD = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };

function ReserveIds({ canWrite }) {
  const [count, setCount] = useState("1");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(null);
  const reserve = async () => {
    setBusy(true);
    setAnswer(null);
    try {
      const form = new FormData();
      form.set("count", count);
      const response = await fetch("/app/import/helpers", { method: "POST", body: form });
      setAnswer((await response.json().catch(() => null)) ?? { errors: [`The app answered ${response.status}`] });
    } catch {
      setAnswer({ errors: ["The app could not be reached; try again"] });
    } finally {
      setBusy(false);
    }
  };
  return (
    <s-stack direction="block" gap="base">
      <s-paragraph>
        A new product needs a Product ID nobody has used. These are counted in the shop, so each is given out once.
      </s-paragraph>
      <label style={LABEL}>
        <span>How many (1 to 100)</span>
        <input style={FIELD} type="number" min="1" max="100" value={count} onChange={(e) => setCount(e.target.value)} />
      </label>
      <s-stack direction="inline" gap="base">
        <s-button loading={busy || undefined} disabled={!canWrite || undefined} onClick={reserve}>
          Get product IDs
        </s-button>
      </s-stack>
      {answer?.errors && <s-banner tone="critical" heading={answer.errors.join("; ")} />}
      {answer?.first && (
        <s-banner
          tone="success"
          heading={
            answer.first === answer.last
              ? `Use Product ID ${answer.first}`
              : `Use Product IDs ${answer.first} to ${answer.last}`
          }
        />
      )}
    </s-stack>
  );
}

function LinkColours() {
  const [text, setText] = useState("");
  const download = useDownload();
  return (
    <s-stack direction="block" gap="base">
      <s-paragraph>
        For products that are colours of one another, such as a Grey and a White table. Give each product ID and its
        colour. The file lists every colour on each product&apos;s page. Upload it on this tab to add them.
      </s-paragraph>
      <label style={LABEL}>
        <span>Product IDs and colours</span>
        <input style={FIELD} value={text} onChange={(e) => setText(e.target.value)} placeholder="2000001=White, 2000002=Grey" />
      </label>
      <s-stack direction="inline" gap="base">
        <s-button
          loading={download.busy || undefined}
          disabled={!text.trim() || undefined}
          onClick={() => download.start(`/app/import/helpers?${new URLSearchParams({ colours: text })}`)}
        >
          Download the colours file
        </s-button>
      </s-stack>
      <DownloadProblems errors={download.errors} />
    </s-stack>
  );
}

export function HelpersSection({ canWrite }) {
  return (
    <>
      <s-section heading="New product IDs">
        <ReserveIds canWrite={canWrite} />
      </s-section>
      <s-section heading="Link colours">
        <LinkColours />
      </s-section>
    </>
  );
}
