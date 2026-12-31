// Under the Products tab: make the file that links colours.
import { useState } from "react";
import { DownloadProblems, useDownload } from "./panels.jsx";
import Button from "../ui/button.jsx";

const FIELD = { font: "inherit", padding: "6px 8px", borderRadius: "8px", border: "1px solid #8a8a8a" };
const LABEL = { display: "grid", gap: "4px", fontSize: "13px" };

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
        <Button
          loading={download.busy || undefined}
          disabled={!text.trim() || undefined}
          onClick={() => download.start(`/app/import/helpers?${new URLSearchParams({ colours: text })}`)}
        >
          Download the colours file
        </Button>
      </s-stack>
      <DownloadProblems errors={download.errors} />
    </s-stack>
  );
}

export function HelpersSection() {
  return (
    <>
      <s-section heading="Link colours">
        <LinkColours />
      </s-section>
    </>
  );
}
