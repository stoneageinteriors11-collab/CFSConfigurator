// Preview and import of one file for the bulk upload, answering as JSON. The same checks as the
// Import page's own tabs.
import db from "../db.server";
import { authenticate } from "../shopify.server";
import { backgroundRunnerFor } from "../import/background.server.js";
import { MAX_FILE_BYTES, previewImport } from "../import/preview.server.js";
import { publishChoice } from "../import/publish.server.js";
import { staffFrom } from "../import/staff.server.js";
import { startImport } from "../import/start-import.server.js";

export const action = async ({ request }) => {
  const { admin, session, sessionToken } = await authenticate.admin(request);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isInteger(length) || length <= 0 || length > MAX_FILE_BYTES + 64 * 1024)
    return Response.json({ errors: ["The file is missing or too large"] }, { status: 400 });
  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return Response.json({ errors: ["No file"] }, { status: 400 });
  // eslint-disable-next-line no-undef
  const bytes = Buffer.from(await file.arrayBuffer());
  const only = String(form.get("tab"));
  if (form.get("intent") !== "import") {
    const { importable, errors } = await previewImport(admin.graphql, bytes, { only });
    return Response.json({ importable, errors });
  }
  const staff = staffFrom(session, sessionToken);
  return Response.json(
    await startImport({
      db,
      graphql: admin.graphql,
      shop: session.shop,
      bytes,
      only,
      publish: publishChoice(form),
      fileName: `bulk ${file.name}`,
      createdBy: staff.id,
      createdByName: staff.name,
      runInBackground: backgroundRunnerFor(session.shop),
    }),
  );
};
