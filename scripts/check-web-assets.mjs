import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";

const origin = "https://alix-release.invalid";
const root = resolve(process.argv[2] || "worker-deployed/public");
const manifestFiles = new Set();
const paths = new Map();
const scripts = new Set();

function add(ref, source) {
  let url;
  try { url = new URL(ref, origin + "/" + source); } catch { return; }
  if (url.origin !== origin || !ref || ref.startsWith("#")) return;
  const ext = extname(url.pathname);
  if (!/^(?:\.m?js|\.css|\.webmanifest|\.png|\.ico|\.webp|\.gif|\.jpe?g|\.svg)$/i.test(ext)) return;
  const file = decodeURIComponent(url.pathname.slice(1));
  const refs = paths.get(file) || new Set();
  refs.add(source);
  paths.set(file, refs);
  if (ext === ".webmanifest") manifestFiles.add(file);
  if (/^\.m?js$/.test(ext)) scripts.add(file);
}

async function html(dir = "") {
  for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) await html(file);
    // source.html is a historical source-download listing.
    else if (extname(file) === ".html" && file !== "source.html") {
      const body = await readFile(join(root, file), "utf8");
      for (const match of body.matchAll(/(?:^|\s)(?:src|href)\s*=\s*["']([^"']+)["']/gi)) add(match[1], file);
    }
  }
}

await html();
for (const file of scripts) {
  const body = await readFile(join(root, file), "utf8").catch(() => "");
  for (const match of body.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+|\/assets\/[^"']+)["']/g)) add(match[1], file);
}
for (const file of manifestFiles) {
  const body = await readFile(join(root, file), "utf8").catch(() => "");
  if (!body) continue;
  for (const icon of JSON.parse(body).icons || []) add(icon.src, file);
}
const missing = [];
for (const [file, sources] of paths) {
  if (!(await stat(join(root, file)).then(entry => entry.isFile() && entry.size > 0).catch(() => false))) {
    missing.push(`${file} (referenced by ${[...sources].join(", ")})`);
  }
}
if (missing.length) {
  console.error("Missing web assets:\n" + missing.sort().join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Verified ${paths.size} local HTML, manifest and module asset references in ${root}.`);
}
