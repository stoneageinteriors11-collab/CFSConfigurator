import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { downloadPicture, isDrawing, isPublicAddress } from "../../app/import/picture-check.server.js";

const picture = (background, inner) => {
  const image = sharp({ create: { width: 200, height: 200, channels: 3, background } });
  if (inner) image.composite([{ input: { create: { width: 100, height: 100, channels: 3, background: inner } }, left: 50, top: 50 }]);
  return image.png().toBuffer();
};
const WHITE = { r: 255, g: 255, b: 255 };
const WOOD = { r: 150, g: 100, b: 60 };
const publicHost = async () => [{ address: "93.184.216.34" }];
const respond = (body, init) => async () => new Response(body, init);

test("a white border is a drawing, anything else is a photo", async () => {
  assert.equal(await isDrawing(await picture(WHITE, WOOD)), true);
  assert.equal(await isDrawing(await picture(WOOD)), false);
});

test("a tightly cropped drawing is still a drawing", async () => {
  // Wide bars reach every edge, so little of the border is white; the corners and most of the rest are.
  const bar = (width, height) => ({ create: { width, height, channels: 3, background: WOOD } });
  const cropped = await sharp({ create: { width: 200, height: 200, channels: 3, background: WHITE } })
    .composite([
      { input: bar(150, 12), left: 25, top: 0 },
      { input: bar(150, 12), left: 25, top: 188 },
      { input: bar(12, 150), left: 0, top: 25 },
      { input: bar(12, 150), left: 188, top: 25 },
    ])
    .png()
    .toBuffer();
  assert.equal(await isDrawing(cropped), true);
  // A dimension line or shadow often fills one corner.
  const oneCorner = await sharp(cropped).composite([{ input: bar(20, 20), left: 0, top: 180 }]).png().toBuffer();
  assert.equal(await isDrawing(oneCorner), true);
});

test("white corners on a mostly dark picture is a photo", async () => {
  assert.equal(await isDrawing(await sharp(await picture(WOOD)).composite([{ input: { create: { width: 20, height: 20, channels: 3, background: WHITE } }, left: 0, top: 0 }]).png().toBuffer()), false);
});

test("a picture with a clear background on transparency counts as white", async () => {
  const clear = await sharp({ create: { width: 50, height: 50, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .png()
    .toBuffer();
  assert.equal(await isDrawing(clear), true);
});

test("private and local addresses are refused", () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
    assert.equal(isPublicAddress(ip), false, ip);
  for (const ip of ["93.184.216.34", "2606:2800:220:1:248:1893:25c8:1946"]) assert.equal(isPublicAddress(ip), true, ip);
});

test("downloads an https picture", async () => {
  const bytes = await downloadPicture("https://example.com/a.jpg", { lookup: publicHost, fetch: respond("abc") });
  assert.equal(String(bytes), "abc");
});

test("refuses other links, private hosts, errors, redirects to private hosts and huge files", async () => {
  const ok = { lookup: publicHost, fetch: respond("abc") };
  await assert.rejects(downloadPicture("http://example.com/a.jpg", ok), /https/);
  await assert.rejects(downloadPicture("not a link", ok), /https/);
  await assert.rejects(
    downloadPicture("https://internal/a.jpg", { ...ok, lookup: async () => [{ address: "10.0.0.1" }] }),
    /not allowed/,
  );
  await assert.rejects(downloadPicture("https://example.com/a.jpg", { ...ok, fetch: respond("", { status: 404 }) }), /404/);
  await assert.rejects(
    downloadPicture("https://example.com/a.jpg", {
      lookup: publicHost,
      fetch: respond(null, { status: 302, headers: { location: "http://127.0.0.1/x" } }),
    }),
    /https/,
  );
  await assert.rejects(downloadPicture("https://example.com/a.jpg", { ...ok, maxBytes: 2 }), /too large/);
});
