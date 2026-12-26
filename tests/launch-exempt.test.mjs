import assert from "node:assert/strict";
import { test } from "node:test";
import { Miniflare } from "miniflare";

test("confirmed Alpha account is exempt by identity while other sessions retain the launch gate", async (t) => {
  const accountId = "01MAAPF8CA87QTYXXCC387QTYX";
  const mf = new Miniflare({
    modules: true,
    scriptPath: "worker-deployed/worker.js",
    modulesRoot: ".",
    compatibilityDate: "2025-09-01",
    bindings: { ALIX_LAUNCH_AT: "2099-01-01T00:00:00Z" },
    serviceBindings: {
      API: async request => {
        const cookie = request.headers.get("cookie") || "";
        const user = cookie === "session=alpha" ? { id: accountId, username: "alphaandomegacollege.org" }
          : cookie === "session=renamed" ? { id: accountId, username: "renamed" }
          : cookie === "session=imposter" ? { id: "other-account", username: "alphaandomegacollege.org" }
          : cookie === "session=gerald" ? { id: "gerald-id", username: "geraldmariba" } : null;
        return Response.json({ user });
      },
    },
  });
  t.after(() => mf.dispose());
  const base = await mf.ready;
  async function check(cookie, expected) {
    const response = await fetch(new URL("/api/launch", base), { headers: cookie ? { cookie } : {} });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    const data = await response.json();
    assert.equal(data.exempt, expected);
    assert.equal(data.launched, false);
  }
  await check("session=alpha", true);
  await check("session=renamed", true);
  await check("session=gerald", true);
  await check("session=imposter", false);
  await check("username=alphaandomegacollege.org", false);
  await check("", false);
});
