// Downloads a size picture and says whether it is a drawing or cut-out on white, or a photo.
// The border test is the one proven in variant-sync-tool. CFS size drawings are often cropped so
// tightly that the furniture reaches the edges, so a mostly white picture with three white corners
// counts too (a dimension line often fills the fourth).
import { lookup as dnsLookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import sharp from "sharp";

const WHITE_BORDER_MIN = 0.75;
const WHITE_WHOLE_MIN = 0.5;
const SIZE = 64;
const RING = 2;
const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 3;

// The server fetches links typed into a sheet, so it must never be pointed at itself or its network.
const PRIVATE = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["224.0.0.0", 3],
])
  PRIVATE.addSubnet(net, prefix, "ipv4");
// Node applies the IPv4 ranges to IPv4-mapped IPv6 addresses too.
for (const [net, prefix] of [
  ["::", 127],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
])
  PRIVATE.addSubnet(net, prefix, "ipv6");

export function isPublicAddress(address) {
  const family = isIP(address);
  return family !== 0 && !PRIVATE.check(address, `ipv${family}`);
}

async function checkedUrl(text, lookup) {
  let url = null;
  try {
    url = new URL(text);
  } catch {
    // reported below
  }
  if (url?.protocol !== "https:") throw new Error("the link must start with https://");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const found = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!found.length || !found.every((a) => isPublicAddress(a.address)))
    throw new Error("the link's address is not allowed");
  return url;
}

/** The picture's bytes. Throws, with a message for staff, when it cannot be fetched safely. */
export async function downloadPicture(link, { fetch: fetcher = fetch, lookup = dnsLookup, maxBytes = MAX_BYTES, method = "GET" } = {}) {
  let next = link;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const url = await checkedUrl(next, lookup);
    const response = await fetcher(url, { method, redirect: "manual", signal });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      next = new URL(location, url).href;
      continue;
    }
    if (!response.ok) throw new Error(`the link answered ${response.status}`);
    const chunks = [];
    let total = 0;
    for await (const chunk of response.body ?? []) {
      total += chunk.length;
      if (total > maxBytes) throw new Error("the picture is too large");
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  throw new Error("the link redirects too many times");
}

// Links that have loaded: a bulk upload asks about each one again while checking its file.
const loaded = new Set();

/** Resolves when the link answers, without downloading the picture. Throws as downloadPicture does. */
export async function pictureLoads(link, options) {
  if (loaded.has(link)) return;
  await downloadPicture(link, { ...options, method: "HEAD" });
  if (loaded.size > 20_000) loaded.clear();
  loaded.add(link);
}

/**
 * True when enough of the border is near-white (every channel >= 235, channels within 18), or at
 * least three corners are and so is at least half of the picture.
 */
export async function isDrawing(bytes) {
  const pixels = await sharp(bytes, { limitInputPixels: 50_000_000 })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb")
    .resize(SIZE, SIZE, { fit: "fill" })
    .raw()
    .toBuffer();
  const white = (x, y) => {
    const at = (y * SIZE + x) * 3;
    const rgb = [pixels[at], pixels[at + 1], pixels[at + 2]];
    const low = Math.min(...rgb);
    return low >= 235 && Math.max(...rgb) - low <= 18;
  };
  let whole = 0;
  let border = 0;
  let borderTotal = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const isWhite = white(x, y);
      if (isWhite) whole += 1;
      if (x >= RING && x < SIZE - RING && y >= RING && y < SIZE - RING) continue;
      borderTotal += 1;
      if (isWhite) border += 1;
    }
  }
  if (border / borderTotal >= WHITE_BORDER_MIN) return true;
  const corners = [0, SIZE - 1].flatMap((x) => [0, SIZE - 1].map((y) => white(x, y))).filter(Boolean).length;
  return corners >= 3 && whole / (SIZE * SIZE) >= WHITE_WHOLE_MIN;
}
