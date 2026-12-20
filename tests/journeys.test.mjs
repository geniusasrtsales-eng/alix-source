import { once } from "node:events";
import WebSocket from "ws";
import assert from "node:assert/strict";
import fs from "node:fs";
import { Miniflare } from "miniflare";
import { execFileSync } from "node:child_process";
import { test } from "node:test";

// Run from the repository root. Both workers use isolated storage, with no external services.
test("registration, messaging, publishing and saved content survive retries and sign-in", async (t) => {
  const common = {
    compatibilityDate: "2025-09-01",
    outboundService: () => new Response(null, { status: 503 }),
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
        serviceBindings: { API: "api" },
      },
      {
        ...common,
        name: "api",
        modules: [{ type: "ESModule", path: "worker-source/index.js" }],
        compatibilityFlags: ["nodejs_compat"],
        bindings: {
          ENVIRONMENT: "development",
          APP_ORIGIN: "http://localhost:8080",
          PBKDF2_ITERATIONS: "100000",
        },
        durableObjects: {
          RATE_LIMITER: "RateLimiter",
          PRESENCE: "PresenceHub",
          MESSENGER: "MessengerRoom",
        },
      },
    ],
  });
  t.after(() => mf.dispose());
  const base = new URL("/api/", await mf.ready).href;
  const db = await mf.getD1Database("DB", "api");
  await db.exec(
    fs.readFileSync("tests/local.sql", "utf8").split("\n").slice(1).join("\n"),
  );
  const password = crypto.randomUUID() + "A2";
  async function register(username) {
    let cookie = "";
    async function api(path, body, method = body ? "POST" : "GET", status) {
      const form = body instanceof FormData || body instanceof Blob;
      const res = await fetch(base + path, {
        method,
        headers: {
          cookie,
          ...(form ? {} : { "content-type": "application/json" }),
        },
        body: form ? body : JSON.stringify(body),
        redirect: "error",
      });
      if (res.headers.has("set-cookie"))
        cookie = res.headers.get("set-cookie").split(";")[0];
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
        headers: { cookie },
      });
    }
    async function download(path) {
      const response = await fetch(new URL(path, base), {
        headers: { cookie },
      });
      assert.equal(response.status, 200);
      return Buffer.from(await response.arrayBuffer());
    }
    return { api, user, input, connect, download };
  }
  const rand = crypto.randomUUID().slice(0, 7);
  const a = await register("qa" + rand),
    b = await register("qb" + rand);
  await a.api("auth/register", a.input, "POST", 409);
  await a.api("users/me", { bio: "First" }, "PATCH");
  await a.api("users/me", { fullName: "Updated QA" }, "PATCH");
  assert.equal((await b.api("users/" + a.user.username)).profile.bio, "First");
  await b.api("users/" + a.user.id + "/follow", {});
  assert.equal(
    (await b.api("people?query=" + a.user.username)).items[0].id,
    a.user.id,
  );
  const { id } = await a.api("conversations", { userId: b.user.id });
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
  const { media } = await a.api("media/upload", form);
  const { post } = await a.api("posts", {
    mediaIds: [media.id],
    caption: "Test photo",
  });
  assert.deepEqual(
    await b.download(media.url),
    fs.readFileSync("worker-deployed/public/favicon-32.png"),
  );
  form.set("purpose", "story");
  const photo = await a.api("media/upload", form);
  const { story } = await a.api("stories", {
    mediaId: photo.media.id,
    caption: "Photo",
  });
  assert.equal((await b.api("stories/" + story.id)).story.caption, "Photo");
  await b.api("stories/" + story.id + "/view", {});
  const p = "posts/" + post.id;
  await b.api(p + "/like", {});
  await b.api(p + "/save", {});
  await b.api(p + "/comments", { body: "Great" });
  assert.equal((await b.api(p)).post.likedByMe, true);
  assert.equal((await b.api(p + "/comments")).items[0].body, "Great");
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
  assert.equal((await b.api(chat + "/messages")).items[0].id, sent.id);
  assert.ok(
    (await b.api("posts/saved/me")).items.some((i) => i.id === post.id),
  );
  form.set("purpose", "reel");
  const group = await a.api("chat/groups", {
    title: "Weekend",
    userIds: [b.user.id, b.user.id],
  });
  assert.equal(group.members, 2);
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
  const clip = await a.api("media/upload", form);
  const reel = await a.api("reels", {
    mediaId: clip.media.id,
    caption: "Local video",
  });
  assert.equal((await b.api("reels/" + reel.id + "/save", {})).saved, true);
  const saved = await b.api("reels/saved/me");
  assert.equal(saved.items[0].media.id, clip.media.id);
  assert.equal(saved.items[0].savedByMe, true);
  assert.deepEqual(await b.download(saved.items[0].media.url), video);
  assert.equal((await b.api("reels/" + reel.id + "/save", {})).saved, false);
  assert.equal((await b.api("reels/saved/me")).items.length, 0);
});
