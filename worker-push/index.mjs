var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.ts
var ALLOWED_ORIGINS = [
  "https://alix.alphaandomegacollege.org",
  "https://alix-app.geraldmariba.workers.dev"
];
var cors = /* @__PURE__ */ __name((origin, appOrigin) => ({
  "access-control-allow-origin": origin && (ALLOWED_ORIGINS.indexOf(origin) !== -1 || origin.endsWith(".geraldmariba.workers.dev") || origin.endsWith(".pages.dev")) ? origin : appOrigin ?? "*",
  "access-control-allow-credentials": "true",
  "access-control-allow-headers": "content-type, authorization",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS"
}), "cors");
async function currentUserId(request, env) {
  const cookie = request.headers.get("cookie") ?? "";
  const auth = request.headers.get("authorization");
  const headers = new Headers();
  if (cookie)
    headers.set("cookie", cookie);
  if (auth)
    headers.set("authorization", auth);
  const res = await env.API.fetch("https://alix-api/api/auth/session", { headers });
  if (!res.ok)
    return null;
  const data = await res.json().catch(() => null);
  return data?.user?.id ?? null;
}
__name(currentUserId, "currentUserId");
var cached = null;
var b64url = /* @__PURE__ */ __name((bytes) => {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = "";
  for (const b of view)
    s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}, "b64url");
var b64json = /* @__PURE__ */ __name((v) => b64url(new TextEncoder().encode(JSON.stringify(v))), "b64json");
function pemToDer(pem) {
  const body = pem.replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "");
  const bin = atob(body);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1)
    out[i] = bin.charCodeAt(i);
  return out.buffer;
}
__name(pemToDer, "pemToDer");
async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1e3);
  if (cached && cached.exp - 60 > now)
    return cached.value;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToDer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const unsigned = `${b64json({ alg: "RS256", typ: "JWT" })}.${b64json({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: sa.token_uri ?? "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600
  })}`;
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const res = await fetch(sa.token_uri ?? "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${b64url(sig)}`
    }).toString()
  });
  if (!res.ok) {
    console.error("fcm_token_failed", res.status, (await res.text()).slice(0, 300));
    return null;
  }
  const body = await res.json();
  if (!body.access_token)
    return null;
  cached = { value: body.access_token, exp: now + (body.expires_in ?? 3600) };
  return cached.value;
}
__name(accessToken, "accessToken");
async function sendToToken(sa, token, access, msg) {
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
    body: JSON.stringify({
      message: Object.assign(
        {
          token,
          data: msg.channel === "alix_messages" ? { ...(msg.data ?? {}), title: msg.title || "ALIX", body: msg.body || "" } : (msg.data ?? {}),
          android: {
            priority: msg.priority ?? "high",
            ttl: msg.channel === "alix_calls" ? "60s" : "86400s"
          }
        },
        // Calls must reach the service even when the app is closed so it can
        // open the full-screen ringing UI; a `notification` block would be
        // auto-displayed by the system instead and onMessageReceived skipped.
        msg.channel === "alix_calls" || msg.channel === "alix_messages" ? {} : {
          notification: { title: msg.title, body: msg.body },
          android: {
            priority: msg.priority ?? "high",
            notification: {
              channel_id: msg.channel ?? "alix_social",
              sound: "default"
            }
          }
        }
      )
    })
  });
  if (res.ok)
    return true;
  const text = await res.text().catch(() => "");
  console.error("fcm_send_failed", res.status, text.slice(0, 300));
  const dead = res.status === 404 || text.includes("UNREGISTERED") || text.includes("INVALID_ARGUMENT") || text.includes("not a valid FCM registration token");
  return !dead;
}
__name(sendToToken, "sendToToken");
function activityText(note) {
  const actor = note.username ? "@" + note.username : "Someone";
  const kind = note.entity_type === "reel" ? "reel" : note.entity_type === "story" ? "story" : "post";
  const preview = String(note.preview || "").replace(/\s+/g, " ").trim().slice(0, 120);
  switch (note.type) {
    case "like": return actor + " liked your " + kind + ".";
    case "comment": return actor + " commented on your " + kind + (preview ? ": “" + preview + "”" : ".");
    case "comment_like": return actor + " liked your comment.";
    case "follow": return actor + " started following you.";
    case "follow_request": return actor + " requested to follow you.";
    case "follow_accepted": return actor + " accepted your follow request.";
    case "message_reaction": return actor + " reacted " + preview + " to your message.";
    default: return preview || "You have new activity on ALIX";
  }
}
async function pumpNotifications(env) {
  if (!env.FCM_SERVICE_ACCOUNT)
    return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS push_sent (notification_id TEXT PRIMARY KEY NOT NULL, at INTEGER NOT NULL)"
  ).run();
  const seeded = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_sent").first();
  if (!seeded || !seeded.n) {
    await env.DB.prepare("INSERT OR IGNORE INTO push_sent (notification_id, at) SELECT id, ? FROM notifications").bind(Date.now()).run();
    return;
  }
  const cutoff = Date.now() - 15 * 60 * 1e3;
  const { results } = await env.DB.prepare(
    `SELECT n.id, n.user_id, n.preview, n.type, n.entity_type, n.entity_id, actor.username
       FROM notifications n
       LEFT JOIN users actor ON actor.id = n.actor_id
       LEFT JOIN push_sent s ON s.notification_id = n.id
      WHERE s.notification_id IS NULL AND n.created_at > ?
      ORDER BY n.created_at ASC
      LIMIT 25`
  ).bind(cutoff).all();
  const pending = results ?? [];
  if (!pending.length)
    return;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const access = await accessToken(sa);
  if (!access)
    return;
  for (const note of pending) {
    const devices = await env.DB.prepare("SELECT token FROM push_devices WHERE user_id = ?").bind(note.user_id).all();
    const tokens = (devices.results ?? []).map((d) => d.token);
    if (tokens.length) {
      const delivered = await Promise.all(
        tokens.map(
          (token) => sendToToken(sa, token, access, {
            title: "ALIX",
            body: activityText(note),
            data: {
              type: note.type === "message_reaction" ? "message" : note.type,
              notificationId: note.id,
              entityType: note.entity_type ?? "",
              entityId: note.entity_id ?? "",
              ...(note.type === "message_reaction" ? { conversationId: note.entity_id ?? "", recipientId: note.user_id } : {})
            },
            channel: note.type === "message" || note.type === "message_reaction" ? "alix_messages" : "alix_social"
          })
        )
      );
      const dead = tokens.filter((_, i) => !delivered[i]);
      await Promise.all(
        dead.map(
          (token) => env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(token).run().catch(() => void 0)
        )
      );
    }
    await env.DB.prepare("INSERT OR IGNORE INTO push_sent (notification_id, at) VALUES (?, ?)").bind(note.id, Date.now()).run();
  }
}
__name(pumpNotifications, "pumpNotifications");
async function pumpMessages(env) {
  if (!env.FCM_SERVICE_ACCOUNT)
    return;
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS push_msg_sent (message_id TEXT PRIMARY KEY NOT NULL, at INTEGER NOT NULL)"
  ).run();
  const seeded = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_msg_sent").first();
  if (!seeded || !seeded.n) {
    await env.DB.prepare("INSERT OR IGNORE INTO push_msg_sent (message_id, at) SELECT id, ? FROM messages").bind(Date.now()).run();
    return;
  }
  const cutoff = Date.now() - 15 * 60 * 1e3;
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.conversation_id, m.sender_id, m.body,
            u.full_name AS sender_name, u.username AS sender_username
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       LEFT JOIN push_msg_sent s ON s.message_id = m.id
      WHERE s.message_id IS NULL AND m.created_at > ? AND m.deleted_at IS NULL
      ORDER BY m.created_at ASC
      LIMIT 25`
  ).bind(cutoff).all();
  const pending = results ?? [];
  if (!pending.length)
    return;
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const access = await accessToken(sa);
  if (!access)
    return;
  for (const message of pending) {
    const recipients = await env.DB.prepare(
      "SELECT p.user_id FROM conversation_participants p LEFT JOIN notification_preferences n ON n.user_id=p.user_id WHERE p.conversation_id = ? AND p.user_id != ? AND COALESCE(p.is_muted, 0) = 0 AND COALESCE(n.notify_messages, 1) = 1"
    ).bind(message.conversation_id, message.sender_id).all();
    const userIds = (recipients.results ?? []).map((r) => r.user_id);
    if (userIds.length) {
      const placeholders = userIds.map(() => "?").join(",");
      const devices = await env.DB.prepare(
        `SELECT token,user_id FROM push_devices WHERE user_id IN (${placeholders})`
      ).bind(...userIds).all();
      const deviceRows = devices.results ?? [];
      const preview = (message.body || "").trim().slice(0, 160) || "Sent you a message";
      const delivered = await Promise.all(
        deviceRows.map(
          (device) => sendToToken(sa, device.token, access, {
            title: message.sender_name || `@${message.sender_username}`,
            body: preview,
            data: {
              type: "message",
              conversationId: message.conversation_id,
              messageId: message.id,
              recipientId: device.user_id
            },
            channel: "alix_messages"
          })
        )
      );
      const dead = deviceRows.filter((_, i) => !delivered[i]).map((device) => device.token);
      await Promise.all(
        dead.map(
          (token) => env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(token).run().catch(() => void 0)
        )
      );
    }
    await env.DB.prepare("INSERT OR IGNORE INTO push_msg_sent (message_id, at) VALUES (?, ?)").bind(message.id, Date.now()).run();
  }
}
__name(pumpMessages, "pumpMessages");
var src_default = {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(Promise.all([pumpNotifications(env), pumpMessages(env)]));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const headers = cors(origin, env.APP_ORIGIN);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    const respond = /* @__PURE__ */ __name((body, status = 200) => new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json", ...headers }
    }), "respond");
    if (url.pathname === "/api/push/devices") {
      const userId = await currentUserId(request, env);
      if (!userId)
        return respond({ error: "unauthorized" }, 401);
      if (request.method === "POST") {
        const body = await request.json().catch(() => null);
        const token = typeof body?.token === "string" ? body.token.trim() : "";
        if (!token || token.length < 20 || token.length > 4096) {
          return respond({ error: "invalid_token" }, 400);
        }
        const platform = body?.platform === "ios" ? "ios" : "android";
        const now = Date.now();
        if (env.FCM_SERVICE_ACCOUNT) {
          try {
            const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
            const access = await accessToken(sa);
            if (access) {
              const check = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
                method: "POST",
                headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
                body: JSON.stringify({ validate_only: true, message: { token } })
              });
              if (!check.ok) {
                const text = await check.text().catch(() => "");
                if (check.status === 404 || text.includes("INVALID_ARGUMENT") || text.includes("UNREGISTERED")) {
                  await env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(token).run().catch(() => void 0);
                  return respond({ registered: false, invalid_token: true, detail: text.slice(0, 160) }, 400);
                }
              }
            }
          } catch {
          }
        }
        await env.DB.prepare(
          `INSERT INTO push_devices (token, user_id, platform, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(token) DO UPDATE SET user_id = excluded.user_id, platform = excluded.platform, updated_at = excluded.updated_at`
        ).bind(token, userId, platform, now, now).run();
        return respond({ registered: true, push_configured: Boolean(env.FCM_SERVICE_ACCOUNT) });
      }
      if (request.method === "DELETE") {
        const body = await request.json().catch(() => null);
        const token = typeof body?.token === "string" ? body.token.trim() : "";
        if (!token)
          return respond({ error: "invalid_token" }, 400);
        await env.DB.prepare("DELETE FROM push_devices WHERE token = ? AND user_id = ?").bind(token, userId).run();
        return respond({ removed: true });
      }
      if (request.method === "GET") {
        const rows = await env.DB.prepare(
          "SELECT platform, created_at, updated_at FROM push_devices WHERE user_id = ?"
        ).bind(userId).all();
        return respond({ devices: rows.results ?? [], push_configured: Boolean(env.FCM_SERVICE_ACCOUNT) });
      }
      return respond({ error: "method_not_allowed" }, 405);
    }
    if (url.pathname === "/api/push/test" && request.method === "POST") {
      const userId = await currentUserId(request, env);
      if (!userId)
        return respond({ error: "unauthorized" }, 401);
      if (!env.FCM_SERVICE_ACCOUNT)
        return respond({ error: "fcm_not_configured" }, 503);
      const rows = await env.DB.prepare("SELECT token FROM push_devices WHERE user_id = ?").bind(userId).all();
      const tokens = (rows.results ?? []).map((r) => r.token);
      if (!tokens.length)
        return respond({ error: "no_devices" }, 404);
      let sa;
      try {
        sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
      } catch {
        return respond({ error: "bad_service_account" }, 500);
      }
      const access = await accessToken(sa);
      if (!access)
        return respond({ error: "fcm_auth_failed" }, 502);
      const results = await Promise.all(
        tokens.map(async (token) => {
          const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
            method: "POST",
            headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
            body: JSON.stringify({
              message: {
                token,
                notification: { title: "ALIX test", body: "Push is working \u2705" },
                data: { type: "test" },
                android: { priority: "high", notification: { channel_id: "alix_messages" } }
              }
            })
          });
          const text = res.ok ? "" : (await res.text().catch(() => "")).slice(0, 300);
          const dead = !res.ok && (res.status === 404 || text.includes("UNREGISTERED") || text.includes("INVALID_ARGUMENT") || text.includes("not a valid FCM registration token"));
          if (dead) {
            await env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(token).run().catch(() => void 0);
          }
          return { ok: res.ok, status: res.status, removed: dead, error: text || void 0, token: token.slice(0, 12) };
        })
      );
      return respond({ devices: tokens.length, project: sa.project_id, results });
    }
    if (url.pathname === "/internal/scan" && request.method === "POST") {
      const secret = request.headers.get("x-notify-secret");
      if (!env.NOTIFY_SECRET || secret !== env.NOTIFY_SECRET) {
        return respond({ error: "forbidden" }, 403);
      }
      const counts = await Promise.allSettled([pumpNotifications(env), pumpMessages(env)]);
      return respond({ ok: true, ran: counts.length });
    }
    if (url.pathname === "/internal/notify" && request.method === "POST") {
      const secret = request.headers.get("x-notify-secret");
      if (!env.NOTIFY_SECRET || secret !== env.NOTIFY_SECRET) {
        return respond({ error: "forbidden" }, 403);
      }
      if (!env.FCM_SERVICE_ACCOUNT)
        return respond({ error: "fcm_not_configured" }, 503);
      const body = await request.json().catch(() => null);
      const userIds = Array.isArray(body?.userIds) ? body.userIds.filter(Boolean) : [];
      if (!userIds.length)
        return respond({ error: "no_recipients" }, 400);
      const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
      const access = await accessToken(sa);
      if (!access)
        return respond({ error: "fcm_auth_failed" }, 502);
      const placeholders = userIds.map(() => "?").join(",");
      const rows = await env.DB.prepare(
        `SELECT token FROM push_devices WHERE user_id IN (${placeholders})`
      ).bind(...userIds).all();
      const tokens = (rows.results ?? []).map((r) => r.token);
      const msg = {
        title: String(body?.title ?? "ALIX"),
        body: String(body?.body ?? ""),
        data: body?.data ?? {},
        channel: body?.channel,
        priority: "high"
      };
      const results = await Promise.all(tokens.map((t) => sendToToken(sa, t, access, msg)));
      const dead = tokens.filter((_, i) => !results[i]);
      await Promise.all(
        dead.map((t) => env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(t).run().catch(() => void 0))
      );
      return respond({ sent: results.filter(Boolean).length, failed: dead.length, devices: tokens.length });
    }
    if (url.pathname === "/internal/send" && request.method === "POST") {
      const secret = request.headers.get("x-push-secret");
      if (!env.PUSH_INTERNAL_SECRET || secret !== env.PUSH_INTERNAL_SECRET) {
        return respond({ error: "forbidden" }, 403);
      }
      if (!env.FCM_SERVICE_ACCOUNT)
        return respond({ error: "fcm_not_configured" }, 503);
      const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
      const body = await request.json().catch(() => null);
      const userIds = Array.isArray(body?.userIds) ? body.userIds : body?.userId ? [body.userId] : [];
      if (!userIds.length)
        return respond({ error: "no_recipients" }, 400);
      const access = await accessToken(sa);
      if (!access)
        return respond({ error: "fcm_auth_failed" }, 502);
      const placeholders = userIds.map(() => "?").join(",");
      const rows = await env.DB.prepare(
        `SELECT token FROM push_devices WHERE user_id IN (${placeholders})`
      ).bind(...userIds).all();
      const tokens = (rows.results ?? []).map((r) => r.token);
      const msg = {
        title: String(body?.title ?? "ALIX"),
        body: String(body?.body ?? ""),
        data: body?.data ?? {},
        channel: body?.channel,
        priority: body?.priority
      };
      const results = await Promise.all(tokens.map((t) => sendToToken(sa, t, access, msg)));
      const dead = tokens.filter((_, i) => !results[i]);
      await Promise.all(
        dead.map((t) => env.DB.prepare("DELETE FROM push_devices WHERE token = ?").bind(t).run().catch(() => void 0))
      );
      return respond({ sent: results.filter(Boolean).length, failed: dead.length, devices: tokens.length });
    }
    return respond({ error: "not_found" }, 404);
  }
};
export {
  src_default as default
};
//# sourceMappingURL=index.js.map
