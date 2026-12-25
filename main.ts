// Entry program for the 2026-12-24 Boost X Daily round.
// It sanity-checks POSTS.json (1-4 ascending @sjwlowic links), then mirrors it out.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const manifestPath = join(root, "POSTS.json");
const destination = resolve(
  process.env.MAKEFUN_OUTPUT_DIR ?? process.argv[2] ?? ".",
);

type Manifest = { posts?: unknown };

function die(reason: string): never {
  console.error(`invalid entry: ${reason}`);
  process.exit(1);
}

let manifest: Manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Manifest;
} catch {
  die("POSTS.json is missing or not valid JSON");
}

const entries = manifest.posts;
if (!Array.isArray(entries)) die("POSTS.json needs a posts array");
if (entries.length === 0 || entries.length > 4) {
  die(`posts must hold 1 to 4 links, found ${entries.length}`);
}

const linkShape = /^https:\/\/x\.com\/sjwlowic\/status\/([0-9]+)$/;
const seen = new Set<string>();
let previous = 0n;
for (const entry of entries) {
  if (typeof entry !== "string") die("each post link must be a string");
  const matched = linkShape.exec(entry);
  if (!matched) die(`unexpected post link: ${entry}`);
  if (seen.has(matched[1])) die(`duplicate post id ${matched[1]}`);
  seen.add(matched[1]);
  const numeric = BigInt(matched[1]);
  if (numeric <= previous) die("post ids should ascend");
  previous = numeric;
}

mkdirSync(destination, { recursive: true });
copyFileSync(manifestPath, join(destination, "POSTS.json"));
console.log(`validated ${entries.length} posts; POSTS.json copied to ${destination}`);
