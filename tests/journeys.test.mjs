import { createECDH, randomBytes } from "node:crypto";
import { once } from "node:events";
import WebSocket from "ws";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Miniflare } from "miniflare";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { DatabaseSync } from "node:sqlite";

test("audience migration preserves existing posts and rejects invalid values", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE posts (id TEXT PRIMARY KEY); INSERT INTO posts VALUES ('existing')");
    db.exec(fs.readFileSync("worker-source/migrations/0002_post_visibility.sql", "utf8"));
    assert.equal(db.prepare("SELECT visibility FROM posts WHERE id = 'existing'").get().visibility, "public");
    db.exec("INSERT INTO posts (id) VALUES ('legacy')");
    assert.equal(db.prepare("SELECT visibility FROM posts WHERE id = 'legacy'").get().visibility, "public");
    assert.throws(() => db.exec("INSERT INTO posts VALUES ('invalid', 'friends')"));
  } finally { db.close(); }
});

test("view migration recovers existing reel histories without lowering totals", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE TABLE posts(id TEXT PRIMARY KEY); CREATE TABLE users(id TEXT PRIMARY KEY); CREATE TABLE reels(id TEXT PRIMARY KEY,view_count INTEGER NOT NULL); CREATE TABLE reel_views(reel_id TEXT,user_id TEXT,viewed_at INTEGER); INSERT INTO reels VALUES ('r1',0),('r2',7); INSERT INTO reel_views VALUES ('r1','a',1),('r1','b',2),('r2','a',1)");
    const migration = fs.readFileSync("worker-source/migrations/0006_post_and_reel_views.sql", "utf8");
    db.exec(migration); db.exec(migration);
    assert.equal(db.prepare("SELECT view_count FROM reels WHERE id='r1'").get().view_count, 2);
    assert.equal(db.prepare("SELECT view_count FROM reels WHERE id='r2'").get().view_count, 7);
  } finally { db.close(); }
});

// Run from the repository root. Both workers use isolated storage, with no external services.
test("registration, messaging, publishing and saved content survive retries and sign-in", async (t) => {
  const verificationEmails = [];
  const pushes = [];
  let scanStatus = 204;
  const scanCalls = [];
  const scanner = async request => {
    assert.equal(new URL(request.url).pathname, "/scan");
    assert.equal(request.method, "POST");
    const bytes = await request.arrayBuffer();
    scanCalls.push({ size: bytes.byteLength, mime: request.headers.get("content-type") });
    return new Response(null, { status: scanStatus });
  };
  const vapid = createECDH("prime256v1");
  vapid.generateKeys();
  const common = {
    compatibilityDate: "2025-09-01",
    outboundService: async (request) => {
      const url = new URL(request.url);
      if (url.origin === "https://fcm.googleapis.com") {
        pushes.push({ headers: request.headers, bytes: await request.arrayBuffer() });
        return new Response(null, { status: 201 });
      }
      if (url.origin === "https://rtc.live.cloudflare.com" && url.pathname === "/v1/turn/keys/fixture/credentials/generate-ice-servers") {
        return Response.json({ iceServers: [{ urls: ["turn:relay.example.test"], username: "fixture", credential: "fixture" }] });
      }
      if (url.origin === "https://rtc.live.cloudflare.com" && url.pathname.endsWith("/sessions/new")) {
        return Response.json({ sessionId: "fixture-sfu-" + crypto.randomUUID() });
      }
      if (url.origin === "https://rtc.live.cloudflare.com" && url.pathname.endsWith("/tracks/new")) {
        return Response.json({ tracks: [{ mid: "0" }, { mid: "1", trackName: "rejected-camera", errorCode: "unavailable" }, { mid: "9", trackName: "unexpected-track" }] });
      }
      return new Response(null, { status: 503 });
    },
    d1Databases: { DB: "local" },
    r2Buckets: { MEDIA: "local" },
  };
  const mf = new Miniflare({
    workers: [
      {
        ...common,
        name: "web",
        modules: true,
        scriptPath: "worker-deployed/worker.js",
        modulesRoot: ".",
        bindings: { ALIX_LAUNCH_AT: "2099-01-01T00:00:00Z", EMAIL_ADMIN_KEY: "test-chat-key" },
        serviceBindings: { API: "api", CHAT_EMAIL: "chat-email", UPLOAD_SCANNER: scanner },
        durableObjects: { PRESENCE: { className: "PresenceHub", scriptName: "api" } },
      },
      {
        ...common,
        name: "api",
        modules: [{ type: "ESModule", path: "worker-source/index.js" }, { type: "ESModule", path: "worker-source/alix-moderation.mjs" }, { type: "ESModule", path: "worker-source/alix-web-push.mjs" }, { type: "ESModule", path: "worker-source/alix-support.mjs" }, { type: "ESModule", path: "worker-source/alix-upload-policy.mjs" }],
        compatibilityFlags: ["nodejs_compat"],
        serviceBindings: { UPLOAD_SCANNER: scanner, EMAIL: async (request) => {
          assert.equal(new URL(request.url).pathname, "/send-verify");
          verificationEmails.push((await request.json()).email);
          return Response.json({ ok: true });
        } },
        bindings: {
          ENVIRONMENT: "development",
          ADMIN_USERNAMES: "geraldmariba",
          APP_ORIGIN: "http://localhost:8080",
          PBKDF2_ITERATIONS: "100000",
          CALLS_TURN_KEY_ID: "fixture",
          CALLS_TURN_KEY_SECRET: "fixture",
          CALLS_APP_SECRET: "fixture",
          VAPID_PUBLIC_KEY: vapid.getPublicKey().toString("base64url"),
          VAPID_PRIVATE_KEY: Buffer.from(vapid.getPrivateKey().toString("hex").padStart(64, "0"), "hex").toString("base64url"),
          VAPID_SUBJECT: "mailto:fixture@example.test",
        },
        durableObjects: {
          RATE_LIMITER: "RateLimiter",
          PRESENCE: "PresenceHub",
          MESSENGER: "MessengerRoom",
        },
      },
      {
        ...common,
        name: "chat-email",
        modules: [{ type: "ESModule", path: "worker-email/index.mjs" }],
        bindings: { EMAIL_ADMIN_KEY: "test-chat-key" },
      },
    ],
  });
  t.after(() => mf.dispose());
  const base = new URL("/api/", await mf.ready).href;
  const db = await mf.getD1Database("DB", "api");
  await db.exec(
    fs.readFileSync("tests/local.sql", "utf8").split("\n").slice(1).join("\n"),
  );
  // This production registry exists before the API is deployed. The later migration test recreates it.
  await db.prepare("CREATE TABLE official_accounts (user_id TEXT PRIMARY KEY, handle TEXT UNIQUE NOT NULL)").run();
  for (const sql of fs.readFileSync("worker-source/migrations/0001_referrals.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0003_call_media_sessions.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0004_story_editor.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0005_restore_community_features.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0006_post_and_reel_views.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  await db.exec([
    "CREATE TABLE message_reactions (message_id TEXT, user_id TEXT, emoji TEXT, created_at INTEGER, PRIMARY KEY (message_id, user_id));",
    "CREATE TABLE message_deletions (message_id TEXT, user_id TEXT, created_at INTEGER, PRIMARY KEY (message_id, user_id));",
    "CREATE TABLE message_replies (message_id TEXT PRIMARY KEY, parent_id TEXT, created_at INTEGER);",
    "CREATE TABLE message_edits (message_id TEXT PRIMARY KEY, edited_at INTEGER, original_body TEXT);",
    "CREATE TABLE conversation_prefs (conversation_id TEXT, user_id TEXT, pinned INTEGER, archived INTEGER, updated_at INTEGER, PRIMARY KEY (conversation_id, user_id));",
  ].join("\n"));
  const password = crypto.randomUUID() + "A2";
  for (const sql of fs.readFileSync("worker-source/migrations/0007_discovery_feedback.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0008_engagement_discovery.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0009_groups_circles.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0010_community_verification.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0011_web_push_and_missed_calls.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  await db.prepare(fs.readFileSync("worker-source/migrations/0020_web_push_preferences.sql", "utf8")).run();
  for (const statement of fs.readFileSync("worker-source/migrations/0021_web_push_announcement_outbox.sql", "utf8").split(";\n\n")) {
    if (statement.trim()) await db.prepare(statement.trim()).run();
  }
  await db.prepare("INSERT INTO users(id,username,email,password_hash,full_name,created_at,updated_at) VALUES ('legacy','legacy','legacy@example.test','unused','Existing Member',0,0)").run();
  await db.prepare(fs.readFileSync("worker-source/migrations/0012_account_onboarding.sql", "utf8").trim()).run();
  assert.equal((await db.prepare("SELECT onboarding_state FROM users WHERE id='legacy'").first()).onboarding_state, "legacy");
  await db.prepare("DELETE FROM users WHERE id='legacy'").run();
  for (const sql of fs.readFileSync("worker-source/migrations/0013_support_centre.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0014_group_stories.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0015_profile_cover.sql", "utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  for (const sql of fs.readFileSync("worker-source/migrations/0016_content_moderation.sql","utf8").split(";")) {
    if (sql.trim()) await db.prepare(sql).run();
  }
  async function register(username) {
    const jar = new Map();
    const cookies = () => [...jar].map(([key, value]) => key + "=" + value).join("; ");
    async function api(path, body, method = body ? "POST" : "GET", status, origin) {
      const form = body instanceof FormData || body instanceof Blob;
      const res = await fetch(base + path, {
        method,
        headers: {
          cookie: cookies(),
          "user-agent": "ALIX-fixture/"+username,
          ...(origin ? { origin } : {}),
          ...(form ? {} : { "content-type": "application/json" }),
        },
        body: form ? body : JSON.stringify(body),
        redirect: "error",
      });
      for (const value of res.headers.getSetCookie()) {
        const entry = value.split(";")[0];
        const sep = entry.indexOf("=");
        if (/Max-Age=0(?:;|$)/i.test(value)) jar.delete(entry.slice(0, sep));
        else jar.set(entry.slice(0, sep), entry.slice(sep + 1));
      }
      const data = res.status === 204 ? {} : await res.json();

      assert.ok(status ? res.status === status : res.ok, path);
      return data;
    }
    const input = {
      username,
      fullName: "Test " + username,
      email: username + "@example.test",
      password,
      confirmPassword: password,
      acceptTerms: true,
    };
    const { user } = await api("auth/register", input);
    assert.equal((await api("auth/session")).user.id, user.id);
    function connect() {
      return new WebSocket(base.replace("http:", "ws:") + "realtime", {
        headers: { cookie: cookies() },
      });
    }
    async function download(path) {
      const response = await fetch(new URL(path, base), {
        headers: { cookie: cookies() },
      });
      assert.equal(response.status, 200);
      return Buffer.from(await response.arrayBuffer());
    }
    return { api, user, input, connect, download, cookie: cookies };
  }
  const rand = crypto.randomUUID().slice(0, 7);
  const a = await register("qa" + rand),
    b = await register("geraldmariba");
  const genius = await register("geniusmariba");
  const suggestedExtra = await register("recommended" + rand);
  await db.prepare("INSERT INTO official_accounts(user_id,handle) VALUES (?,?)").bind(suggestedExtra.user.id, "test.official").run();
  let suggestions = (await a.api("search/onboarding-suggestions")).items;
  assert.deepEqual(suggestions.slice(0, 2).map(person => person.username), ["geniusmariba", "geraldmariba"]);
  assert.ok(!suggestions.some(person => person.id === a.user.id || person.id === suggestedExtra.user.id));
  assert.equal(await db.prepare("SELECT count(*) AS n FROM follows WHERE follower_id=? AND following_id IN (?,?)").bind(a.user.id, genius.user.id, b.user.id).first("n"), 0);
  assert.equal((await fetch(base + "users/" + genius.user.id + "/follow", {
    method:"POST", headers:{cookie:a.cookie(), "X-Alix-Account":b.user.id}
  })).status, 409);
  await a.api("users/" + genius.user.id + "/follow", {});
  suggestions = (await a.api("search/onboarding-suggestions")).items;
  assert.ok(!suggestions.some(person => person.id === genius.user.id));
  assert.equal(suggestions[0].username, "geraldmariba");
  await a.api("users/" + genius.user.id + "/follow", undefined, "DELETE");
  await db.prepare("INSERT INTO blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?)").bind(b.user.id, a.user.id, Date.now()).run();
  await db.prepare("UPDATE users SET status='deactivated' WHERE id=?").bind(genius.user.id).run();
  suggestions = (await a.api("search/onboarding-suggestions")).items;
  assert.ok(!suggestions.some(person => [genius.user.id, b.user.id, a.user.id, suggestedExtra.user.id].includes(person.id)));
  await db.prepare("UPDATE users SET status='active' WHERE id=?").bind(genius.user.id).run();
  await db.prepare("DELETE FROM blocks WHERE blocker_id=? AND blocked_id=?").bind(b.user.id, a.user.id).run();
  await db.prepare("DELETE FROM official_accounts WHERE user_id=?").bind(suggestedExtra.user.id).run();
  suggestions = (await a.api("search/onboarding-suggestions")).items;
  assert.ok(suggestions.some(person => person.id === suggestedExtra.user.id), "other accounts are suggested");
  assert.ok(!(await genius.api("search/onboarding-suggestions")).items.some(person => person.id === genius.user.id));
  const referral = await a.api("referrals");
  assert.ok(referral.code);
  assert.equal(referral.count, 0);
  await b.api("referrals/claim", { code: referral.code });
  await b.api("referrals/claim", { code: referral.code }, "POST", 409);
  assert.equal((await a.api("referrals")).count, 1);
  assert.equal((await fetch(base + "auth/onboarding")).status, 401);
  assert.deepEqual(await a.api("auth/onboarding"), { pending: true, accountId: a.user.id });
  await b.api("auth/onboarding", { accountId: a.user.id, outcome: "skipped" }, "POST", 409);
  await a.api("auth/onboarding", { accountId: a.user.id, outcome: "invalid" }, "POST", 400);
  await a.api("auth/onboarding", { accountId: a.user.id, outcome: "completed" }, "POST", 204);
  await a.api("auth/onboarding", { accountId: a.user.id, outcome: "skipped" }, "POST", 204);
  assert.equal((await db.prepare("SELECT onboarding_state FROM users WHERE id=?").bind(a.user.id).first()).onboarding_state, "completed");
  assert.equal((await a.api("auth/onboarding")).pending, false);
  assert.equal((await b.api("auth/onboarding")).pending, true);
  await b.api("auth/onboarding", { accountId: b.user.id, outcome: "skipped" }, "POST", 204);
  assert.equal((await b.api("auth/onboarding")).pending, false);
  assert.equal((await b.api("launch")).exempt, true);
  assert.equal((await a.api("launch")).exempt, false);
  const anonymousLaunch = await fetch(base + "launch", { headers: { cookie: "username=geraldmariba" } });
  assert.equal((await anonymousLaunch.json()).exempt, false);
  await a.api("auth/register", a.input, "POST", 409);
  await a.api("admin/registration-failures", undefined, "GET", 403);
  assert.equal((await fetch(base + "admin/registration-failures")).status, 401);
  await a.api("auth/register-failure", { source: "registration_form", reason: "validation", fields: ["email", "password"], issues: ["email_invalid", "password_short"], password: "never-store-this-value", email: "private@example.test" });
  await a.api("auth/register-failure", { source: "registration_form", reason: "validation", fields: ["never-store-this-value"], issues: [] }, "POST", 400);
  const failurePage = await b.api("admin/registration-failures");
  assert.ok(failurePage.items.some(item => item.reason === "already_exists" && item.fields.includes("username") && item.issues.includes("username_taken") && item.source === "server"));
  assert.ok(failurePage.items.some(item => item.reason === "validation" && item.fields.includes("email") && item.source === "registration_form"));
  const storedFailures = await db.prepare("SELECT meta FROM audit_logs WHERE action = 'registration.failed'").all();
  assert.doesNotMatch(JSON.stringify(storedFailures), /never-store-this-value|private@example[.]test/);
  const sameTime = Date.now();
  await db.batch(Array.from({ length: 35 }, (_, i) => db.prepare("INSERT INTO audit_logs(id,action,meta,created_at) VALUES(?,?,?,?)").bind("failure-fixture-" + String(i).padStart(2, "0"), "registration.failed", JSON.stringify({ source: "server", reason: "rate_limited", fields: [] }), sameTime)));
  let failuresCursor = null;
  const failuresFound = [];
  do {
    const page = await b.api("admin/registration-failures" + (failuresCursor ? "?cursor=" + encodeURIComponent(failuresCursor) : ""));
    failuresFound.push(...page.items.map(item => item.id));
    failuresCursor = page.nextCursor;
  } while (failuresCursor);
  assert.equal(new Set(failuresFound).size, failuresFound.length, "failure history paginates without duplicates");
  assert.equal(failuresFound.filter(id => id.startsWith("failure-fixture-")).length, 35);
  await db.prepare("DELETE FROM audit_logs WHERE id LIKE 'failure-fixture-%'").run();
  const coverForm = new FormData();
  coverForm.set("purpose", "avatar");
  coverForm.set("file", new Blob([fs.readFileSync("worker-deployed/public/favicon-32.png")], {type:"image/png"}), "cover.png");
  const coverUpload = (await a.api("media/upload", coverForm)).media;
  assert.equal((await a.api("users/me", { coverMediaId: coverUpload.id }, "PATCH")).profile.coverUrl, coverUpload.url + "?variant=avatar");
  assert.equal((await b.api("users/" + a.user.username)).profile.coverUrl, coverUpload.url + "?variant=avatar");
  const coverResponse = await fetch(new URL(coverUpload.url + "?variant=avatar", base));
  assert.equal(coverResponse.status, 200);
  assert.match(coverResponse.headers.get("content-type"), /^image\/png/);
  const beforeCoverBio = (await b.api("users/me")).profile.bio;
  await b.api("users/me", {coverMediaId: coverUpload.id, bio:"Must not save"}, "PATCH", 400);
  assert.equal((await b.api("users/me")).profile.bio, beforeCoverBio);
  const otherPurpose = new FormData(); otherPurpose.set("purpose", "post"); otherPurpose.set("file", coverForm.get("file"));
  const otherCover = (await a.api("media/upload", otherPurpose)).media;
  await a.api("users/me", {coverMediaId: otherCover.id}, "PATCH", 400);
  assert.equal((await a.api("users/me", {coverMediaId: null}, "PATCH")).profile.coverUrl, null);
  await a.api("users/me", { bio: "First" }, "PATCH");
  await a.api("users/me", { fullName: "Updated QA" }, "PATCH");
  assert.equal((await b.api("users/" + a.user.username)).profile.bio, "First");
  const suggestionState = async () => (await b.api("search/suggestions")).items.find(item => item.id === a.user.id)?.followState;
  assert.equal(await suggestionState(), "none");
  await b.api("users/" + a.user.id + "/follow", {});
  assert.equal(await suggestionState(), "following");
  const following = await b.api(`users/${b.user.username}/following?limit=50`);
  assert.equal(following.items.find(item => item.id === a.user.id)?.followState, "following");
  const followers = await a.api(`users/${a.user.username}/followers?limit=50`);
  assert.ok(followers.items.some(item => item.id === b.user.id));
  await b.api(`users/${a.user.id}/follow`, undefined, "DELETE");
  assert.ok(!(await b.api(`users/${b.user.username}/following?limit=50`)).items.some(item => item.id === a.user.id));
  assert.ok(!(await a.api(`users/${a.user.username}/followers?limit=50`)).items.some(item => item.id === b.user.id));
  await b.api(`users/${a.user.id}/follow`, {});
  const connectionIds = ["conn-fixture-1", "conn-fixture-2", "conn-fixture-3"];
  for (const [i, fixture] of connectionIds.entries()) {
    await db.prepare("INSERT INTO users(id,username,email,password_hash,full_name,is_verified,verification_color,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(fixture, fixture, fixture + "@example.test", "unused", fixture, i === 0 ? 1 : 0, "gold", 100, 100).run();
    await db.prepare("INSERT INTO follows(follower_id,following_id,created_at) VALUES(?,?,?)").bind(a.user.id, fixture, 100).run();
  }
  const connectionPages = [];
  let connectionCursor = null;
  do {
    const result = await a.api(`users/${a.user.username}/following?limit=2` + (connectionCursor ? `&cursor=${encodeURIComponent(connectionCursor)}` : ""));
    connectionPages.push(...result.items);
    connectionCursor = result.nextCursor;
  } while (connectionCursor);
  assert.deepEqual(connectionPages.map(item => item.id).sort(), [...connectionIds].sort());
  assert.equal(connectionPages.find(item => item.id === connectionIds[0]).badgeColor, "gold");
  assert.equal(connectionPages.find(item => item.id === connectionIds[0]).isVerified, true);
  assert.ok(connectionPages.every(item => item.followState === "following"));
  await db.prepare("INSERT INTO follow_requests(id,requester_id,target_id,status,created_at) VALUES(?,?,?,?,?)").bind("connection-request", b.user.id, connectionIds[1], "pending", 100).run();
  const otherViewerList = await b.api(`users/${a.user.username}/following?limit=50`);
  assert.equal(otherViewerList.items.find(item => item.id === connectionIds[1]).followState, "requested");
  assert.equal(otherViewerList.items.find(item => item.id === connectionIds[2]).followState, "none");
  await db.prepare("INSERT INTO blocks(blocker_id,blocked_id,created_at) VALUES(?,?,?)").bind(b.user.id, connectionIds[0], 100).run();
  assert.ok(!(await b.api(`users/${a.user.username}/following?limit=50`)).items.some(item => item.id === connectionIds[0]));
  await db.prepare("UPDATE users SET is_private = 1 WHERE id = ?").bind(a.user.id).run();
  assert.equal((await (await fetch(base + `users/${a.user.username}/following`)).json()).items.length, 0);
  assert.equal((await b.api(`users/${a.user.username}/following?limit=50`)).items.length, 2);
  await b.api(`users/${a.user.id}/follow`, undefined, "DELETE");
  assert.equal((await b.api(`users/${a.user.username}/following?limit=50`)).items.length, 0);
  await db.prepare("UPDATE users SET is_private = 0 WHERE id = ?").bind(a.user.id).run();
  await b.api(`users/${a.user.id}/follow`, {});
  await db.prepare("DELETE FROM follow_requests WHERE id = ?").bind("connection-request").run();
  await db.prepare("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?").bind(b.user.id, connectionIds[0]).run();
  for (const fixture of connectionIds) {
    await db.prepare("DELETE FROM follows WHERE follower_id = ? AND following_id = ?").bind(a.user.id, fixture).run();
    await db.prepare("DELETE FROM users WHERE id = ?").bind(fixture).run();
  }
  assert.equal(
    (await b.api("people?query=" + a.user.username)).items[0].id,
    a.user.id,
  );
  const { id } = await a.api("conversations", { userId: b.user.id });
  const typingState = "typing?conversation=" + id;
  const typingUpdate = `conversations/${id}/typing`;
  assert.equal((await fetch(base + typingState)).status, 401);
  const outsider = await register("qc" + rand);
  {
    // A complete support request, including access checks on the files and staff notes.
    const supportForm = (values) => {
      const data = new FormData();
      for (const [k,v] of Object.entries(values)) data.set(k,v);
      return data;
    };
    const ticketForm = { subject:"Can't see my profile", category:"profile", priority:"high", contact:"in_app", description:"The profile page did not finish loading." };
    const badFile = supportForm(ticketForm);
    badFile.set("attachment",new Blob(["<svg/>"],{type:"image/png"}),"pretend.png");
    await a.api("support/tickets",badFile,"POST",400);
    const supportImage = fs.readFileSync("worker-deployed/public/favicon-32.png");
    const valid = supportForm(ticketForm);
    valid.set("attachment",new Blob([supportImage],{type:"image/png"}),"profile.png");
    const createdSupport = await a.api("support/tickets",valid,"POST",201);
    const sp = "support/tickets/" + createdSupport.id;
    assert.match(createdSupport.reference,/^ALX-[0-9A-Z]{26}$/);
    assert.equal((await a.api(sp)).ticket.status,"submitted");
    const supportOriginal=(await a.api(sp)).messages[0];
    const supportFile = sp + "/attachments/" + supportOriginal.id;
    assert.deepEqual(await a.download("/api/"+supportFile),supportImage);
    assert.equal((await fetch(base+supportFile,{headers:{cookie:outsider.cookie()}})).status,404);
    assert.equal((await fetch(base+supportFile)).status,401);
    await outsider.api(sp,undefined,"GET",404);
    await outsider.api(sp+"?view=staff",undefined,"GET",403);
    assert.equal((await b.api("support/overview")).stats.total,1);
    assert.equal((await b.api("support/tickets?view=staff&q="+encodeURIComponent(a.user.username))).tickets[0].id,createdSupport.id);
    assert.equal((await b.api("support/tickets?view=staff&priority=urgent")).tickets.length,0);
    assert.ok((await a.api("notifications")).items.some(n=>n.type==="support"&&n.entityId===createdSupport.id));
    assert.ok((await b.api("notifications")).items.some(n=>n.entityType==="support_staff"&&n.entityId===createdSupport.id));
    await b.api("support/agents",{username:outsider.user.username,enabled:true},"POST",204);
    assert.equal((await outsider.api("support/session")).role,"agent");
    await outsider.api(sp+"?view=staff",undefined,"GET",404);
    await b.api(sp+"?view=staff",{version:0,assigneeId:outsider.user.id,status:"under_review"},"PATCH",204);
    await b.api(sp+"?view=staff",{version:0,status:"closed"},"PATCH",409);
    await outsider.api(sp+"?view=staff",{version:1,assigneeId:b.user.id},"PATCH",403);
    const hidden = supportForm({body:"Internal diagnostic notes",internal:"true"});
    hidden.set("attachment",new Blob([supportImage],{type:"image/png"}),"team.png");
    const supportNote = await outsider.api(sp+"/messages?view=staff",hidden,"POST",201);
    assert.equal((await fetch(base+sp+"/attachments/"+supportNote.id,{headers:{cookie:a.cookie()}})).status,404);
    assert.equal((await outsider.api(sp+"?view=staff")).messages.some(m=>m.kind==="internal"),true);
    assert.equal((await a.api(sp)).messages.some(m=>m.kind==="internal"),false);
    await outsider.api(sp+"/messages?view=staff",supportForm({body:"Please share your browser version.",status:"awaiting_user"}),"POST",201);
    assert.equal((await a.api(sp)).ticket.status,"awaiting_user");
    await a.api(sp+"/messages",supportForm({body:"Chromium, latest version."}),"POST",201);
    assert.ok((await outsider.api("notifications")).items.some(n=>n.entityType==="support_staff"&&n.entityId===createdSupport.id&&n.preview.includes("replied")));
    await outsider.api(sp+"/messages?view=staff",supportForm({body:"Please reload and try again.",status:"resolved"}),"POST",201);
    let userSupport=await a.api(sp);
    assert.equal(userSupport.ticket.status,"resolved");
    assert.ok(userSupport.messages.some(m=>m.body==="Please reload and try again."));
    assert.equal(userSupport.history.length,0);
    assert.equal("assignee_id" in userSupport.ticket,false);
    await a.api(sp,{version:userSupport.ticket.version,status:"open"},"PATCH",204);
    assert.equal((await a.api(sp)).ticket.status,"open");
    await outsider.api(sp+"/messages?view=staff",supportForm({body:"Issue checked and confirmed.",status:"resolved"}),"POST",201);
    userSupport=await a.api(sp);
    await a.api(sp,{version:userSupport.ticket.version,status:"closed"},"PATCH",204);
    assert.equal((await a.api(sp)).ticket.status,"closed");
    assert.ok((await b.api(sp+"?view=staff")).history.some(h=>h.action==="confirmed"));
    await b.api("support/agents",{username:outsider.user.username,enabled:false},"POST",204);
    await outsider.api(sp+"?view=staff",undefined,"GET",403);
    const supportArticle = {topic:"Accounts",title:"Finding account help",body:"Open Settings and choose Help & Support."};
    await outsider.api("support/articles",supportArticle,"POST",403);
    const addedArticle = await b.api("support/articles",supportArticle,"POST");
    assert.ok((await a.api("support/articles?q=Finding")).articles.some(x=>x.id===addedArticle.id));
    await b.api("support/articles",{...supportArticle,id:addedArticle.id,title:"Managing account help"},"POST");
    assert.ok((await a.api("support/articles?q=Managing")).articles.some(x=>x.id===addedArticle.id));
    await b.api("support/articles/"+addedArticle.id,undefined,"DELETE",204);
    assert.equal((await a.api("support/articles?q=Managing")).articles.some(x=>x.id===addedArticle.id),false);
  }

  await outsider.api(typingState, undefined, "GET", 404);
  await outsider.api(typingUpdate, { typing: true }, "POST", 404);
  await a.api(typingUpdate, { typing: "true" }, "POST", 400);
  const typingSocket = b.connect();
  t.after(() => typingSocket.terminate());
  const [typingReady] = await once(typingSocket, "message", { signal: AbortSignal.timeout(5000) });
  assert.equal(JSON.parse(typingReady).type, "ready");
  const typingPush = once(typingSocket, "message", { signal: AbortSignal.timeout(5000) });
  await a.api(typingUpdate, { typing: true });
  const [typingRaw] = await typingPush;
  assert.deepEqual(JSON.parse(typingRaw), { type: "typing", conversationId: id });
  typingSocket.terminate();
  assert.deepEqual((await b.api(typingState)).userIds, [a.user.id]);
  assert.deepEqual((await a.api(typingState)).userIds, []);
  await a.api(typingUpdate, { typing: false });
  assert.deepEqual((await b.api(typingState)).userIds, []);
  await a.api(typingUpdate, { typing: true });
  await db.prepare("UPDATE typing_state SET at = 0 WHERE conversation_id = ?").bind(id).run();
  assert.deepEqual((await b.api(typingState)).userIds, []);
  await db.prepare("UPDATE conversation_participants SET is_muted = 1 WHERE conversation_id = ? AND user_id = ?")
    .bind(id, b.user.id).run();
  assert.equal((await b.api("conversations")).items.find(item => item.id === id).isMuted, true);
  assert.equal((await a.api("conversations")).items.find(item => item.id === id).isMuted, false);

  assert.equal((await a.api("calls/ice")).iceServers[0].urls[0], "turn:relay.example.test");
  // Established direct chats remain readable but both accounts lose send access.
  const priorFollows = (await db.prepare("SELECT * FROM follows WHERE (follower_id=?1 AND following_id=?2) OR (follower_id=?2 AND following_id=?1)").bind(a.user.id,b.user.id).all()).results;
  await a.api(`users/${b.user.id}/block`, {});
  const aAccess = (await a.api(`conversations/${id}`)).conversation;
  const bAccess = (await b.api(`conversations/${id}`)).conversation;
  assert.equal(aAccess.canSend, false);
  assert.equal(aAccess.blockedByMe, true);
  assert.equal(bAccess.canSend, false);
  assert.equal(bAccess.blockedByMe, false);
  const beforeBlockAttempts = (await a.api(`conversations/${id}/messages`)).items.map(item => item.id);
  for (const viewer of [a,b]) await viewer.api(`conversations/${id}/messages`, {body:"Blocked message"}, "POST", 403);
  await b.api(`users/${a.user.id}/block`, undefined, "DELETE");
  await b.api(`conversations/${id}/messages`, {body:"Still blocked"}, "POST", 403);
  assert.deepEqual((await a.api(`conversations/${id}/messages`)).items.map(item => item.id), beforeBlockAttempts);
  await a.api(`users/${b.user.id}/block`, undefined, "DELETE");
  assert.equal((await a.api(`conversations/${id}`)).conversation.canSend, true);
  assert.equal((await b.api(`conversations/${id}`)).conversation.canSend, true);
  for (const row of priorFollows) await db.prepare("INSERT OR IGNORE INTO follows(follower_id,following_id,created_at) VALUES(?,?,?)").bind(row.follower_id,row.following_id,row.created_at).run();
  const dial = (prepare = false) => a.api("calls", { conversationId: id, callType: "voice", participantIds: [b.user.id], prepare });
  const missed = (await dial()).call;
  await b.api(`calls/${missed.id}/decline`, {});
  assert.equal((await a.api(`calls/${missed.id}`)).call.status, "ended");
  const outgoingHistory = (await a.api("calls/history?limit=1")).items;
  assert.equal(outgoingHistory[0].id, missed.id);
  assert.equal(outgoingHistory[0].direction, "outgoing");
  assert.equal((await b.api("calls/history")).items[0].myStatus, "declined");
  await b.api(`calls/history/${missed.id}`, undefined, "DELETE");
  assert.equal((await b.api("calls/history")).items.length, 0);
  assert.equal((await a.api("calls/history")).items.length, 1);
  await a.api("calls/history", undefined, "DELETE");
  assert.equal((await a.api("calls/history")).items.length, 0);
  assert.equal((await a.api(`calls/${missed.id}`)).call.status, "ended");
  const incoming = (await dial(true)).call;
  assert.equal(incoming.status, "preparing");
  assert.equal((await b.api("calls/active")).call, null);
  await b.api(`calls/${incoming.id}/answer`, {}, "POST", 400);
  await b.api(`calls/${incoming.id}/ring`, {}, "POST", 404);
  await a.api(`calls/${incoming.id}/ring`, {}, "POST", 400);
  const senderSide = (await a.api(`calls/${incoming.id}/session`, {})).sessionId;
  const receiverSide = (await a.api(`calls/${incoming.id}/session`, {})).sessionId;
  assert.notEqual(senderSide, receiverSide);
  await a.api(`calls/${incoming.id}/publish`, {
    sessionId: senderSide, sessionDescription: { sdp: "test", type: "offer" }, tracks: [{ mid: "0", kind: "audio" }, { mid: "1", kind: "video" }],
  });
  const ringing = (await a.api(`calls/${incoming.id}/ring`, {})).call;
  assert.equal(ringing.status, "ringing");
  assert.deepEqual(ringing.tracks.map(track => track.kind), ["audio"]);
  assert.equal((await a.api(`calls/${incoming.id}/ring`, {})).call.createdAt, ringing.createdAt);
  const callerPoll = await a.api("calls/active");
  const calleePoll = await b.api("calls/active");
  assert.equal(callerPoll.call.id, incoming.id);
  assert.equal(calleePoll.call.id, incoming.id);
  // Android uses the authenticated viewer's ID to distinguish ringback from an invite.
  assert.equal(callerPoll.me, callerPoll.call.callerId);
  assert.equal(calleePoll.me, b.user.id);
  assert.notEqual(calleePoll.me, calleePoll.call.callerId);
  const bSide = (await b.api(`calls/${incoming.id}/session`, {})).sessionId;
  await b.api(`calls/${incoming.id}/publish`, {sessionId:bSide, sessionDescription:{sdp:"test"}, tracks:[{mid:"0",kind:"audio"}]}, "POST", 403);
  await b.api(`calls/${incoming.id}/close`, {sessionId:senderSide, tracks:[{mid:"0"}]}, "PUT", 404);
  await b.api(`calls/${incoming.id}/renegotiate`, {sessionId:receiverSide, sessionDescription:{sdp:"test"}}, "PUT", 404);
  const subscriptions = [{ sessionId: senderSide, trackName: ringing.tracks[0].trackName }];
  await b.api(`calls/${incoming.id}/subscribe`, { sessionId: receiverSide, tracks: subscriptions }, "POST", 404);
  await b.api(`calls/${incoming.id}/subscribe`, { sessionId: bSide, tracks: subscriptions });
  const answered = (await b.api(`calls/${incoming.id}/answer`, {})).call;
  assert.equal(answered.status, "active");
  assert.equal(answered.participants.find(p => p.userId === b.user.id).status, "joined");
  await b.api(`calls/${incoming.id}/publish`, {sessionId:senderSide, sessionDescription:{sdp:"test"}, tracks:[{mid:"0",kind:"audio"}]}, "POST", 404);
  await a.api(`calls/${incoming.id}/end`, {});
  await a.api(`calls/${incoming.id}/session`, {}, "POST", 404);

  const missedNotifications = async (account) => (await account.api("notifications")).items.filter((n) => n.type === "missed_call");
  assert.equal((await missedNotifications(b)).length, 0, "declines and answers are not missed calls");
  await db.prepare("UPDATE conversation_participants SET is_muted=0 WHERE user_id=? AND conversation_id=?").bind(b.user.id, id).run();
  const pushConfig = await b.api("push/config");
  assert.deepEqual(pushConfig, { publicKey: vapid.getPublicKey().toString("base64url"), active: false, accountId: b.user.id });
  const peerKey = createECDH("prime256v1");
  peerKey.generateKeys();
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/fixture",
    keys: { p256dh: peerKey.getPublicKey().toString("base64url"), auth: randomBytes(16).toString("base64url") },
  };
  await b.api("push/subscriptions", { ...subscription, endpoint: "https://push.apple.com.example.test/alert" }, "POST", 400);
  await b.api("push/subscriptions", subscription, "POST", 403, "https://foreign.example.test");
  await b.api("push/subscriptions", subscription, "POST", 204);
  assert.equal((await b.api("push/config")).active, true);
  const prefs = (await b.api("push/preferences")).preferences;
  assert.equal(prefs.messages, true);
  assert.equal(prefs.messagePreviews, false);
  await b.api("push/preferences", { messages:false, sound:false, messagePreviews:true }, "PATCH", 204);
  assert.deepEqual(Object.fromEntries(Object.entries((await b.api("push/preferences")).preferences).filter(([k]) => ["messages","sound","messagePreviews"].includes(k))),
    {messages:false,sound:false,messagePreviews:true});
  await b.api("push/preferences", { __proto__: null, constructor: true }, "PATCH", 400);
  const deviceStatus = await b.api("push/status", { endpoint: subscription.endpoint });
  assert.equal(deviceStatus.active, true);
  const deviceList = (await b.api("push/browser-devices")).items;
  assert.equal(deviceList.length, 1);
  assert.equal(deviceList[0].id, deviceStatus.deviceId);
  assert.ok(!JSON.stringify(deviceList).includes(subscription.endpoint));
  assert.equal((await a.api("push/preferences")).preferences.messages, true, "preferences belong to the current account");
  await a.api("push/browser-devices/" + deviceList[0].id, undefined, "DELETE", 404);
  await b.api("push/browser-devices/" + deviceList[0].id, undefined, "DELETE", 204);
  assert.equal((await b.api("push/status", {endpoint:subscription.endpoint})).active, false);
  await b.api("push/subscriptions", subscription, "POST", 204);
  const suggestionChat = (await suggestedExtra.api("conversations", {userId:b.user.id})).id;
  const beforeMutedPush = pushes.length;
  await suggestedExtra.api("conversations/" + suggestionChat + "/messages", {body:"No browser alert while messages are disabled"});
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(pushes.length, beforeMutedPush, "category settings suppress browser delivery");
  await b.api("push/preferences", { messages:true, sound:true, messagePreviews:false }, "PATCH", 204);
  await suggestedExtra.api("conversations/" + suggestionChat + "/messages", {body:"Browser alert after opting in"});
  for (let i=0; i<40 && pushes.length === beforeMutedPush; i++) await new Promise(resolve => setTimeout(resolve,25));
  assert.equal(pushes.length, beforeMutedPush + 1, "enabling messages restores browser delivery");
  pushes.length = 0;
  const systemNotice = '01ABCDEF000000000000000099';
  await db.prepare("INSERT INTO notifications(id,user_id,type,created_at) VALUES(?,?,?,?)").bind(systemNotice,b.user.id,'system',Date.now()).run();
  const alreadyRead = '01ABCDEF000000000000000098';
  await db.prepare("INSERT INTO notifications(id,user_id,type,created_at,read_at) VALUES(?,?,?,?,?)").bind(alreadyRead,b.user.id,'system',Date.now(),Date.now()).run();
  assert.equal((await db.prepare("SELECT count(*) AS n FROM web_push_announcement_outbox WHERE notification_id=?").bind(systemNotice).first()).n, 1);
  await (await mf.getWorker("api")).scheduled();
  for (let i=0; i<40 && pushes.length === 0; i++) await new Promise(resolve => setTimeout(resolve,25));
  assert.equal(pushes.length,1,"an announcement reaches browser push through the shared sender");
  assert.equal((await db.prepare("SELECT count(*) AS n FROM web_push_announcement_outbox WHERE notification_id=?").bind(alreadyRead).first()).n, 0, "already-read alerts are not delivered later");
  await (await mf.getWorker("api")).scheduled();
  await new Promise(resolve => setTimeout(resolve,100));
  assert.equal(pushes.length,1,"a delivered announcement is not sent again");
  await db.prepare("DELETE FROM notifications WHERE id IN (?,?)").bind(systemNotice,alreadyRead).run();
  pushes.length = 0;
  await a.api("push/subscriptions", { ...subscription, keys: { ...subscription.keys, auth: randomBytes(16).toString("base64url") } }, "POST", 409);
  const unanswered = (await dial()).call;
  await Promise.all([a.api(`calls/${unanswered.id}/end`, {}), a.api(`calls/${unanswered.id}/end`, {})]);
  const notices = await missedNotifications(b);
  assert.deepEqual(notices.map(n => n.entityId), [unanswered.id]);
  assert.equal(notices[0].actor.id, a.user.id);
  assert.equal(notices[0].entityType, "call");
  assert.equal((await missedNotifications(a)).length, 0);
  assert.equal((await b.api("calls/history")).items.find(item => item.id === unanswered.id).myStatus, "invited");
  for (let i = 0; i < 40 && pushes.length < 2; i++) await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(pushes.length, 2, "incoming and missed each send exactly one Web Push");
  for (const push of pushes) {
    assert.equal(push.headers.get("content-encoding"), "aes128gcm");
    assert.match(push.headers.get("authorization"), /^vapid /i);
    assert.ok(push.bytes.byteLength > 100);
  }
  await a.api("push/subscriptions", { endpoint: subscription.endpoint }, "DELETE", 204);
  assert.equal((await b.api("push/config")).active, true, "other accounts cannot disable a subscription");
  await b.api("push/subscriptions", { endpoint: subscription.endpoint }, "DELETE", 204);
  assert.equal((await b.api("push/config")).active, false);
  const groupCall = (await dial()).call;
  const invitePath = `calls/${groupCall.id}/invite`;
  await b.api(invitePath, { participantIds: [outsider.user.id] }, "POST", 404);
  await b.api(`calls/${groupCall.id}/answer`, {});
  await outsider.api("push/subscriptions", subscription, "POST", 204);
  const pushCount = pushes.length;
  await outsider.api(`users/${a.user.id}/block`, {});
  await a.api(`users/${outsider.user.username}`, undefined, "GET", 404);
  assert.equal((await a.api(invitePath, { participantIds: [outsider.user.id] })).invited, 0);
  assert.equal((await outsider.api(`users/${a.user.id}/block`, undefined, "DELETE")).blocked, false);
  assert.equal((await a.api(`users/${outsider.user.username}`)).profile.id, outsider.user.id);
  const invitations = await Promise.all([a.api(invitePath, { participantIds: [outsider.user.id] }), a.api(invitePath, { participantIds: [outsider.user.id] })]);
  assert.equal(invitations.reduce((sum, result) => sum + result.invited, 0), 1);
  const pendingGroup = await outsider.api("calls/active");
  assert.equal(pendingGroup.call.status, "active");
  assert.equal(pendingGroup.call.isGroup, true);
  assert.equal(pendingGroup.call.participants.find(p => p.userId === outsider.user.id).status, "invited");
  for (let i = 0; i < 40 && pushes.length === pushCount; i++) await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(pushes.length, pushCount + 1, "a guest receives one ring push even outside the conversation");
  const connectedGroup = (await outsider.api(`calls/${groupCall.id}/answer`, {})).call;
  assert.equal(connectedGroup.participants.filter(p => p.status === "joined").length, 3);
  await a.api(`calls/${groupCall.id}/leave`, {});
  assert.equal((await b.api("calls/active")).call.id, groupCall.id);
  await b.api(`calls/${groupCall.id}/leave`, {});
  await outsider.api(`calls/${groupCall.id}/leave`, {});
  await outsider.api("push/subscriptions", { endpoint: subscription.endpoint }, "DELETE", 204);
  const offline = (await dial()).call;
  await db.prepare("UPDATE calls SET created_at=0 WHERE id=?").bind(offline.id).run();
  const callExpiryWorker = await mf.getWorker("api");
  await callExpiryWorker.scheduled();
  assert.equal((await db.prepare("SELECT status FROM calls WHERE id=?").bind(offline.id).first()).status, "ended");
  assert.equal((await missedNotifications(b)).filter(n => n.entityId === offline.id).length, 1);
  await db.prepare("UPDATE conversation_participants SET is_muted=1 WHERE user_id=? AND conversation_id=?").bind(b.user.id, id).run();
  const muted = (await dial()).call;
  await a.api(`calls/${muted.id}/end`, {});
  assert.equal((await missedNotifications(b)).some(n => n.entityId === muted.id), false);

  const chat = "conversations/" + id;
  const socket = b.connect();
  t.after(() => socket.terminate());
  const [ready] = await once(socket, "message", {
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(JSON.parse(ready).type, "ready");
  const presence = await a.api("presence?user_ids=" + b.user.id);
  assert.equal(presence.users[b.user.id].online, true);
  const event = once(socket, "message", { signal: AbortSignal.timeout(5000) });
  const msg = { body: "Hello", clientId: crypto.randomUUID() };
  const [sent, retry] = await Promise.all([
    a.api(chat + "/messages", msg),
    a.api(chat + "/messages", msg),
  ]);
  assert.equal(retry.id, sent.id);
  assert.equal(
    (await a.api(chat + "/messages")).items[0].clientId,
    msg.clientId,
  );
  const [raw] = await event;
  assert.equal(JSON.parse(raw).messageId, sent.id);
  socket.close();
  assert.equal(
    (await b.api("conversations")).items.find((i) => i.id === id).unreadCount,
    1,
  );
  assert.deepEqual(
    (await b.api(chat + "/messages")).items.map((m) => m.body),
    ["Hello"],
  );
  await b.api(chat + "/delivered", { messageIds: [sent.id] });
  assert.equal((await a.api(chat + "/messages")).items[0].status, "delivered");
  await b.api(chat + "/read", {});
  assert.equal((await a.api(chat + "/messages")).items[0].status, "read");
  const changes = a.connect();
  t.after(() => changes.terminate());
  const [changesReady] = await once(changes, "message", { signal: AbortSignal.timeout(5000) });
  assert.equal(JSON.parse(changesReady).type, "ready");
  const reactionPush = once(changes, "message", { signal: AbortSignal.timeout(5000) });
  await b.api("chat/react", { messageId: sent.id, emoji: "👍" });
  const [reactionRaw] = await reactionPush;
  assert.deepEqual(JSON.parse(reactionRaw), { type: "chat-update", action: "react", conversationId: id, messageId: sent.id });
  const newMessagePush = (async () => {
    while (true) {
      const event = await once(changes, "message", { signal: AbortSignal.timeout(5000) });
      if (JSON.parse(event[0]).type === "message") return event;
    }
  })();
  const chatReply = await b.api(chat + "/messages", { body: "Reply fixture" });
  assert.equal(JSON.parse((await newMessagePush)[0]).messageId, chatReply.id);
  const replyPush = once(changes, "message", { signal: AbortSignal.timeout(5000) });
  await b.api("chat/reply", { messageId: chatReply.id, parentId: sent.id });
  assert.equal(JSON.parse((await replyPush)[0]).action, "reply");
  const extras = await a.api("chat/extras?conversation=" + id);
  assert.equal(extras.replies[chatReply.id].senderId, a.user.id);
  assert.equal(extras.reactions[sent.id]["👍"], 1);
  await a.api("chat/edit", { messageId: chatReply.id, body: "Not the sender" }, "POST", 403);
  const editPush = once(changes, "message", { signal: AbortSignal.timeout(5000) });
  await b.api("chat/edit", { messageId: chatReply.id, body: "Edited reply fixture" });
  assert.equal(JSON.parse((await editPush)[0]).body, "Edited reply fixture");
  assert.equal((await a.api(chat + "/messages")).items.find(message => message.id === chatReply.id).body, "Edited reply fixture");
  const deletePush = once(changes, "message", { signal: AbortSignal.timeout(5000) });
  await b.api("chat/delete", { messageId: chatReply.id, forEveryone: true });
  assert.equal(JSON.parse((await deletePush)[0]).action, "delete");
  assert.equal((await a.api(chat + "/messages")).items.some(item => item.id === chatReply.id), false);
  changes.terminate();
  // The chat sidecar must create one private reaction notification for the
  // sender, without including the original message text.
  let automaticNotices = [];
  for (let attempt = 0; attempt < 20 && !automaticNotices.length; attempt++) {
    automaticNotices = (await a.api('notifications')).items.filter(n => n.type === 'message_reaction' && n.entityId === id);
    if (!automaticNotices.length) await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(automaticNotices.length, 1, 'the reaction sidecar creates a notification automatically');
  await b.api(chat + '/reaction-notification', { messageId: sent.id });
  await b.api(chat + '/reaction-notification', { messageId: sent.id });
  let reactionNotices = (await a.api('notifications')).items.filter(n => n.type === 'message_reaction' && n.entityId === id);
  assert.equal(reactionNotices.length, 1);
  assert.equal(reactionNotices[0].preview, '👍');
  assert.equal(reactionNotices[0].actor.id, b.user.id);
  await outsider.api(chat + '/reaction-notification', { messageId: sent.id }, 'POST', 404);
  await db.prepare('UPDATE conversation_participants SET is_muted=1 WHERE user_id=? AND conversation_id=?').bind(a.user.id, id).run();
  const mutedMessage = await a.api(chat + '/messages', { body: 'Muted reaction fixture' });
  await b.api('chat/react', { messageId: mutedMessage.id, emoji: '❤️' });
  await b.api(chat + '/reaction-notification', { messageId: mutedMessage.id });
  reactionNotices = (await a.api('notifications')).items.filter(n => n.type === 'message_reaction' && n.entityId === id);
  assert.equal(reactionNotices.length, 1);
  await db.prepare('UPDATE conversation_participants SET is_muted=0 WHERE user_id=? AND conversation_id=?').bind(a.user.id, id).run();
  const form = new FormData();
  form.set(
    "file",
    new Blob(["unsupported"], { type: "text/plain" }),
    "test.txt",
  );
  await a.api("media/upload", form, "POST", 400);
  form.set(
    "file",
    new Blob([fs.readFileSync("worker-deployed/public/favicon-32.png")], {
      type: "image/png",
    }),
    "test.png",
  );
  const contact = await a.api("contacts/settings", { phone: "+12025550123", discoverByPhone: "nobody" }, "PATCH");
  assert.equal(contact.hasPhone, true);
  assert.equal(contact.phoneLast4, "0123");
  assert.equal((await a.api("contacts/settings")).discoverByPhone, "nobody");
  await t.test("upload policy rejects mislabeled files and blocks scanner failures before publication", async () => {
    const groupUpload = "chat/upload?conversation=" + id;
    const bucket = await mf.getR2Bucket("MEDIA", "web");
    const spoof = new Blob(["plain text fixture"], { type: "image/png" });
    const mislabeled = new FormData();
    mislabeled.set("file", spoof, "fixture.png");
    await a.api("media/upload", mislabeled, "POST", 400);
    await a.api(groupUpload + "&kind=image&mime=image%2Fpng", spoof, "POST", 415);

    const path = groupUpload + "&kind=file&mime=text%2Fplain&name=notes.txt";
    const file = new Blob(["notes for the fixture"], { type: "text/plain" });
    const before = await db.prepare("SELECT count(*) AS total FROM chat_attachments").first();
    try {
      scanStatus = 422;
      await a.api(path, file, "POST", 422);
      await a.api("media/upload", form, "POST", 422);
      scanStatus = 503;
      await a.api(path, file, "POST", 503);
      await a.api("media/upload", form, "POST", 503);
    } finally {
      scanStatus = 204;
    }
    assert.deepEqual(await db.prepare("SELECT count(*) AS total FROM chat_attachments").first(), before);
    assert.equal((await bucket.list({ prefix: "chat/" + id + "/" })).objects.length, 0);

    const accepted = await a.api(path, file);
    assert.deepEqual(scanCalls.at(-1), { size: file.size, mime: "application/octet-stream" });
    const download = await fetch(base + "chat/attachment/" + accepted.id, { headers: { cookie: b.cookie() } });
    assert.equal(download.status, 200);
    assert.equal(download.headers.get("content-type"), "application/octet-stream");
    assert.equal(download.headers.get("x-content-type-options"), "nosniff");
    assert.match(download.headers.get("content-security-policy"), /sandbox/);
    assert.match(download.headers.get("content-disposition"), /^attachment; filename="notes.txt"/);
    assert.equal(await download.text(), await file.text());

    // Existing attachments get the same safe download policy.
    await db.prepare("UPDATE chat_attachments SET mime='text/html' WHERE id=?").bind(accepted.id).run();
    const legacy = await fetch(base + "chat/attachment/" + accepted.id, { method: "HEAD", headers: { cookie: b.cookie() } });
    assert.equal(legacy.headers.get("content-type"), "application/octet-stream");
    assert.equal(legacy.headers.get("cache-control"), "private, no-store");
    assert.match(legacy.headers.get("content-disposition"), /^attachment/);
  });
  const { media } = await a.api("media/upload", form);
  const { post } = await a.api("posts", {
    mediaIds: [media.id],
    caption: "Test photo",
    mediaAlt: ["A tiny green ALIX logo"],
  });
  assert.equal(post.visibility, "public");
  assert.equal((await b.api("posts/" + post.id)).post.media[0].altText, "A tiny green ALIX logo");
  await outsider.api("auth/accounts/remember", {});
  const second = await outsider.api("auth/register", {
    ...outsider.input, username: "qd" + rand, email: "qd" + rand + "@example.test"
  }, "POST", 201, new URL(base).origin);
  assert.ok(verificationEmails.includes("qd" + rand + "@example.test"));
  await outsider.api("auth/accounts/remember", {});
  assert.deepEqual((await outsider.api("auth/accounts")).items.map(item => item.userId), [second.user.id, outsider.user.id]);
  await outsider.api("auth/accounts/switch", { userId: outsider.user.id });
  assert.equal((await outsider.api("auth/session")).user.id, outsider.user.id);
  await outsider.api("auth/accounts/switch", { userId: second.user.id });
  assert.equal((await outsider.api("auth/session")).user.id, second.user.id);
  await outsider.api("auth/accounts/switch", { userId: outsider.user.id });
  const badRegistration = { ...outsider.input, username: "short" + rand, email: "short" + rand + "@example.test", password: "short", confirmPassword: "short" };
  const badResponse = await fetch(base + "auth/register", {
    method: "POST",
    headers: { cookie: outsider.cookie(), "content-type": "application/json", "cf-connecting-ip": "198.51.100.21" },
    body: JSON.stringify(badRegistration),
  });
  assert.equal(badResponse.status, 422);
  assert.ok((await badResponse.json()).error.fields.password);
  assert.equal((await outsider.api("auth/session")).user.id, outsider.user.id, "failed extra registration keeps the previous session");

  // A database failure when creating the first session must not strand an
  // unusable username or email in the users table.
  const retryName = "retry" + rand;
  const retryEmail = retryName + "@example.test";
  const retryInput = { ...outsider.input, username: retryName, email: retryEmail };
  await db.prepare("CREATE TRIGGER reject_new_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT, 'test session failure'); END").run();
  const attempt = () => fetch(base + "auth/register", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.21" },
    body: JSON.stringify(retryInput),
  });
  assert.equal((await attempt()).status, 500);
  assert.equal(await db.prepare("SELECT 1 FROM users WHERE username = ?").bind(retryName).first(), null);
  await db.prepare("DROP TRIGGER reject_new_session").run();
  const retryResponse = await attempt();
  assert.equal(retryResponse.status, 201, "the same username can be retried after session storage recovers");
  assert.ok(retryResponse.headers.getSetCookie().some(cookie => cookie.startsWith("alix_session=")));
  const registrationErrors = (await b.api("admin/registration-failures")).items;
  assert.ok(registrationErrors.some(item => item.reason === "validation" && item.issues.includes("password_short")), "server validation cause is recorded");
  assert.ok(registrationErrors.some(item => item.reason === "server_error" && item.requestId), "server failure has a request ID");
  const limitedStatuses = [];
  for (let i = 0; i < 6; i++) {
    const response = await fetch(base + "auth/register", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.88" }, body: JSON.stringify(badRegistration) });
    limitedStatuses.push(response.status);
  }
  assert.ok(limitedStatuses.includes(429), "excess registration attempts are limited");
  assert.ok((await b.api("admin/registration-failures")).items.some(item => item.reason === "rate_limited"), "rate-limit failures are recorded");

  // A full account cookie must not silently evict a previously saved session.
  const fullList = Array.from({ length: 5 }, (_, i) => ({ u: "existing-" + i, t: "token-" + i }));
  const fullResponse = await fetch(base + "auth/accounts/remember", {
    method: "POST",
    headers: {
      cookie: a.cookie() + "; alix_accounts=" + encodeURIComponent(JSON.stringify(fullList)),
      "content-type": "application/json",
    },
    body: "{}",
  });
  assert.equal(fullResponse.status, 409);
  assert.equal(fullResponse.headers.getSetCookie().some(cookie => cookie.startsWith("alix_accounts=")), false);
  await outsider.api("email/unsubscribe", undefined, "POST", 403, "https://unrelated.example");
  {
    const { collection } = await a.api("collections", { name: "Test saves", coverMediaId: media.id });
    const cover = await fetch(new URL(collection.coverUrl, base), { headers: { cookie: a.cookie() } });
    assert.equal(cover.headers.get("content-type"), "image/png");
    assert.deepEqual(Buffer.from(await cover.arrayBuffer()), fs.readFileSync("worker-deployed/public/favicon-32.png"));
    await b.api(`collections/${collection.id}/cover`, undefined, "GET", 404);
    await a.api(`collections/${collection.id}/posts`, { postId: post.id });
    assert.equal((await a.api(`collections/${collection.id}`)).items[0].id, post.id);
    await b.api(`collections/${collection.id}`, undefined, "GET", 404);
    await a.api(`collections/${collection.id}`, { name: "Renamed saves" }, "PATCH");
    assert.equal((await a.api("collections")).items[0].name, "Renamed saves");
    await a.api(`collections/${collection.id}`, undefined, "DELETE");
    const { note } = await a.api("notes", { body: "Testing notes", audience: "close_friends" });
    assert.ok((await a.api("notes")).items.some(item => item.id === note.id));
    await outsider.api(`notes/${note.id}/reply`, { body: "Not allowed" }, "POST", 404);
    const question = await a.api("questions", { prompt: "How are you?", allowAnonymous: true, expiresInHours: 24 });
    const { id: responseId } = await b.api(`questions/${question.id}/responses`, { body: "Doing well", anonymous: true });
    assert.equal((await a.api(`questions/${question.id}/responses`)).items[0].author, null);
    assert.equal((await outsider.api(`questions/${question.id}/responses`)).items.length, 0);
    await a.api(`questions/responses/${responseId}/share`, {});
    assert.equal((await outsider.api(`questions/${question.id}/responses`)).items[0].body, "Doing well");
    await a.api("insights/memories"); await a.api("insights/memories/all");
    const [{ year }] = (await a.api("insights/wrapped/years")).years;
    const recap = await a.api("insights/wrapped/" + year);
    assert.equal(recap.hasData, true);
    assert.ok(recap.stats.length);
    await a.api("profile/me/visitor-settings", { enabled: true, hidden: false }, "PUT");
    await b.api(`profile/${a.user.username}/visit`, {});
    assert.equal((await a.api("profile/me/visitors")).items[0].id, b.user.id);
    await a.api(`posts/${post.id}/collaborators`, { username: b.user.username });
    assert.equal((await b.api("collaborations/invitations")).items[0].postId, post.id);
    await b.api(`collaborations/${post.id}/accept`, {});
    assert.equal((await a.api(`posts/${post.id}`)).post.collaborators[0].id, b.user.id);
  }
  const unsubscribeOrigin = new URL(base).origin;
  await outsider.api("email/unsubscribe", { email: "not-an-email" }, "POST", 400, unsubscribeOrigin);
  await outsider.api("email/unsubscribe", { email: a.user.email }, "POST", 409, unsubscribeOrigin);
  await outsider.api("email/unsubscribe", { email: outsider.user.email.toUpperCase() }, "POST", 200, unsubscribeOrigin);
  await outsider.api("email/unsubscribe", undefined, "POST", 200, unsubscribeOrigin);
  assert.equal((await db.prepare("SELECT count(*) AS count FROM email_unsubscribes").first()).count, 1);
  assert.ok(await db.prepare("SELECT 1 FROM email_unsubscribes WHERE user_id = ?").bind(outsider.user.id).first());
  form.set("purpose", "story"); // The upload purpose must not bypass post privacy.
  const uploadedRestricted = await a.api("media/upload", form);
  form.delete("purpose");
  const followersPost = (await a.api("posts", { mediaIds: [uploadedRestricted.media.id], caption: "Followers secret", visibility: "followers" })).post;
  const privatePost = (await a.api("posts", { mediaIds: [], caption: "Only me secret", visibility: "private", textBg: "#123456" })).post;
  const privateMedia = await a.api("media/upload", form);
  const privatePhoto = (await a.api("posts", { mediaIds: [privateMedia.media.id], caption: "Private photo", visibility: "private" })).post;
  form.set("purpose", "avatar");
  const avatarUpload = await a.api("media/upload", form);
  form.delete("purpose");
  await a.api("posts", { mediaIds: [avatarUpload.media.id], caption: "Restricted avatar", visibility: "private" }, "POST", 400);
  assert.equal(privatePost.textBg, "#123456");
  assert.equal(followersPost.visibility, "followers");
  assert.equal((await b.api(`posts/${followersPost.id}`)).post.id, followersPost.id);
  assert.equal((await outsider.api(`posts/${post.id}`)).post.id, post.id);
  await b.api(`posts/${privatePost.id}`, undefined, "GET", 404);
  await b.api(`posts/${privatePhoto.id}`, undefined, "GET", 404);
  await outsider.api(`posts/${followersPost.id}`, undefined, "GET", 404);
  await outsider.api(`posts/${followersPost.id}/comments`, undefined, "GET", 404);
  await outsider.api(`posts/${followersPost.id}/like`, {}, "POST", 404);
  await outsider.api(`posts/${followersPost.id}/view`, {}, "POST", 404);
  await b.api(`posts/${privatePost.id}/view`, {}, "POST", 404);
  assert.equal((await b.api(`posts/${post.id}/view`, {})).viewCount, 1);
  assert.equal((await b.api(`posts/${post.id}/view`, {})).viewCount, 1);
  assert.equal((await a.api(`posts/${post.id}/view`, {})).viewCount, 2);
  assert.equal((await b.api(`posts/${post.id}`)).post.viewCount, 2);
  assert.equal((await fetch(base + `posts/${post.id}/view`, { method: "POST" })).status, 401);
  // Equal timestamps are ranked by likes and then unique views, across pages.
  const rankTime = Date.now() + 100000;
  const ranks = [
    ["rank-new", rankTime + 1, 0, 0], ["rank-liked-viewed", rankTime, 2, 1],
    ["rank-liked", rankTime, 2, 0], ["rank-viewed", rankTime, 1, 2],
    ["rank-old", rankTime - 1, 99, 0]
  ];
  for (const [id, time, likes, views] of ranks) {
    await db.prepare("INSERT INTO posts(id,user_id,caption,created_at,updated_at,like_count) VALUES(?,?,?,?,?,?)").bind(id, a.user.id, id, time, time, likes).run();
    for (const user of [a.user.id, b.user.id].slice(0, views)) {
      await db.prepare("INSERT INTO post_views(post_id,user_id,viewed_at) VALUES(?,?,?)").bind(id, user, time).run();
    }
  }
  for (const mode of ["home", "home_following"]) {
    let cursor = null;
    const found = [];
    do {
      const page = await b.api(`posts/feed?mode=${mode}&limit=2` + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""));
      found.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor;
    } while (cursor && found.length < 6);
    assert.deepEqual(found.slice(0, 5), ranks.map(([id]) => id), mode);
    assert.equal(new Set(found).size, found.length, mode + " pagination");
  }
  // A known old pivot crosses the end of the rotating feed and wraps without
  // losing or repeating any visible post, even when timestamps are identical.
  const rotationTime = Date.now() + 200000;
  const postIds = Array.from({ length: 37 }, (_, i) => "rotate-post-" + String(i).padStart(2, "0"));
  await db.batch(postIds.map(id => db.prepare("INSERT INTO posts(id,user_id,caption,created_at,updated_at) VALUES(?,?,?,?,?)").bind(id, a.user.id, id, rotationTime, rotationTime)));
  const feedCutoff = Date.now();
  await db.batch(postIds.slice(0, 4).map(id => db.prepare("INSERT INTO post_views(post_id,user_id,viewed_at) VALUES(?,?,?)").bind(id, b.user.id, feedCutoff - 1000)));
  const initialCursor = Buffer.from(JSON.stringify([rotationTime, postIds[4], null, null, 0, 0, feedCutoff])).toString("base64url");
  for (const mode of ["rotate", "rotate_following"]) {
    let cursor = initialCursor, pages = 0;
    const found = [], seenFlags = [];
    do {
      const page = await b.api(`posts/feed?mode=${mode}&limit=7&cursor=${encodeURIComponent(cursor)}`);
      found.push(...page.items.map(item => item.id)); seenFlags.push(...page.items.map(item => item.feedUnseen)); cursor = page.nextCursor;
      assert.ok(++pages < 30, "rotated feed must terminate");
    } while (cursor);
    assert.equal(found[0], postIds[4], "older eligible post can appear first");
    assert.equal(new Set(found).size, found.length, "rotated pages do not repeat posts");
    assert.ok(postIds.every(id => found.includes(id)), "all eligible posts remain reachable");
    assert.ok(seenFlags.includes(false) && seenFlags.includes(true), "both unseen and viewed posts are present");
    assert.ok(seenFlags.lastIndexOf(true) < seenFlags.indexOf(false), "unseen posts precede previously viewed posts");
    const recent = postIds.slice(0, 20);
    const refreshed = await b.api(`posts/feed?mode=${mode}&limit=7&previous=${encodeURIComponent(recent.join(","))}`);
    assert.ok(!recent.includes(refreshed.items[0].id), "refresh starts outside previously displayed posts when possible");
  }
  const newcomerFeed = await outsider.api("posts/feed?mode=rotate&limit=50");
  assert.ok(newcomerFeed.items.some(item => postIds.includes(item.id)), "an account following nobody sees public posts");
  assert.ok(!newcomerFeed.items.some(item => item.id === followersPost.id || item.id === privatePost.id));
  await db.prepare("DELETE FROM posts WHERE id LIKE 'rotate-post-%'").run();
  await db.prepare("DELETE FROM posts WHERE id LIKE 'rank-%'").run();
  await a.api("posts", { mediaIds: [], caption: "Invalid", visibility: "everyone" }, "POST", 422);
  for (const path of ["posts/feed?mode=all", "posts/feed?mode=recommended", "posts/feed?mode=home", "posts/feed?mode=home_following", "posts/feed?mode=rotate", "posts/feed?mode=rotate_following", `users/${a.user.username}/posts`, "search?q=secret&type=posts"]) {
    const result = await outsider.api(path);
    const items = result.items || result.posts || [];
    assert.ok(!items.some(item => item.id === followersPost.id || item.id === privatePost.id), path);
  }
  assert.ok((await a.api(`users/${a.user.username}/posts`)).items.some(item => item.id === privatePost.id));
  const restrictedUrl = new URL(uploadedRestricted.media.url, base);
  const deniedMedia = await fetch(restrictedUrl, { headers: { cookie: outsider.cookie() } });
  assert.equal(deniedMedia.status, 404);
  const permittedMedia = await fetch(restrictedUrl, { headers: { cookie: b.cookie() } });
  assert.equal(permittedMedia.status, 200);
  assert.match(permittedMedia.headers.get("cache-control"), /private, no-store/);
  const deniedRange = await fetch(restrictedUrl, { headers: { cookie: outsider.cookie(), range: "bytes=0-7" } });
  assert.equal(deniedRange.status, 404);
  const apiWorker = await mf.getWorker("api");
  const directFollowerMedia = await apiWorker.fetch(`http://api.test${uploadedRestricted.media.url}`, { headers: { cookie: b.cookie() } });
  assert.equal(directFollowerMedia.status, 200);
  assert.match(directFollowerMedia.headers.get("cache-control"), /private, no-store/);
  assert.equal((await a.api(`posts/${privatePhoto.id}`)).post.visibility, "private");
  for (const path of [`/api/posts/${followersPost.id}`, uploadedRestricted.media.url, privateMedia.media.url]) {
    const response = await apiWorker.fetch(`http://api.test${path}`, { headers: { cookie: outsider.cookie() } });
    assert.equal(response.status, 404, `direct API ${path}`);
  }
  assert.equal((await fetch(new URL(privateMedia.media.url, base), { headers: { cookie: b.cookie() } })).status, 404);
  assert.equal((await fetch(new URL(uploadedRestricted.media.url, base))).status, 404);
  assert.equal((await apiWorker.fetch(`http://api.test/api/posts/${privatePost.id}`)).status, 404);
  await b.api(`users/${a.user.id}/follow`, undefined, "DELETE");
  await b.api(`posts/${followersPost.id}`, undefined, "GET", 404);
  assert.equal((await fetch(restrictedUrl, { headers: { cookie: b.cookie() } })).status, 404);
  await b.api(`users/${a.user.id}/follow`, {});
  assert.deepEqual(
    await b.download(media.url),
    fs.readFileSync("worker-deployed/public/favicon-32.png"),
  );
  form.set("purpose", "story");
  const photo = await a.api("media/upload", form);
  await t.test("new CC0 tracks survive publishing and viewing in posts and stories", async () => {
    const musicId = "happy-sadie";
    const post = (await a.api("posts", { mediaIds: [photo.media.id], caption: "Music fixture", musicId })).post;
    const loaded = (await b.api("posts/" + post.id)).post;
    assert.equal(loaded.music.id, musicId);
    assert.equal(loaded.music.src, "/music/happy-sadie.mp3");
    const tag = "\u200B\u200Bmus:" + musicId + "\u200B\u200B";
    const story = (await a.api("stories", { mediaId: photo.media.id, caption: "Music fixture" + tag })).story;
    assert.ok((await b.api("stories/" + story.id)).story.caption.includes(tag));
  });
  const { story } = await a.api("stories", {
    mediaId: photo.media.id,
    caption: "Photo",
  });
  assert.equal((await b.api("stories/" + story.id)).story.caption, "Photo");
  await b.api("stories/" + story.id + "/view", {});
  const sticker = (await a.api("media/upload", form)).media;
  const geometry = { x: .5, y: .5, scale: 1, rotation: 0 };
  const overlay = { scene: {
    layers: [
      { ...geometry, id: "favorite", kind: "quiz", text: "Which color?", options: ["Green", "Blue"], correct: 0 },
      { ...geometry, id: "picture", kind: "image", mediaId: sticker.id },
      { ...geometry, id: "mood", kind: "slider", text: "How much?" },
      { ...geometry, id: "styled", kind: "text", text: "Hello", font: "Typewriter", textBackground: "#123456", spacing: 2, hidden: true },
      { ...geometry, id: "line", kind: "draw", color: "#ffffff", points: [[0,0],[1,1]], brush: "Neon", thickness: 10 }
    ],
    background: "#123456",
    media: { fit: "cover", x: .5, y: .5, rotation: 90, zoom: 1.5, filter: "Warm" }
  } };
  const edited = (await a.api("stories", { mediaId: photo.media.id, overlay, audience: "followers" })).story;
  const fetched = (await b.api("stories/" + edited.id)).story;
  assert.equal(fetched.overlay.scene.media.rotation, 90);
  assert.equal(fetched.overlay.scene.media.filter, "Warm");
  assert.equal(fetched.overlay.scene.layers[3].font, "Typewriter");
  assert.equal(fetched.overlay.scene.layers[3].hidden, true);
  assert.equal(fetched.overlay.scene.layers[4].thickness, 10);
  const ratingPath="stories/"+edited.id+"/responses/mood";
  assert.deepEqual(await b.api(ratingPath), {mine:null,count:0,average:null});
  await b.api(ratingPath, {answer:"101"}, "POST", 400);
  await a.api(ratingPath, {answer:"75"}, "POST", 403);
  assert.deepEqual(await b.api(ratingPath, {answer:"75"}), {mine:"75",count:1,average:75});
  assert.deepEqual(await b.api(ratingPath, {answer:"25"}), {mine:"75",count:1,average:75});
  assert.deepEqual(await a.api(ratingPath), {mine:null,count:1,average:75});
  assert.equal(fetched.overlay.scene.layers[0].correct, undefined);
  assert.equal(fetched.overlay.scene.layers[1].mediaId, sticker.id);
  assert.equal((await fetch(new URL(sticker.url, base))).status, 404);
  await b.download(sticker.url);
  const votePath = "stories/" + edited.id + "/responses/favorite";
  await b.api(votePath, { answer: "2" }, "POST", 400);
  assert.equal((await b.api(votePath, { answer: "0" })).correct, 0);
  assert.deepEqual((await b.api(votePath, { answer: "1" })).votes, [1, 0]);
  assert.deepEqual((await a.api(votePath)).votes, [1, 0]);
  const hidden = (await a.api("stories", { mediaId: sticker.id, audience: "private", overlay: { scene: { background: "#123456", layers: [], media: null } } })).story;
  await b.api("stories/" + hidden.id, undefined, "GET", 404);
  await b.api("stories/" + hidden.id + "/view", {}, "POST", 404);
  assert.ok(!(await b.api("stories")).groups.flatMap(group => group.stories).some(row => row.id === hidden.id));
  await b.api("users/" + a.user.id + "/follow", undefined, "DELETE");
  assert.equal(await suggestionState(), "none");
  await b.api(votePath, undefined, "GET", 404);
  assert.equal((await fetch(new URL(sticker.url, base), { headers: { cookie: b.cookie() } })).status, 404);
  await b.api("users/" + a.user.id + "/follow", {});
  const reaction = await b.api(chat + "/messages", { body: "❤️", storyId: edited.id, storyReply: true, storyReaction: true });
  assert.ok((await a.api(chat + "/messages")).items.some(item => item.id === reaction.id && item.story.id === edited.id));
  const storyReaction = (await a.api("notifications")).items.find(item => item.type === "story_reaction" && item.entityId === chat.split("/").at(-1));
  assert.equal(storyReaction.preview, "❤️");
  assert.equal(storyReaction.actor.isVerified, false);
  assert.equal(storyReaction.actor.badgeColor, "blue");
  const storyLike = "stories/" + edited.id + "/like";
  assert.deepEqual(await b.api(storyLike), { liked: false });
  await b.api("stories/" + hidden.id + "/like", { liked: true }, "POST", 404);
  await a.api(storyLike, { liked: true }, "POST", 403);
  await a.api("push/subscriptions", subscription, "POST", 204);
  await a.api("push/preferences", {stories:false}, "PATCH", 204);
  const beforeStoryPush = pushes.length;
  assert.deepEqual(await b.api(storyLike, { liked: true }), { liked: true });
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(pushes.length,beforeStoryPush,"turning off story alerts suppresses story likes");
  await b.api(storyLike, { liked: false });
  await a.api("push/preferences", {stories:true}, "PATCH", 204);
  assert.deepEqual(await b.api(storyLike, { liked: true }), { liked: true });
  for (let i=0; i<40 && pushes.length===beforeStoryPush; i++) await new Promise(resolve => setTimeout(resolve,25));
  assert.equal(pushes.length,beforeStoryPush+1,"story likes are delivered when story alerts are enabled");
  await a.api("push/subscriptions", {endpoint:subscription.endpoint}, "DELETE", 204);
  assert.deepEqual(await b.api(storyLike, { liked: true }), { liked: true });
  assert.deepEqual(await b.api(storyLike), { liked: true });
  assert.equal((await a.api("notifications")).items.filter(item => item.type === "like" && item.entityType === "story" && item.entityId === edited.id).length, 1);
  await b.api(storyLike, { liked: false });
  assert.deepEqual(await b.api(storyLike), { liked: false });
  assert.equal((await a.api("notifications")).items.filter(item => item.type === "like" && item.entityType === "story" && item.entityId === edited.id).length, 0);
  const gif = new Blob([Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64")], { type: "image/gif" });
  const chatId = chat.split("/").at(-1);
  const attachment = await b.api("chat/upload?kind=image&mime=image%2Fgif&conversation=" + chatId, gif);
  const gifReply = await b.api(chat + "/messages", { storyId: edited.id, storyReply: true, storyReaction: true, storyAttachmentId: attachment.id });
  const savedGif = await db.prepare("SELECT message_id FROM chat_attachments WHERE id = ?").bind(attachment.id).first();
  assert.equal(savedGif.message_id, gifReply.id);
  await a.api(chat + "/messages", { storyId: edited.id, storyReply: true, storyAttachmentId: attachment.id }, "POST", 403);
  await b.api(chat + "/messages", { storyId: edited.id, storyReply: true, storyAttachmentId: attachment.id }, "POST", 409);
  await a.api("stories", { mediaId: photo.media.id, overlay: { scene: { ...overlay.scene,
    layers: [{ ...geometry, id: "bad-link", kind: "link", text: "Bad link", url: "javascript:alert(1)" }]
  } } }, "POST", 422);
  const p = "posts/" + post.id;
  await b.api(p + "/like", {});
  await b.api(p + "/save", {});
  const avatarForm = new FormData();
  avatarForm.set("purpose", "avatar");
  avatarForm.set("file", new Blob([fs.readFileSync("worker-deployed/public/favicon-32.png")], { type: "image/png" }), "avatar.png");
  const commentAvatar = (await b.api("media/upload", avatarForm)).media;
  await b.api("users/me", { avatarMediaId: commentAvatar.id }, "PATCH");
  await db.prepare("UPDATE users SET is_verified = 1, verification_color = 'gold' WHERE id = ?").bind(b.user.id).run();
  const avatarUrl = `/media/${commentAvatar.id}?variant=avatar`;
  const newComment = (await b.api(p + "/comments", { body: "Great" })).comment;
  await a.api("comments/" + newComment.id + "/like", {});
  const commentAlert = (await b.api("notifications")).items.find(item => item.type === "comment_like" && item.entityId === newComment.id);
  assert.equal(commentAlert.postId, post.id);
  assert.equal(commentAlert.commentId, newComment.id);
  assert.equal(newComment.author.avatarUrl, avatarUrl, "new comment includes its author's avatar");
  assert.equal(newComment.author.isVerified, true);
  assert.equal(newComment.author.badgeColor, "gold");
  assert.equal((await a.api(`posts/${privatePost.id}/comments`, { body: "Private comment" })).comment.author.avatarUrl, null);
  assert.equal((await b.api(p)).post.likedByMe, true);
  const loadedComment = (await b.api(p + "/comments")).items[0];
  assert.equal(loadedComment.body, "Great");
  assert.equal(loadedComment.author.avatarUrl, avatarUrl, "created and loaded comments use the same avatar");
  assert.equal(loadedComment.author.isVerified, newComment.author.isVerified);
  assert.equal(loadedComment.author.badgeColor, newComment.author.badgeColor);
  // Identical timestamps must not lose comments at a page boundary.
  await db.batch(Array.from({ length: 205 }, (_, i) => db.prepare(
    "INSERT INTO comments (id,post_id,user_id,body,created_at) VALUES (?,?,?,?,?)"
  ).bind("post-page-" + String(i).padStart(3, "0"), post.id, b.user.id, "Post " + i, 1700000000000)));
  const smallPreview = await b.api(p + "/comments?limit=2");
  assert.equal(smallPreview.items.length, 2);
  assert.ok(smallPreview.nextCursor);
  const postComments = [];
  let postCursor = null;
  do {
    const page = await b.api(p + "/comments" + (postCursor ? "?cursor=" + encodeURIComponent(postCursor) : ""));
    postComments.push(...page.items);
    postCursor = page.nextCursor;
  } while (postCursor);
  assert.equal(postComments.length, 206);
  assert.equal(new Set(postComments.map((comment) => comment.id)).size, 206);
  assert.equal(postComments[0].body, "Post 0");
  assert.equal(postComments.at(-1).body, "Great");
  assert.ok(
    (await b.api("posts/saved/me")).items.some((i) => i.id === post.id),
  );
  await b.api("auth/logout", {});
  assert.equal((await b.api("auth/session")).user, null);
  await b.api("auth/login", { identifier: b.user.username, password });
  assert.equal((await b.api("auth/session")).user.id, b.user.id);

  assert.equal(
    (await b.api("users/" + a.user.username)).profile.followState,
    "following",
  );
  assert.ok((await b.api(chat + "/messages")).items.some(item => item.id === sent.id));
  assert.ok(
    (await b.api("posts/saved/me")).items.some((i) => i.id === post.id),
  );
  form.set("purpose", "reel");
  const group = await a.api("chat/groups", {
    title: "Weekend",
    userIds: [b.user.id, b.user.id],
  });
  assert.equal(group.members, 2);
  await b.api(`chat/groups/${group.id}/photo`, form, "POST", 403);
  const updatedGroup = await a.api(`chat/groups/${group.id}/photo`, form);
  assert.equal((await b.api(`chat/groups/${group.id}`)).avatarUrl, updatedGroup.avatarUrl);
  assert.equal((await b.api("conversations")).items.find(item => item.id === group.id).avatarUrl, updatedGroup.avatarUrl);
  assert.deepEqual(await b.download(updatedGroup.avatarUrl), fs.readFileSync("worker-deployed/public/favicon-32.png"));
  const circleForm = new FormData();
  circleForm.set("purpose", "post");
  circleForm.set("file", form.get("file"));
  const cover = (await a.api("media/upload", circleForm)).media;
  await b.api("circles", {name: "Invalid cover", avatarMediaId: cover.id}, "POST", 400);
  const {circle} = await a.api("circles", {name: "Weekend circle", avatarMediaId: cover.id});
  const circlePath = "circles/" + circle.id;
  const hasMedia = async (person, url, code, cache = "private, no-store") => {
    const res = await fetch(new URL(url, base), {headers: {cookie: person.cookie()}});
    assert.equal(res.status, code);
    if (res.ok) assert.equal(res.headers.get("cache-control"), cache);
  };
  await hasMedia(a, circle.avatarUrl, 200);
  await hasMedia(outsider, circle.avatarUrl, 404);
  const photoMedia = (await a.api("media/upload", circleForm)).media;
  const {post: circlePost} = await a.api(circlePath+"/posts", {caption: "Member-only circle photo", mediaIds: [photoMedia.id]});
  assert.equal(circlePost.media[0].id, photoMedia.id);
  // Simulate an existing circle post created before the visibility fix.
  await db.prepare("UPDATE posts SET visibility = 'public' WHERE id = ?").bind(circlePost.id).run();
  assert.ok(!(await a.api("posts/feed?mode=home")).items.some(post => post.id === circlePost.id));
  await outsider.api("posts/"+circlePost.id, undefined, "GET", 404);
  await hasMedia(outsider, photoMedia.url, 404);
  const {invitation} = await a.api(circlePath+"/invite", {username: b.user.username});
  await hasMedia(b, circle.avatarUrl, 200);
  await hasMedia(b, photoMedia.url, 404);
  await b.api("circles/invitations/"+invitation.id+"/accept", {});
  await b.api(circlePath+"/photo", {avatarMediaId: cover.id}, "PATCH", 403);
  assert.equal((await b.api(circlePath+"/posts")).items[0].media[0].id, photoMedia.id);
  assert.equal((await b.api("posts/"+circlePost.id)).post.id, circlePost.id);
  assert.equal((await b.api("posts/"+circlePost.id)).post.memberCircle.id, circle.id);
  await hasMedia(b, photoMedia.url, 200);
  const verifyCircle = "admin/communities/circles/"+circle.id+"/verify";
  const verifyGroup = "admin/communities/groups/"+group.id+"/verify";
  await a.api(verifyCircle,{verified:true},"POST",403);
  await a.api(verifyGroup,{verified:true},"POST",403);
  assert.equal((await b.api("admin/communities/circles?q="+circle.id)).items[0].id,circle.id);
  await b.api(verifyCircle,{verified:true});
  await b.api(verifyGroup,{verified:true});
  assert.equal((await a.api(circlePath)).circle.isVerified,true);
  assert.equal((await a.api("circles")).items.find(item => item.id === circle.id).isVerified,true);
  assert.equal((await a.api("chat/groups/"+group.id)).isVerified,true);
  assert.equal((await a.api("conversations/"+group.id)).conversation.isVerified,true);
  assert.equal((await a.api("conversations")).items.find(item => item.id===group.id).isVerified,true);
  await a.api("chat/groups/"+group.id+"/invite",{userId:outsider.user.id});
  assert.equal(!!(await outsider.api("conversations")).invitations.find(item=>item.id===group.id).isVerified,true);
  await outsider.api("chat/groups/respond",{id:group.id,accept:false});
  const circleInvite2 = (await a.api(circlePath+"/invite", {username:outsider.user.username})).invitation;
  assert.equal((await outsider.api("circles")).invitations.find(item=>item.id===circleInvite2.id).circle.isVerified,true);
  await b.api(verifyGroup,{verified:false});
  assert.equal((await a.api("chat/groups/"+group.id)).isVerified,false);
  assert.equal((await a.api("conversations/"+group.id)).conversation.isVerified,false);
  assert.equal((await a.api("conversations")).items.find(item=>item.id===group.id).isVerified,false);
  const memberPublic = (await b.api(circlePath+"/posts",{caption:"Public as a member",audience:"public"})).post;
  assert.ok((await outsider.api("posts/feed?mode=home")).items.some(post => post.id === memberPublic.id));
  assert.equal((await outsider.api("posts/"+memberPublic.id)).post.publicCircle.isVerified,1);
  await a.api(circlePath+"/posts",{mediaIds:[photoMedia.id],audience:"public"},"POST",400);
  const publicMedia=(await a.api("media/upload",circleForm)).media;
  const {post: publicPost}=await a.api(circlePath+"/posts",{caption:"Public circle update",audience:"public",mediaIds:[publicMedia.id]});
  const visible=(await outsider.api("posts/feed?mode=home")).items.find(post=>post.id===publicPost.id);
  assert.equal(visible.publicCircle.isVerified,1);
  assert.equal(visible.publicCircle.id,circle.id);
  await hasMedia(outsider,visible.publicCircle.avatarUrl,200);
  await hasMedia(outsider,circle.avatarUrl+"?variant=avatar&circlePost="+circlePost.id,404);
  await hasMedia(outsider,photoMedia.url+"?variant=avatar&circlePost="+publicPost.id,404);
  assert.equal((await outsider.api("posts/"+publicPost.id)).post.visibility,"public");
  await hasMedia(outsider,publicMedia.url,200,"public, max-age=0, must-revalidate");
  await outsider.api(circlePath,undefined,"GET",404);
  await b.api(verifyCircle,{verified:false});
  assert.equal((await outsider.api("posts/"+publicPost.id)).post.publicCircle.isVerified,0);
  await b.api(circlePath+"/posts", {mediaIds: [photoMedia.id]}, "POST", 400);
  const replacement = (await a.api("media/upload", circleForm)).media;
  await a.api(circlePath+"/photo", {avatarMediaId: replacement.id}, "PATCH");
  assert.equal((await b.api("circles")).items.find(item => item.id === circle.id).avatarUrl, replacement.url);
  await hasMedia(b, replacement.url, 200);
  const restrictions={name:"Weekend",hideMembers:true,discussion:false,ownerPosts:true};
  await b.api(circlePath, restrictions, "PATCH",403);
  await a.api(circlePath, restrictions, "PATCH");
  assert.equal((await b.api(circlePath)).circle.members.length,0);
  await b.api(circlePath+"/posts",{caption:"Restricted"},"POST",403);
  await b.api(circlePath+"/posts",{caption:"Restricted public",audience:"public"},"POST",403);
  await b.api("posts/"+circlePost.id+"/comments",{body:"Restricted"},"POST",403);
  const storyUpload=new FormData();
  storyUpload.set("purpose","story");
  storyUpload.set("file",form.get("file"));
  const restricted=(await a.api("media/upload",storyUpload)).media;
  const privateStory=(await a.api("stories",{mediaId:restricted.id,circleId:circle.id})).story;
  const seesStory=async client=>(await client.api("stories")).groups.some(g=>g.stories.some(s=>s.id===privateStory.id));
  assert.ok(await seesStory(b));
  assert.ok(!await seesStory(outsider));
  await outsider.api("stories/"+privateStory.id,undefined,"GET",404);
  await hasMedia(outsider,restricted.url,404);
  await hasMedia(b,restricted.url,200);
  await a.api(circlePath+"/members/"+b.user.id,undefined,"DELETE");
  assert.ok(!await seesStory(b));
  await b.api("stories/"+privateStory.id,undefined,"GET",404);
  await hasMedia(b,restricted.url,404);
  const reInvite=await a.api(circlePath+"/invite",{username:b.user.username});
  await b.api("circles/invitations/"+reInvite.invitation.id+"/accept",{});
  await b.api(circlePath+"/leave", {});
  await hasMedia(b, replacement.url, 404);
  await hasMedia(b, photoMedia.url, 404);
  await b.api("posts/"+circlePost.id, undefined, "GET", 404);
  await a.api(circlePath,undefined,"DELETE");
  await outsider.api("posts/"+publicPost.id,undefined,"GET",404);
  await hasMedia(outsider,publicMedia.url,404);
  const groupChat = "conversations/" + group.id + "/messages";
  const bytes = fs.readFileSync("worker-deployed/public/favicon-32.png");
  const image = await a.api(
    "chat/upload?kind=image&mime=image%2Fpng&conversation=" + group.id,
    new Blob([bytes], { type: "image/png" }),
  );
  const note = await a.api(groupChat, { body: "Photo" });
  const linked = await a.api("chat/attach", {
    attachmentId: image.id,
    messageId: note.id,
  });
  assert.equal(linked.messageId, note.id);
  assert.equal((await b.api(groupChat)).items[0].id, note.id);
  assert.equal(
    (await b.api("chat/attachments?conversation=" + group.id)).items[0]
      .messageId,
    note.id,
  );
  assert.deepEqual(await b.download("/api/chat/attachment/" + image.id), bytes);
  const previewPath = "chat/attachment/" + image.id + "/variant?variant=thumb";
  await a.api(previewPath, new Blob(["not an image"], { type: "image/png" }), "POST", 415);
  await a.api(previewPath, new Blob([bytes], { type: "image/png" }));
  const thumb = await fetch(base + "chat/attachment/" + image.id + "?variant=thumb", { headers: { cookie: b.cookie() } });
  assert.equal(thumb.headers.get("content-type"), "image/png");
  assert.match(thumb.headers.get("content-disposition"), /^inline/);
  assert.deepEqual(Buffer.from(await thumb.arrayBuffer()), bytes);
  const gp="chat/groups/"+group.id;
  const groupMedia=(await a.api("media/upload",storyUpload)).media;
  const groupSticker=(await a.api("media/upload",storyUpload)).media;
  const groupStory=(await a.api("stories",{mediaId:groupMedia.id,groupId:group.id,overlay:{scene:{background:"#101010",media:null,layers:[{id:"sticker",kind:"image",mediaId:groupSticker.id,x:.5,y:.5,scale:1,rotation:0}]}}})).story;
  const groupMedia2=(await b.api("media/upload",storyUpload)).media;
  const groupStory2=(await b.api("stories",{mediaId:groupMedia2.id,groupId:group.id})).story;
  const groupStories=async client=>(await client.api("stories")).groups.find(g=>g.communityGroup?.id===group.id);
  const seenGroup=await groupStories(b);
  assert.equal(seenGroup.communityGroup.title,(await a.api(gp)).title);
  assert.deepEqual(new Set(seenGroup.stories.map(story=>story.id)),new Set([groupStory.id,groupStory2.id]));
  const visibleGroupStory=(await b.api("stories/"+groupStory.id)).story;
  assert.equal(visibleGroupStory.audience,"group");
  assert.ok(visibleGroupStory.media.url.includes("groupStory="+groupStory.id));
  assert.ok(visibleGroupStory.overlay.scene.layers[0].previewUrl.includes("groupStory="+groupStory.id));
  await hasMedia(b,visibleGroupStory.overlay.scene.layers[0].previewUrl,200);
  await hasMedia(outsider,visibleGroupStory.overlay.scene.layers[0].previewUrl,404);
  await hasMedia(b,visibleGroupStory.media.url,200);
  await hasMedia(b,groupMedia.url,200);
  assert.equal(await groupStories(outsider),undefined);
  await outsider.api("stories/"+groupStory.id,undefined,"GET",404);
  await hasMedia(outsider,groupMedia.url,404);
  await outsider.api("stories",{mediaId:groupMedia.id,groupId:group.id},"POST",404);
  await a.api("stories",{mediaId:groupMedia.id,groupId:group.id,circleId:circle.id},"POST",400);
  await outsider.api(gp,undefined,"GET",404);
  await hasMedia(outsider,updatedGroup.avatarUrl,404);
  await b.api(gp+"/members",{userId:outsider.user.id},"POST",403);
  await b.api(gp+"/role",{userId:b.user.id,role:"admin"},"POST",403);
  await a.api(gp+"/settings",{title:"Weekend team",description:"Planning",policy:{send:"admin",privacy:"approval"}});
  await b.api(groupChat,{body:"restricted"},"POST",403);
  await b.api(groupChat,{body:"restricted",announcement:true},"POST",403);
  await b.api("stories",{mediaId:groupMedia2.id,groupId:group.id},"POST",403);
  await a.api(gp+"/role",{userId:b.user.id,role:"admin"});
  const announcement=await b.api(groupChat,{body:"@"+a.user.username+" team news",announcement:true});
  assert.deepEqual((await a.api(gp+"/posts")).items.map(p=>p.id),[announcement.id]);
  assert.equal((await a.api(gp+"/posts")).items[0].username,b.user.username);
  await outsider.api(gp+"/posts",undefined,"GET",404);
  await b.api(gp+"/pin",{messageId:announcement.id,pinned:true});
  assert.equal((await a.api(gp)).pins[0].id,announcement.id);
  assert.ok((await a.api(groupChat)).items.at(-1).announcement);
  assert.equal((await a.api("conversations")).items.find(i=>i.id===group.id).lastMessage.senderName,b.user.username);
  const inviteLink=await a.api(gp+"/link",{});
  await outsider.api("chat/groups/request",inviteLink);
  await outsider.api(groupChat,undefined,"GET",404);
  assert.ok((await a.api(gp)).requests.some(r=>r.id===outsider.user.id));
  await b.api(gp+"/approve",{userId:outsider.user.id});
  assert.equal((await outsider.api(gp)).role,"member");
  assert.ok((await groupStories(outsider)).stories.some(story=>story.id===groupStory.id));
  await hasMedia(outsider,groupMedia.url,200);
  await outsider.api(`users/${a.user.id}/block`, {});
  assert.ok((await outsider.api("users/me/blocked")).items.some(item => item.id === a.user.id));
  await a.api(`users/${outsider.user.id}/block`, undefined, "DELETE");
  assert.ok(!(await groupStories(outsider)).stories.some(story=>story.id===groupStory.id));
  await outsider.api("stories/"+groupStory.id,undefined,"GET",404);
  await hasMedia(outsider,groupMedia.url,404);
  assert.equal((await outsider.api(`users/${a.user.id}/block`, undefined, "DELETE")).blocked, false);
  assert.ok(!(await outsider.api("users/me/blocked")).items.some(item => item.id === a.user.id));
  await hasMedia(outsider,groupMedia.url,200);
  await b.api(gp+"/remove",{userId:outsider.user.id});
  assert.equal(await groupStories(outsider),undefined);
  await outsider.api("stories/"+groupStory.id,undefined,"GET",404);
  await hasMedia(outsider,groupMedia.url,404);
  await hasMedia(outsider,visibleGroupStory.overlay.scene.layers[0].previewUrl,404);
  await outsider.api(gp,undefined,"GET",404);
  await b.api(gp+"/invite",{userId:outsider.user.id});
  assert.equal((await outsider.api("conversations")).invitations[0].title,"Weekend team");
  await hasMedia(outsider,updatedGroup.avatarUrl,200);
  await outsider.api(groupChat,undefined,"GET",404);
  await outsider.api("chat/groups/respond",{id:group.id,accept:false});
  await hasMedia(outsider,updatedGroup.avatarUrl,404);
  await b.api(gp+"/invite",{userId:outsider.user.id});
  await outsider.api("chat/groups/respond",{id:group.id,accept:true});
  await outsider.api("chat/groups/respond",{id:group.id,accept:true},"POST",404);
  assert.equal((await outsider.api(groupChat+"?q=team")).items.length,1);
  await outsider.api(gp+"/leave",{});
  await b.api(gp+"/transfer",{userId:b.user.id},"POST",403);
  await a.api(gp+"/transfer",{userId:b.user.id});
  assert.equal((await b.api(gp)).role,"owner");
  assert.ok((await a.api("notifications")).items.some(n=>n.entityId===group.id && n.type==="group_mention"));
  const video = execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=blue:s=64x64:d=1",
    "-c:v",
    "libvpx",
    "-f",
    "webm",
    "pipe:1",
  ]);
  form.set("file", new Blob([video], { type: "video/webm" }), "clip.webm");
  form.set("purpose", "reel");
  const poster = Buffer.from([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 255, 217]);
  form.set("thumbnail", new Blob([poster], { type: "image/jpeg" }), "thumbnail.jpg");
  const clip = await a.api("media/upload", form);
  assert.equal(clip.media.hasThumbnail, true);
  const reel = await a.api("reels", {
    mediaId: clip.media.id,
    caption: "Local video",
  });
  assert.equal((await b.api(`reels/${reel.id}/view`, {})).viewCount, 1);
  const duplicateViews = await Promise.all(Array.from({ length: 4 }, () => b.api(`reels/${reel.id}/view`, {})));
  assert.ok(duplicateViews.every((item) => item.viewCount === 1));
  assert.equal((await a.api(`reels/${reel.id}/view`, {})).viewCount, 2);
  assert.equal((await b.api(`reels/${reel.id}`)).reel.viewCount, 2);
  assert.equal((await b.api(`reels/${reel.id}`)).reel.visibility, "public");
  await db.prepare("UPDATE users SET is_private=1 WHERE id=?").bind(a.user.id).run();
  assert.equal((await a.api(`reels/${reel.id}`)).reel.visibility, "followers");
  await db.prepare("UPDATE users SET is_private=0 WHERE id=?").bind(a.user.id).run();
  const feedReel = (await b.api("reels?limit=50")).items.find((item) => item.id === reel.id);
  assert.equal(feedReel.viewCount, 2);
  const reelTime = Date.now() + 200000;
  const reelIds = Array.from({ length: 9 }, (_, i) => String(i + 1).padStart(26, "0"));
  await db.batch(reelIds.map(id => db.prepare("INSERT INTO reels(id,user_id,media_id,caption,created_at) VALUES(?,?,?,?,?)").bind(id, a.user.id, clip.media.id, "Rotation fixture", reelTime)));
  const reelCutoff = Date.now();
  await db.batch(reelIds.slice(0, 2).map(id => db.prepare("INSERT INTO reel_views(reel_id,user_id,viewed_at) VALUES(?,?,?)").bind(id, b.user.id, reelCutoff - 1000)));
  let reelPageCursor = Buffer.from(JSON.stringify([reelTime, reelIds[2], null, null, 0, 0, reelCutoff])).toString("base64url");
  const rotatedReels = [], reelSeenFlags = [];
  do {
    const page = await b.api("reels?mode=home_rotating&limit=3&cursor=" + encodeURIComponent(reelPageCursor));
    rotatedReels.push(...page.items.map(item => item.id)); reelSeenFlags.push(...page.items.map(item => item.feedUnseen)); reelPageCursor = page.nextCursor;
    assert.ok(rotatedReels.length < 100, "rotated reels must terminate");
  } while (reelPageCursor);
  assert.equal(rotatedReels[0], reelIds[2]);
  assert.equal(new Set(rotatedReels).size, rotatedReels.length);
  assert.ok(reelIds.every(id => rotatedReels.includes(id)), "all reels remain reachable");
  assert.ok(reelSeenFlags.includes(false) && reelSeenFlags.includes(true));
  assert.ok(reelSeenFlags.lastIndexOf(true) < reelSeenFlags.indexOf(false), "unseen reels precede previously viewed reels");
  assert.ok((await outsider.api("reels?mode=home_rotating&scope=all&limit=50")).items.some(item => item.id === reel.id), "newcomers see public reels");
  assert.ok(!(await outsider.api("reels?mode=home_rotating&limit=50")).items.some(item => item.id === reel.id), "following feed stays limited to followed authors");
  await outsider.api(`users/${a.user.id}/block`, {});
  assert.ok(!(await outsider.api("posts/feed?mode=rotate&limit=50")).items.some(item => item.author.id === a.user.id), "blocked authors' posts are excluded");
  assert.ok(!(await outsider.api("reels?mode=home_rotating&scope=all&limit=50")).items.some(item => item.author.id === a.user.id), "blocked authors' reels are excluded");
  await outsider.api(`users/${a.user.id}/block`, undefined, "DELETE");
  const recentReels = reelIds.slice(0, 5);
  const freshReels = await b.api("reels?mode=home_rotating&limit=3&previous=" + encodeURIComponent(recentReels.join(",")));
  assert.ok(!recentReels.includes(freshReels.items[0].id));
  await db.prepare("DELETE FROM reels WHERE caption = 'Rotation fixture'").run();

  assert.equal((await b.api("reels/public?limit=50")).items.find((item) => item.id === reel.id).viewCount, 2);
  assert.equal(feedReel.media.hasThumbnail, true);
  const posterResponse = await fetch(new URL(clip.media.thumbUrl, base), { headers: { cookie: b.cookie() } });
  assert.equal(posterResponse.headers.get("content-type"), "image/jpeg");
  assert.match(posterResponse.headers.get("cache-control"), /public, max-age=/);
  assert.deepEqual(Buffer.from(await posterResponse.arrayBuffer()), poster);
  const directPoster = await apiWorker.fetch(`http://api.test${clip.media.thumbUrl}`, { headers: { cookie: b.cookie() } });
  assert.equal(directPoster.headers.get("content-type"), "image/jpeg");
  assert.match(directPoster.headers.get("cache-control"), /private, no-store/);
  const videoUrl = new URL(clip.media.url, base);
  const range = await fetch(videoUrl, { headers: { cookie: b.cookie(), range: "bytes=0-31" } });
  assert.equal(range.status, 206);
  assert.equal(range.headers.get("content-range"), `bytes 0-31/${video.length}`);
  assert.deepEqual(Buffer.from(await range.arrayBuffer()), video.subarray(0, 32));
  const apiRange = await apiWorker.fetch(`http://api.test${clip.media.url}`, { headers: { cookie: b.cookie(), range: "bytes=0-31" } });
  assert.equal(apiRange.status, 206);
  assert.deepEqual(Buffer.from(await apiRange.arrayBuffer()), video.subarray(0, 32));
  const suffix = await fetch(videoUrl, { headers: { cookie: b.cookie(), range: "bytes=-16" } });
  assert.equal(suffix.status, 206);
  assert.deepEqual(Buffer.from(await suffix.arrayBuffer()), video.subarray(-16));
  const invalidRange = await fetch(videoUrl, { headers: { cookie: b.cookie(), range: `bytes=${video.length + 1}-` } });
  assert.equal(invalidRange.status, 416, `unexpected range: ${invalidRange.headers.get("content-range")}`);
  assert.equal(invalidRange.headers.get("content-range"), `bytes */${video.length}`);
  const ifRange = await fetch(videoUrl, { headers: { cookie: b.cookie(), range: "bytes=0-31", "if-range": '"stale"' } });
  assert.equal(ifRange.status, 200);
  const multipleRanges = await fetch(videoUrl, { headers: { cookie: b.cookie(), range: "bytes=0-1,3-4" } });
  assert.equal(multipleRanges.status, 200);
  const unsafePoster = new FormData();
  unsafePoster.set("file", new Blob([video], { type: "video/webm" }), "clip.webm");
  unsafePoster.set("thumbnail", new Blob(["not a JPEG"], { type: "image/jpeg" }), "bad.jpg");
  const noPoster = await a.api("media/upload", unsafePoster);
  assert.equal(noPoster.media.hasThumbnail, false);
  await a.api("posts", { mediaIds: [noPoster.media.id], caption: "Older video" });
  const oldPosterUrl = new URL(noPoster.media.thumbUrl, base);
  const beforeBackfill = await fetch(oldPosterUrl, { headers: { cookie: b.cookie() } });
  assert.equal(beforeBackfill.headers.get("content-type"), "video/webm");
  const r2 = await mf.getR2Bucket("MEDIA", "api");
  await r2.put("thumb/test/backfilled.jpg", poster, { httpMetadata: { contentType: "image/jpeg" } });
  await db.prepare("UPDATE media SET thumb_key = ? WHERE id = ?").bind("thumb/test/backfilled.jpg", noPoster.media.id).run();
  const afterBackfill = await fetch(oldPosterUrl, { headers: { cookie: b.cookie() } });
  assert.equal(afterBackfill.headers.get("content-type"), "image/jpeg");
  assert.deepEqual(Buffer.from(await afterBackfill.arrayBuffer()), poster);
  const restrictedPosterForm = new FormData();
  restrictedPosterForm.set("file", new Blob([video], { type: "video/webm" }), "private.webm");
  restrictedPosterForm.set("thumbnail", new Blob([poster], { type: "image/jpeg" }), "thumbnail.jpg");
  const restrictedVideo = await a.api("media/upload", restrictedPosterForm);
  await a.api("posts", { mediaIds: [restrictedVideo.media.id], caption: "Private video", visibility: "private" });
  const privatePosterUrl = new URL(restrictedVideo.media.thumbUrl, base);
  assert.equal((await fetch(privatePosterUrl, { headers: { cookie: b.cookie() } })).status, 404);
  const privatePoster = await fetch(privatePosterUrl, { headers: { cookie: a.cookie() } });
  assert.equal(privatePoster.status, 200);
  assert.match(privatePoster.headers.get("cache-control"), /private, no-store/);
  assert.deepEqual(Buffer.from(await privatePoster.arrayBuffer()), poster);
  await db.batch(Array.from({ length: 205 }, (_, i) => db.prepare(
    "INSERT INTO reel_comments (id,reel_id,user_id,body,created_at) VALUES (?,?,?,?,?)"
  ).bind("reel-page-" + String(i).padStart(3, "0"), reel.id, b.user.id, "Reel " + i, 1700000000000)));
  const reelComments = [];
  let reelCursor = null;
  do {
    const page = await b.api("reels/" + reel.id + "/comments" + (reelCursor ? "?cursor=" + encodeURIComponent(reelCursor) : ""));
    reelComments.unshift(...page.items);
    reelCursor = page.nextCursor;
  } while (reelCursor);
  assert.equal(reelComments.length, 205);
  assert.equal(new Set(reelComments.map((comment) => comment.id)).size, 205);
  assert.equal(reelComments[0].body, "Reel 0");
  assert.equal(reelComments.at(-1).body, "Reel 204");
  assert.equal((await b.api("reels/" + reel.id + "/save", {})).saved, true);
  // Exercise the opt-in ranking, exact mention destination and reply lifecycle.
  const discovery = await outsider.api("posts/feed?mode=rotate&rank=personalized&limit=40");
  assert.ok(discovery.items.some(item => item.id === post.id && item.recommendation === "suggested"));
  assert.ok(!discovery.items.some(item => item.id === privatePost.id));
  assert.equal(new Set(discovery.items.map(item => item.id)).size, discovery.items.length);
  await outsider.api(p + "/save", {});
  const ranked = (await outsider.api("posts/feed?mode=rotate&rank=personalized&limit=40")).items;
  assert.equal(ranked[0].author.id, a.user.id, "saved creators receive an affinity boost");
  const recentOnly = (await outsider.api("reels?mode=home_latest&limit=24")).items;
  assert.ok(recentOnly.some(item => item.id === reel.id));
  assert.deepEqual(recentOnly.map(item => item.createdAt), recentOnly.map(item => item.createdAt).sort().reverse());
  const followedDiscovery = await b.api("posts/feed?mode=rotate&rank=personalized&limit=40");
  assert.ok(followedDiscovery.items.some(item => item.author.id === a.user.id && item.recommendation === "following"));
  await outsider.api("discovery/feedback", { kind: "post", id: privatePost.id, action: "hide" }, "POST", 404);
  await outsider.api("discovery/feedback", { kind: "post", id: post.id, action: "hide" });
  assert.ok(!(await outsider.api("posts/feed?mode=rotate&rank=personalized&limit=40")).items.some(item => item.id === post.id));
  const favorites = await outsider.api("reels?mode=for_you&limit=24");
  assert.ok(favorites.items.some(item => item.id === reel.id && item.recommendation === "suggested"));
  await outsider.api("discovery/feedback", { kind: "reel", id: reel.id, action: "watch", watchedMs: 8000, durationMs: 8000 });
  assert.ok((await db.prepare("SELECT watched_percent FROM discovery_feedback WHERE user_id=? AND kind='reel' AND content_id=?").bind(outsider.user.id, reel.id).first()).watched_percent > 0);
  for (let i = 0; i < 6; i++) await b.api("posts", { caption: "Fresh session fixture " + i, mediaIds: [], visibility: "public" });
  const freshFeed = "posts/feed?mode=rotate&rank=personalized&fresh=1&limit=2";
  const freshFirst = await outsider.api(freshFeed);
  const freshSecond = await outsider.api(freshFeed);
  assert.equal(freshFirst.items.length, 2);
  assert.equal(freshSecond.items.length, 2);
  assert.ok(freshSecond.items.every(item => !freshFirst.items.some(first => first.id === item.id)));
  const allFreshIds = new Set(freshSecond.items.map(item => item.id));
  let freshCursor = freshSecond.nextCursor;
  let freshPages = 0;
  while (freshCursor) {
    assert.ok(++freshPages < 250);
    const page = await outsider.api(freshFeed + "&cursor=" + encodeURIComponent(freshCursor));
    for (const item of page.items) {
      assert.ok(!allFreshIds.has(item.id), "refresh session never duplicates entries across tiers");
      allFreshIds.add(item.id);
    }
    freshCursor = page.nextCursor;
  }
  assert.ok(freshFirst.items.every(item => allFreshIds.has(item.id)), "previously delivered items remain reachable");
  assert.ok(!allFreshIds.has(privatePost.id) && !allFreshIds.has(post.id), "never includes private or hidden content");
  await t.test("recently delivered but unviewed posts still come before viewed posts", async () => {
    const viewer = await register("qz" + rand);
    const unseen = (await a.api("posts", { caption: "Recently delivered but unseen", mediaIds: [], visibility: "public" })).post;
    const seen = (await a.api("posts", { caption: "Already viewed", mediaIds: [], visibility: "public" })).post;
    const earlier = Date.now() - 2000;
    await db.batch([
      db.prepare("INSERT INTO post_views(post_id,user_id,viewed_at) VALUES(?,?,?)").bind(seen.id, viewer.user.id, earlier),
      db.prepare("INSERT INTO feed_deliveries(user_id,kind,content_id,delivered_at) VALUES(?,?,?,?)").bind(viewer.user.id, "post", unseen.id, earlier),
    ]);
    const found = [];
    let cursor = null, pages = 0;
    do {
      const page = await viewer.api(freshFeed + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
      found.push(...page.items);
      cursor = page.nextCursor;
      assert.ok(++pages < 250);
    } while (cursor);
    assert.ok(found.findIndex(item => item.id === unseen.id) >= 0);
    assert.ok(found.findIndex(item => item.id === seen.id) > found.findIndex(item => item.id === unseen.id));
    assert.equal(found.find(item => item.id === unseen.id).feedUnseen, true);
    assert.equal(found.find(item => item.id === seen.id).feedUnseen, false);
    assert.equal(new Set(found.map(item => item.id)).size, found.length);
  });
  await t.test("reels prioritize unviewed items over viewed deliveries", async () => {
    const viewer = await register("rv" + rand);
    const watched = "D".repeat(25) + "0";
    const delivered = "D".repeat(25) + "1";
    const unseen = "D".repeat(25) + "2";
    const earlier = Date.now() - 3000;
    await db.batch([
      ...[watched, delivered, unseen].map(id =>
        db.prepare("INSERT INTO reels(id,user_id,media_id,caption,created_at) VALUES(?,?,?,?,?)")
          .bind(id, a.user.id, clip.media.id, "Unseen reel test", earlier)),
      db.prepare("INSERT INTO reel_views(reel_id,user_id,viewed_at) VALUES(?,?,?)").bind(watched, viewer.user.id, earlier),
      db.prepare("INSERT INTO feed_deliveries(user_id,kind,content_id,delivered_at) VALUES(?,?,?,?)").bind(viewer.user.id, "reel", delivered, earlier)
    ]);
    const results = [];
    let cursor = null, pages = 0, sawPendingUnseenTier = false;
    do {
      const page = await viewer.api("reels?mode=for_you&fresh=1&limit=2" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
      results.push(...page.items);
      if (page.nextCursor) {
        const next = JSON.parse(Buffer.from(page.nextCursor, "base64url").toString());
        if (next[5] === 1 && next[7] === 2) {
          sawPendingUnseenTier = true;
          assert.equal(page.nextHasUnseen, true);
        }
      }
      cursor = page.nextCursor;
      assert.ok(++pages < 250, "reel pagination must terminate");
    } while (cursor);
    const index = id => results.findIndex(item => item.id === id);
    assert.ok(index(unseen) >= 0 && index(delivered) > index(unseen));
    assert.ok(index(watched) > index(delivered));
    assert.equal(results[index(delivered)].feedUnseen, true);
    assert.equal(results[index(watched)].feedUnseen, false);
    assert.equal(new Set(results.map(item => item.id)).size, results.length);
    assert.ok(sawPendingUnseenTier, "the next cursor identifies a second unseen tier");
    const old = Buffer.from(JSON.stringify([null, null, null, null, 0, 1, Date.now(), 1])).toString("base64url");
    const legacy = await viewer.api("reels?mode=for_you&fresh=1&limit=2&cursor=" + encodeURIComponent(old));
    assert.ok(legacy.items.every(item => item.feedUnseen === false), "old version-one cursors keep their original meaning");
    await db.prepare("DELETE FROM reels WHERE caption = 'Unseen reel test'").run();
  });
  const smallCreatorId = "A".repeat(26);
  await db.batch([
    db.prepare("INSERT INTO users (id,username,email,password_hash,full_name,created_at,updated_at) VALUES (?,?,?,?,?,?,?)")
      .bind(smallCreatorId,"small"+rand,"small"+rand+"@example.test","fixture","New creator",Date.now(),Date.now()),
    db.prepare("INSERT INTO user_profiles (user_id,updated_at) VALUES (?,?)").bind(smallCreatorId,Date.now())
  ]);
  const lowView = "B".repeat(26);
  await db.prepare("INSERT INTO reels(id,user_id,media_id,caption,created_at,view_count) VALUES(?,?,?,?,?,?)")
    .bind(lowView, smallCreatorId, clip.media.id, "Fresh creator #outdoors", Date.now(), 0).run();
  for (let index = 0; index < 4; index++) {
    await db.prepare("INSERT INTO reels(id,user_id,media_id,caption,created_at,view_count,like_count) VALUES(?,?,?,?,?,?,?)")
      .bind("C".repeat(25) + index, a.user.id, clip.media.id, "Popular #outdoors", Date.now(), 300, 220).run();
  }
  const deliveredReels = await outsider.api("reels?mode=for_you&fresh=1&limit=24");
  assert.ok(deliveredReels.items.slice(0, 3).some(item => item.id === lowView && item.recommendation === "suggested"),
    "a low view video from a new creator earns a discovery slot alongside established content");
  assert.ok(deliveredReels.items.some(item => item.id === reel.id));
  assert.equal(new Set(deliveredReels.items.map(item => item.id)).size, deliveredReels.items.length);
  assert.ok((await db.prepare("SELECT 1 FROM feed_deliveries WHERE user_id = ? AND kind = 'reel' AND content_id = ?").bind(outsider.user.id, reel.id).first()));
  const suggestion = (await a.api("users/mentions/lookup?q=" + b.user.username)).items.find(user => user.id === b.user.id);
  assert.equal(suggestion.badgeColor, "gold");
  assert.equal(suggestion.avatarUrl, avatarUrl);
  assert.equal(suggestion.isVerified, true);
  assert.deepEqual((await a.api("users/mentions/lookup?names=does_not_exist")).items, []);
  const mentioned = (await b.api(p + "/comments", { body: "Hi @" + outsider.user.username + " and @" + outsider.user.username + ", @does_not_exist", parentId: newComment.id })).comment;
  const mentions = (await outsider.api("notifications")).items.filter(item => item.type === "mention" && item.entityId === post.id);
  assert.equal(mentions.length, 1);
  assert.equal(mentions[0].commentId, mentioned.id);
  assert.equal(mentions[0].actor.id, b.user.id);
  const focus = (await outsider.api(p + "/comments?focus=" + mentioned.id)).items.find(item => item.id === mentioned.id);
  assert.equal(focus.parentId, newComment.id);
  assert.equal(focus.author.badgeColor, "gold");
  await outsider.api("comments/" + mentioned.id, { body: "Not mine" }, "PATCH", 403);
  assert.equal((await b.api("comments/" + mentioned.id, { body: "Edited" }, "PATCH")).body, "Edited");
  await b.api("comments/" + mentioned.id, undefined, "DELETE");
  assert.ok(!(await outsider.api(p + "/comments?focus=" + mentioned.id)).items.find(item => item.id === mentioned.id));
  const root = (await b.api("reels/" + reel.id + "/comments", { body: "Parent" })).comment;
  const reply = (await b.api("reels/" + reel.id + "/comments", { body: "Reply", parentId: root.id })).comment;
  assert.equal(reply.parentId, root.id);
  assert.equal(reply.author.badgeColor, "gold");
  const likePath = "reels/" + reel.id + "/comments/" + reply.id + "/like";
  assert.equal((await outsider.api(likePath, {})).likeCount, 1);
  const popular = await outsider.api("reels/" + reel.id + "/comments?sort=relevance");
  assert.equal(popular.items[0].id, reply.id);
  const olderPopular = await outsider.api("reels/" + reel.id + "/comments?sort=relevance&cursor=" + encodeURIComponent(popular.nextCursor));
  assert.ok(!olderPopular.items.some(item => popular.items.some(first => first.id === item.id)));
  assert.equal((await outsider.api(p + "/comments?sort=newest")).items[0].id, newComment.id);
  assert.equal((await outsider.api(likePath, {})).likeCount, 1);
  assert.equal((await outsider.api("reels/" + reel.id + "/comments")).items.find(row => row.id === reply.id).likedByMe, true);
  assert.equal((await outsider.api(likePath, undefined, "DELETE")).likeCount, 0);
  assert.equal((await outsider.api("reels/" + reel.id)).reel.commentCount, 207);
  await outsider.api("reels/" + reel.id + "/comments/" + reply.id, undefined, "DELETE", 403);
  await b.api("reels/" + reel.id + "/comments/" + reply.id, undefined, "DELETE");
  assert.ok(!(await b.api("reels/" + reel.id + "/comments?focus=" + reply.id)).items.some(item => item.id === reply.id));
  const saved = await b.api("reels/saved/me");
  assert.equal(saved.items[0].media.id, clip.media.id);
  assert.equal(saved.items[0].savedByMe, true);
  assert.deepEqual(await b.download(saved.items[0].media.url), video);
  assert.equal((await b.api("reels/" + reel.id + "/save", {})).saved, false);
  assert.equal((await b.api("reels/saved/me")).items.length, 0);
  await t.test("unique reports, review, media access, restoration and final removal", async () => {
    const reporters = [b, outsider, await register("qe"+rand), await register("qf"+rand)];
    const report = (person, kind, id, status) => person.api("discovery/feedback", {
      kind,id,action:"report",reason:"harassment",details:"Review this please"
    },"POST",status);
    const path = "moderation/post/"+post.id;
    const review = () => b.api(path+"?staff=1");
    await report(a,"post",post.id,403);
    await b.api("discovery/feedback",{action:"report",kind:"post",id:post.id,reason:"invalid"},"POST",400);
    assert.equal((await fetch(new URL(media.url,base),{headers:{cookie:b.cookie()}})).status,200);
    await outsider.api("moderation/queue",undefined,"GET",403);
    for (const person of reporters.slice(0,3)) {
      await report(person,"post",post.id);
      assert.equal((await a.api("posts/"+post.id)).post.id,post.id);
    }
    await report(b,"post",post.id,409);
    assert.equal((await review()).reports.length,3);
    assert.equal((await b.api("moderation/queue")).totals.PUBLISHED,1);
    await report(reporters[3],"post",post.id);
    const flagged = await review();
    assert.equal(flagged.state,"UNDER_REVIEW");
    assert.equal(flagged.reports.length,4);
    assert.equal((await b.api("moderation/queue?state=UNDER_REVIEW")).items[0].target_id,post.id);
    assert.equal((await a.api(path)).reports,undefined);
    await outsider.api(path+"?staff=1",undefined,"GET",404);
    await outsider.api(path,{state:"RESTORED",revision:flagged.revision},"POST",403);
    for (const person of [a,b]) {
      const notices = (await person.api("notifications")).items.filter(n=>n.entityId==="post:"+post.id);
      assert.equal(notices.length,1);
      assert.equal(notices[0].entityType,person===a?"moderation":"moderation_staff");
    }
    const publicMedia = () => fetch(new URL(media.url,base),{headers:{cookie:b.cookie()}});
    assert.equal((await publicMedia()).status,404);
    await b.download("/api/moderation/media/"+media.id);
    await outsider.api("moderation/media/"+media.id,undefined,"GET",403);
    await outsider.api("posts/"+post.id,undefined,"GET",404);
    for (const route of ["posts/feed?mode=all","posts/feed?mode=rotate","posts/feed?mode=recommended",
      "users/"+a.user.username+"/posts","search?q=photo&type=posts"]) {
      const res = await outsider.api(route);
      assert.ok(!(res.items||res.posts).some(item=>item.id===post.id),route);
    }
    await b.api(path,{state:"UNDER_REVIEW",revision:flagged.revision});
    await b.api(path,{state:"REMOVED",revision:flagged.revision,confirm:true},"POST",409);
    await b.api(path,{state:"RESTORED",revision:(await review()).revision});
    assert.equal((await outsider.api("posts/"+post.id)).post.id,post.id);
    assert.equal((await publicMedia()).status,200);
    assert.equal((await a.api(path)).state,"RESTORED");
    await report(b,"post",post.id,409);
    const removed=(await a.api("posts",{caption:"Review removal",mediaIds:[]})).post;
    await Promise.all(reporters.map(person=>report(person,"post",removed.id)));
    const deletePath="moderation/post/"+removed.id;
    const data=await b.api(deletePath+"?staff=1");
    assert.equal(data.state,"UNDER_REVIEW");
    assert.equal(data.history.length,1);
    await b.api(deletePath,{state:"REMOVED",revision:data.revision,confirm:true,reason:"Abuse"});
    await outsider.api("posts/"+removed.id,undefined,"GET",404);
    assert.equal((await a.api(deletePath)).state,"REMOVED");
    assert.equal((await a.api("notifications")).items.filter(n=>n.entityId==="post:"+removed.id).length,2);
    await Promise.all(reporters.map(person=>report(person,"reel",reel.id)));
    const reelPath="moderation/reel/"+reel.id;
    const {revision}=await b.api(reelPath+"?staff=1");
    await b.api(reelPath,{state:"REMOVED",revision},"POST",400);
    await b.api(reelPath,{state:"REMOVED",revision,confirm:true,reason:"Guidelines"});
    assert.equal((await a.api(reelPath)).reason,"Guidelines");
    assert.equal((await b.api(reelPath+"?staff=1")).history.length,2);
    await b.api(reelPath,{state:"RESTORED",revision:(await b.api(reelPath+"?staff=1")).revision},"POST",409);
    await outsider.api("reels/"+reel.id,undefined,"GET",404);
    for (const route of ["reels/public","reels?mode=for_you","reels?mode=home_latest"]) {
      assert.ok(!(await outsider.api(route)).items.some(item=>item.id===reel.id));
    }
  });
  await t.test("official follows backfill and registration", async () => {
    await db.prepare("DROP TABLE official_accounts").run();
    for (const name of ["alix.official","alphaandomegacollege"]) {
      await db.prepare("INSERT INTO users(id,username,email,password_hash,full_name,created_at,updated_at) VALUES(?,?,?,'fixture',?,1,1)")
        .bind(name,name,name+"@example.test",name).run();
    }
    await db.prepare("INSERT INTO follows VALUES(?,'alix.official',1)").bind(a.user.id).run();
    const sql=fs.readFileSync("worker-source/migrations/0017_official_follows.sql","utf8");
    const statements = sql.replace(/^--.*$/gm,"").trim().split(/;\s*\n(?=CREATE |INSERT |UPDATE )/).map(chunk=>db.prepare(chunk));
    await db.prepare("UPDATE users SET username='lookalike' WHERE id='alix.official'").run();
    await assert.rejects(db.batch(statements));
    await db.prepare("UPDATE users SET username='alix.official' WHERE id='alix.official'").run();
    await db.batch(statements);
    await db.prepare("INSERT INTO posts(id,user_id,caption,created_at,updated_at) VALUES(?, 'alix.official','Welcome!',1,1)").bind("Z".repeat(26)).run();
    const newcomer=await register("qg"+rand);
    assert.ok((await newcomer.api("posts/feed?mode=home_following")).items.some(item=>item.author.username==="alix.official" && item.author.isVerified));
    assert.equal(newcomer.user.stats.following,2);
    for (const person of [a,b,newcomer]) {
      assert.equal(await db.prepare("SELECT count(*) n FROM follows JOIN official_accounts ON following_id=user_id WHERE follower_id=?").bind(person.user.id).first("n"),2);
    }
    assert.equal(await db.prepare("SELECT created_at FROM follows WHERE follower_id=? AND following_id='alix.official'").bind(a.user.id).first("created_at"),1);
    assert.equal(await db.prepare("SELECT count(*) n FROM users WHERE id IN (SELECT user_id FROM official_accounts) AND is_verified=1 AND followers_count=(SELECT count(*) FROM follows WHERE following_id=users.id)").first("n"),2);
    await assert.rejects(db.prepare("UPDATE users SET is_verified=0 WHERE id='alix.official'").run());
    for (const official of ["alix.official", "alphaandomegacollege"]) {
      const profile = await a.api("users/"+official);
      assert.equal(profile.profile.requiredFollow, true);
      assert.equal((await a.api("users/"+official+"/follow", {}, "POST")).requiredFollow, true);
      const before = await db.prepare("SELECT created_at FROM follows WHERE follower_id=? AND following_id=?").bind(a.user.id,official).first();
      assert.ok(before);
      await a.api("users/"+official+"/follow", undefined, "DELETE", 403);
      await a.api("users/"+official+"/follow", undefined, "DELETE", 403);
      assert.deepEqual(await db.prepare("SELECT created_at FROM follows WHERE follower_id=? AND following_id=?").bind(a.user.id,official).first(), before);
    }
    const connections = await a.api("users/"+a.user.username+"/following");
    assert.ok(connections.items.filter(u => ["alix.official", "alphaandomegacollege"].includes(u.username)).every(u => u.requiredFollow && u.followState === "following"));
    assert.equal((await a.api("users/"+b.user.username)).profile.requiredFollow, false);
    await a.api("users/"+b.user.id+"/follow", {}, "POST");
    await a.api("users/"+b.user.id+"/follow", undefined, "DELETE");
    assert.equal((await a.api("users/"+b.user.username)).profile.followState, "none");
  });
});

test("standalone pages serve their own HTML without redirect loops", async (t) => {
  const mf = new Miniflare({
    compatibilityDate: "2025-09-01",
    modules: true,
    scriptPath: "worker-deployed/worker.js",
    modulesRoot: ".",
    assets: {
      directory: "worker-deployed/public",
      binding: "ASSETS",
      routerConfig: { has_user_worker: true, invoke_user_worker_ahead_of_assets: true },
    },
  });
  t.after(() => mf.dispose());

  const association = await mf.dispatchFetch(new URL("/.well-known/assetlinks.json", await mf.ready).href);
  assert.equal(association.status, 200);
  assert.match(association.headers.get("content-type"), /application\/json/);
  const [rule] = await association.json();
  assert.equal(rule.target.package_name, "com.alix.app");
  assert.ok(rule.relation.includes("delegate_permission/common.handle_all_urls"));
  assert.equal(rule.target.sha256_cert_fingerprints[0].replaceAll(":", "").toLowerCase(), "d328486d747991f10eeb7b55134ea1fb16a93b16cd5845384aaa96f14aa1b9ce");

  const apk = await mf.dispatchFetch(new URL('/download/alix-1.1.23.apk', await mf.ready).href);
  assert.equal(apk.status, 200);
  assert.match(apk.headers.get('content-type'), /application\/vnd\.android\.package-archive/);
  assert.match(apk.headers.get('content-disposition'), /^attachment/);
  assert.equal(Buffer.from(await apk.arrayBuffer()).subarray(0, 4).toString('hex'), '504b0304');
  const apkHead = await mf.dispatchFetch(new URL('/download/alix-1.1.23.apk', await mf.ready).href, { method: 'HEAD' });
  assert.equal(apkHead.status, 200);
  assert.match(apkHead.headers.get('content-disposition'), /^attachment/);
  const missingApk = await mf.dispatchFetch(new URL('/download/alix-0.0.0.apk', await mf.ready).href);
  assert.equal(missingApk.status, 404);

  for (const [path, title] of [
    ["/messages/new/", "New message"],
    ["/calls/", "Calls"],
    ["/support/", "Support"],
    ["/unsubscribe", "Email preferences"],
  ]) {
    const response = await mf.dispatchFetch(new URL(path, await mf.ready).href, { redirect: "manual" });
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), new RegExp(`<title>${title} · ALIX</title>`), path);
  }
  const refresh = await mf.dispatchFetch(new URL("/messages", await mf.ready).href);
  assert.equal(refresh.status, 200);
  const html = await refresh.text();
  const groupScript = html.match(/src="(\/assets\/alix-groups\.js\?v=\d+)"/)?.[1];
  assert.ok(groupScript, "the inbox needs the group script");
  const groupAsset = await mf.dispatchFetch(new URL(groupScript, await mf.ready).href);
  assert.equal(groupAsset.status, 200);
  assert.match(groupAsset.headers.get("content-type"), /javascript/);
  const missingScript = await mf.dispatchFetch(new URL("/assets/alix-does-not-exist.js?v=1", await mf.ready).href);
  assert.equal(missingScript.status, 404, "missing JS must not receive the SPA shell");
});

test("notification actions open the matching call or chat and decline without opening a window", async () => {
  const handlers = {};
  const operations = [];
  const callId = "01ARZ3NDEKTSV4RRFFQ69G5FAV";
  const client = {
    navigate: async path => { operations.push(["navigate", path]); return client; },
    focus: async () => { operations.push(["focus"]); },
  };
  runInNewContext(fs.readFileSync("worker-deployed/public/sw.js", "utf8"), {
    URL,
    fetch: async (path, options) => {
      operations.push([options.method, path, options.credentials]);
      return new Response(null, { status: 204 });
    },
    self: {
      location: { origin: "https://alix.example.test" },
      addEventListener: (name, fn) => { handlers[name] = fn; },
      clients: { matchAll: async () => [client], openWindow: async path => operations.push(["window", path]) },
    },
  });
  async function click(action, data = { callId }) {
    let completion;
    handlers.notificationclick({ action, notification: { data, close() {} }, waitUntil: p => { completion = p; } });
    await completion;
    return operations.splice(0);
  }
  assert.deepEqual(await click("answer"), [["navigate", `/?call=${callId}&answer=1`], ["focus"]]);
  assert.deepEqual(await click("decline"), [["POST", `/api/calls/${callId}/decline`, "same-origin"]]);
  assert.deepEqual(await click("reply", { conversationId: callId }),
    [["navigate", `/messages/${callId}?reply=1`], ["focus"]]);
  assert.deepEqual(await click("reply", { conversationId: "../admin", url: "https://elsewhere.example/" }),
    [["navigate", "/messages"], ["focus"]]);
});
