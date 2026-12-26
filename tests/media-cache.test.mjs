import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

test("repeated reads of cached media keep URLs in use until the media changes", () => {
  const source = fs.readFileSync("worker-deployed/public/assets/alix-media-store.js", "utf8");
  const start = source.indexOf("  function urlFor(");
  const end = source.indexOf("  function revokeMedia(", start);
  const revoked = [], urls = new Map();
  let next = 0;
  const env = { urls, URL: { createObjectURL: () => `blob:${++next}`, revokeObjectURL: url => revoked.push(url) } };
  runInNewContext(source.slice(start, end) + "\nthis.get = urlFor; this.remove = revokeKey;", env);
  const first = env.get("video:original", {}, true);
  assert.equal(env.get("video:original", {}, true), first, "a fresh IndexedDB Blob reuses the active URL");
  assert.deepEqual(revoked, []);
  const replacement = env.get("video:original", {});
  assert.notEqual(replacement, first, "newly downloaded content replaces the cached URL");
  assert.deepEqual(revoked, [first]);
  assert.equal(env.get("video:original", {}, true), replacement);
  env.remove("video:original");
  assert.deepEqual(revoked, [first, replacement]);
});
