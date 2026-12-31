// Shows the variants that are really choices, and deletes them after a backup and a confirmation.
import { useState } from "react";
import { backupCsv } from "./froogle-remove.js";
import Button from "../ui/button.jsx";

function download(name, text) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** removals and backup: from the app. send(ids) deletes them and resolves { deleted, failed }. */
export function RemoveSection({ removals, backup, send }) {
  const [saved, setSaved] = useState(false);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [error, setError] = useState(null);
  const ids = removals.flatMap((r) => r.variants.map((v) => v.id));
  // Nothing is deleted that the backup does not hold.
  const complete = backup.length === ids.length;

  const remove = async () => {
    setError(null);
    setBusy(true);
    try {
      setOutcome(await send(ids));
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  if (outcome)
    return (
      <s-section heading="Next: import the options">
        <s-stack direction="block" gap="base">
          <s-banner
            tone={outcome.failed.length ? "warning" : "success"}
            heading={`Deleted ${outcome.deleted} of ${ids.length} variants`}
          >
            {outcome.failed.length > 0 && (
              <s-unordered-list>
                {outcome.failed.map((f, i) => (
                  <s-list-item key={i}>
                    {f.name}: {f.reason}
                  </s-list-item>
                ))}
              </s-unordered-list>
            )}
          </s-banner>
          <s-ordered-list>
            <s-list-item>Open the Options tab above.</s-list-item>
            <s-list-item>Choose the options.xlsx file you downloaded here, and import it.</s-list-item>
            <s-list-item>Open each product in your shop and check the sizes and choices.</s-list-item>
          </s-ordered-list>
        </s-stack>
      </s-section>
    );

  return (
    <s-section heading={`Remove ${ids.length} variants before importing`}>
      <s-stack direction="block" gap="base">
        <s-paragraph>
          These are fabrics or accessories listed as variants. Download options.xlsx above and the backup below first:
          once the variants are gone, a new file cannot read their shop prices.
        </s-paragraph>
        {removals.map((r) => (
          <s-stack key={r.productId} direction="block" gap="small">
            <s-heading>
              {r.name || r.number}: {r.variants.length}
            </s-heading>
            <s-text>{r.variants.map((v) => `${v.title} (£${v.price}, ${v.sku})`).join(" · ")}</s-text>
          </s-stack>
        ))}
        <s-stack direction="inline" gap="base">
          <Button
            disabled={!complete || undefined}
            onClick={() => {
              download("removed-variants-backup.csv", backupCsv(backup));
              setSaved(true);
            }}
          >
            Download backup
          </Button>
        </s-stack>
        {!complete && <s-banner tone="critical" heading="The backup is incomplete. Make the options file again." />}
        <s-checkbox
          label={`I have options.xlsx and the backup. Permanently delete these ${ids.length} variants.`}
          disabled={!saved || undefined}
          checked={sure || undefined}
          onChange={(event) => setSure(event.target.checked)}
        />
        <s-stack direction="inline" gap="base">
          <Button tone="critical" disabled={!(saved && sure) || undefined} loading={busy ? true : undefined} onClick={remove}>
            Delete {ids.length} variants
          </Button>
        </s-stack>
        {error && <s-banner tone="critical" heading={error} />}
      </s-stack>
    </s-section>
  );
}
