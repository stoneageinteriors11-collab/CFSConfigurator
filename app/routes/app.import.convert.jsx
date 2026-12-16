// Converts the CFS rows the browser picked into upload files. Nothing in the shop is changed.
import { authenticate } from "../shopify.server";
import { buildFiles, MAX_IDS } from "../convert/build.js";
import { FILES } from "../convert/pick.js";
import { downloadPicture, isDrawing } from "../import/picture-check.server.js";

const refuse = (message) => Response.json({ errors: [message] }, { status: 400 });

export const action = async ({ request }) => {
  await authenticate.admin(request);
  const data = await request.json();
  if (!Array.isArray(data.ids) || !data.ids.length || data.ids.length > MAX_IDS)
    return refuse(`Give 1 to ${MAX_IDS} product IDs`);
  if (!["sale", "regular"].includes(data.mode) || FILES.some((f) => !Array.isArray(data[f.key])))
    return refuse("The files were not read correctly; try again");
  const result = await buildFiles(data, {
    works: (url) => downloadPicture(url).then(() => true, () => false),
    isDrawing: async (url) => isDrawing(await downloadPicture(url)),
  });
  return Response.json({
    ...result,
    files: result.files.map((f) => ({ name: f.name, data: f.bytes.toString("base64") })),
  });
};
