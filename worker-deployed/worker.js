// _worker.js
var API_ORIGIN = "https://alix-api.geraldmariba.workers.dev";
var EMAIL_ORIGIN = "https://alix-email.geraldmariba.workers.dev";
var EMAIL_ADMIN_KEY = "f19e668b0bf3f8890e368b051715ce89e023c028a27d2b1c";
var ADMIN_EMAILS = ["geraldmariba@gmail.com", "geniusasrtsales@gmail.com", "genius@asrtsales.work"];
async function sessionUser(request, env) {
  var cookie = request.headers.get("cookie") || "";
  var req = new Request(API_ORIGIN + "/api/auth/session", {
    headers: cookie ? { cookie: cookie } : {},
  });
  var res = env.API ? await env.API.fetch(req) : await fetch(req);
  try {
    return (await res.json()).user || null;
  } catch (e) {
    return null;
  }
}

/* ---------------------------------------------------------------- 2FA core */

function mfaJson(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" }
  });
}

function mfaB64(bytes) {
  var s = "";
  for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function mfaUnb64(text) {
  var s = atob(String(text || ""));
  var out = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function mfaSha256(text) {
  var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

function mfaEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function mfaCipherKey(env) {
  if (env.__mfaKey) return env.__mfaKey;
  var material = "alix-mfa-v1:" + (env.MFA_KEY || EMAIL_ADMIN_KEY);
  var raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(material));
  env.__mfaKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  return env.__mfaKey;
}

async function mfaSeal(env, text) {
  var key = await mfaCipherKey(env);
  var iv = crypto.getRandomValues(new Uint8Array(12));
  var ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(String(text)));
  return mfaB64(iv) + "." + mfaB64(new Uint8Array(ct));
}

async function mfaOpen(env, sealed) {
  try {
    var parts = String(sealed || "").split(".");
    if (parts.length !== 2) return null;
    var key = await mfaCipherKey(env);
    var plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: mfaUnb64(parts[0]) }, key, mfaUnb64(parts[1]));
    return new TextDecoder().decode(plain);
  } catch (e) {
    return null;
  }
}

function mfaRandomHex(bytes) {
  var arr = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(arr).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

var MFA_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function mfaBase32Encode(bytes) {
  var bits = 0, value = 0, out = "";
  for (var i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += MFA_BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += MFA_BASE32[(value << (5 - bits)) & 31];
  return out;
}

function mfaBase32Decode(text) {
  var clean = String(text || "").toUpperCase().replace(/[^A-Z2-7]/g, "");
  var bits = 0, value = 0, out = [];
  for (var i = 0; i < clean.length; i++) {
    value = (value << 5) | MFA_BASE32.indexOf(clean[i]);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function mfaTotpAt(secret, counter) {
  var key = await crypto.subtle.importKey(
    "raw", mfaBase32Decode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]
  );
  var buf = new ArrayBuffer(8);
  var view = new DataView(buf);
  view.setUint32(0, Math.floor(counter / 4294967296));
  view.setUint32(4, counter % 4294967296);
  var sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
  var offset = sig[sig.length - 1] & 15;
  var bin = ((sig[offset] & 127) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
  return String(bin % 1000000).padStart(6, "0");
}

async function mfaVerifyTotp(secret, code) {
  var clean = String(code || "").replace(/\D/g, "");
  if (clean.length !== 6) return false;
  var step = Math.floor(Date.now() / 30000);
  for (var offset = -1; offset <= 1; offset++) {
    if (mfaEqual(await mfaTotpAt(secret, step + offset), clean)) return true;
  }
  return false;
}

function mfaCodeHash(challengeId, code) {
  return mfaSha256("mfa:" + challengeId + ":" + String(code).replace(/\s+/g, ""));
}

async function mfaSettings(env, userId) {
  if (!env.DB) return null;
  return env.DB.prepare("SELECT * FROM mfa_settings WHERE user_id = ?1").bind(userId).first();
}

async function mfaSendEmail(env, user, code) {
  try {
    var res = await fetch(EMAIL_ORIGIN + "/admin/send", {
      method: "POST",
      headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
      body: JSON.stringify({
        userIds: [user.id],
        subject: "Your ALIX verification code",
        message: "Your ALIX verification code is " + code + ". It expires in 10 minutes.\n\nIf you did not try to sign in, change your password immediately."
      })
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function mfaConsumeRecovery(env, userId, code) {
  var clean = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== 10) return false;
  var hash = await mfaSha256("recovery:" + clean);
  var row = await env.DB.prepare(
    "SELECT rowid FROM mfa_recovery_codes WHERE user_id = ?1 AND code_hash = ?2 AND used_at IS NULL LIMIT 1"
  ).bind(userId, hash).first();
  if (!row) return false;
  await env.DB.prepare("UPDATE mfa_recovery_codes SET used_at = ?1 WHERE rowid = ?2").bind(Date.now(), row.rowid).run();
  await env.DB.prepare("UPDATE mfa_settings SET recovery_count = MAX(recovery_count - 1, 0) WHERE user_id = ?1").bind(userId).run();
  return true;
}


function mediaNotFound() {
  return new Response(
    JSON.stringify({ error: { code: "not_found", message: "Media not found" } }),
    { status: 404, headers: { "content-type": "application/json" } },
  );
}

async function canViewOwner(env, viewerId, ownerId, ownerExists, ownerPrivate) {
  if (viewerId === ownerId) return true;
  if (ownerExists !== undefined && !ownerExists) return false;
  var relation = null;
  if (viewerId) {
    // Block and follow in one round trip instead of two.
    relation = await env.DB.prepare(
      "select (exists(select 1 from blocks where (blocker_id = ?1 and blocked_id = ?2) or (blocker_id = ?2 and blocked_id = ?1))) as blocked, (exists(select 1 from follows where follower_id = ?1 and following_id = ?2)) as following",
    ).bind(viewerId, ownerId).first();
    if (relation && relation.blocked) return false;
  }
  if (ownerPrivate === undefined) {
    var owner = await env.DB.prepare("select is_private from users where id = ?1").bind(ownerId).first();
    if (!owner) return false;
    ownerPrivate = owner.is_private;
  }
  if (!ownerPrivate) return true;
  if (!viewerId) return false;
  return !!(relation && relation.following);
}

/**
 * Media gateway with HTTP range support.
 *
 * alix-api's own media route treats every upload as post media, so reels (whose
 * uploads are tagged `post` by the client) 404 for anyone but the owner. Reels
 * are public content, so we authorise against the content the media is attached
 * to — a live post, reel or story — and then stream straight from R2.
 * Range requests matter: iOS/Safari refuses to play or seek a video that is
 * served as a single 200 response.
 */
async function serveMedia(request, env, url, ctx) {
  var id = url.pathname.slice("/media/".length);
  // Media row and owner privacy in one query.
  var row = await env.DB.prepare(
    "select m.id, m.owner_id, m.purpose, m.r2_key, m.thumb_key, m.mime_type, m.status, u.id as owner_exists, u.is_private as owner_private from media m left join users u on u.id = m.owner_id where m.id = ?1",
  ).bind(id).first();
  if (!row || row.status !== "ready") return mediaNotFound();

  if (row.purpose !== "avatar") {
    var cookie = request.headers.get("cookie") || "";
    // One query checks post, reel and story attachment together, and the
    // session lookup runs at the same time instead of before it.
    var checks = await Promise.all([
      env.DB.prepare(
        "select (exists(select 1 from post_media pm join posts p on p.id = pm.post_id where pm.media_id = ?1 and p.deleted_at is null and p.is_archived = 0) or exists(select 1 from reels where media_id = ?1 and deleted_at is null) or exists(select 1 from stories where media_id = ?1 and deleted_at is null and expires_at > ?2)) as live",
      ).bind(id, Date.now()).first(),
      cookie ? sessionUser(request, env) : Promise.resolve(null),
    ]);
    if (!checks[0] || !checks[0].live) return mediaNotFound();

    var viewer = checks[1];
    var allowed = await canViewOwner(env, viewer ? viewer.id : null, row.owner_id, row.owner_exists !== null && row.owner_exists !== undefined, row.owner_private);
    if (!allowed) return mediaNotFound();
  }

  var variant = url.searchParams.get("variant");
  var key = variant === "thumb" && row.thumb_key ? row.thumb_key : row.r2_key;
  var isPublic = row.purpose === "avatar" || (row.owner_exists !== null && row.owner_exists !== undefined && row.owner_private === 0);

  // Public media is cached at the edge: each video/photo is downloaded from R2
  // once per colo instead of once per viewer.
  var useCache = isPublic && request.method === "GET" && !request.headers.get("range");
  var cacheKey = new Request(url.origin + url.pathname + (variant ? "?variant=" + variant : ""), { method: "GET" });
  if (useCache) {
    var cached = await caches.default.match(cacheKey);
    if (cached) return cached;
  }
  var rangeHeader = request.headers.get("range");
  var obj = rangeHeader
    ? await env.MEDIA.get(key, { range: request.headers })
    : await env.MEDIA.get(key);
  if (!obj) return mediaNotFound();

  var headers = new Headers();
  headers.set("content-type", row.mime_type || obj.httpMetadata?.contentType || "application/octet-stream");
  headers.set("accept-ranges", "bytes");
  headers.set("etag", obj.httpEtag);
  headers.set("x-content-type-options", "nosniff");
  headers.set("content-security-policy", "default-src 'none'; sandbox");

  headers.set(
    "cache-control",
    row.purpose === "avatar"
      ? "public, max-age=604800"
      : isPublic
        ? "public, max-age=86400"
        : "private, max-age=600",
  );

  if (rangeHeader && obj.range && typeof obj.range.offset === "number") {
    var offset = obj.range.offset;
    var length = typeof obj.range.length === "number" ? obj.range.length : obj.size - offset;
    var end = offset + length - 1;
    headers.set("content-range", "bytes " + offset + "-" + end + "/" + obj.size);
    headers.set("content-length", String(length));
    return new Response(request.method === "HEAD" ? null : obj.body, { status: 206, headers: headers });
  }

  headers.set("content-length", String(obj.size));
  var response = new Response(request.method === "HEAD" ? null : obj.body, { status: 200, headers: headers });
  if (useCache && ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(caches.default.put(cacheKey, response.clone()));
  }
  return response;
}

async function adminUser(request, env) {
  var who = await sessionUser(request, env);
  if (!who) return null;
  if (ADMIN_EMAILS.indexOf(String(who.email || "").toLowerCase()) === -1) return null;
  return who;
}
async function legacyAdminUser(request, env) {
  var cookie = request.headers.get("cookie") || "";
  var sessionReq = new Request(API_ORIGIN + "/api/auth/session", {
    headers: cookie ? { cookie: cookie } : {},
  });
  var session = env.API ? await env.API.fetch(sessionReq) : await fetch(sessionReq);
  var who = null;
  try {
    who = (await session.json()).user;
  } catch (e) {
    who = null;
  }
  if (!who) return null;
  if (ADMIN_EMAILS.indexOf(String(who.email || "").toLowerCase()) === -1) return null;
  return who;
}
var SOURCE_ARCHIVE_KEY = "source/alix-source.zip";
// Character comparison keeps the check from short-circuiting on the first mismatch.
function sourcePasswordMatches(input) {
  var expected = "GeniusA45#1";
  if (input.length !== expected.length) return false;
  var diff = 0;
  for (var i = 0; i < expected.length; i++) {
    diff |= input.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
/* ------------------------------------------------ JSON helpers (links/contacts) */
function alixJson(data, status, extraHeaders) {
  var headers = { "content-type": "application/json", "cache-control": "no-store" };
  if (extraHeaders) for (var k in extraHeaders) headers[k] = extraHeaders[k];
  return new Response(JSON.stringify(data), { status: status || 200, headers: headers });
}

/* ------------------------------------------------ tiny in-memory rate limiter */
var ALIX_RATE_BUCKETS = new Map();
function alixRateOk(bucket, key, limit, windowMs) {
  var now = Date.now();
  var arr = ALIX_RATE_BUCKETS.get(bucket) || [];
  arr = arr.filter(function (t) { return now - t < windowMs; });
  if (arr.length >= limit) { ALIX_RATE_BUCKETS.set(bucket, arr); return false; }
  arr.push(now);
  ALIX_RATE_BUCKETS.set(bucket, arr);
  if (ALIX_RATE_BUCKETS.size > 4000) ALIX_RATE_BUCKETS.clear();
  return true;
}

/* ============================================================ LINK PREVIEWS */
var LP_SCHEMA_PROMISE = null;
function ensureLinkPreviewSchema(env) {
  if (!env.DB) return Promise.resolve(false);
  if (!LP_SCHEMA_PROMISE) {
    LP_SCHEMA_PROMISE = env.DB.batch([
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS link_previews (" +
        "url TEXT PRIMARY KEY, title TEXT, description TEXT, image_url TEXT, " +
        "site_name TEXT, favicon_url TEXT, domain TEXT, status TEXT NOT NULL DEFAULT 'ok', fetched_at INTEGER NOT NULL)"
      ),
    ]).then(function () { return true; }).catch(function () { LP_SCHEMA_PROMISE = null; return false; });
  }
  return LP_SCHEMA_PROMISE;
}

var LP_MAX_URL = 2048;
var LP_MAX_BYTES = 240000;
var LP_TIMEOUT_MS = 6500;
var LP_OK_TTL = 7 * 24 * 60 * 60 * 1000;
var LP_FAIL_TTL = 60 * 60 * 1000;

function lpHostIsPrivate(host) {
  host = String(host || "").toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (host.charAt(0) === "[") host = host.slice(1, -1);
  if (host === "localhost" || host === "::1" || host === "::") return true;
  if (/\.(localhost|local|internal|home|lan|test|example|invalid|arpa)$/.test(host)) return true;
  if (host === "metadata.google.internal" || host === "metadata" || host === "instance-data" || host === "kubernetes.default") return true;
  var ip = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ip) {
    var a = Number(ip[1]), b = Number(ip[2]), c = Number(ip[3]), d = Number(ip[4]);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a === 198 && b === 51 && c === 100) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true;
    return false;
  }
  if (host.indexOf(":") !== -1) {
    if (host.indexOf("::ffff:") === 0) return true;
    if (/^f[cd]/.test(host) || /^fe[89ab]/.test(host) || /^ff/.test(host)) return true;
    return false;
  }
  // Single-label hostnames (intranet) and numeric-only hosts are not public.
  if (host.indexOf(".") === -1) return true;
  return false;
}

function lpValidateUrl(raw) {
  var input = String(raw == null ? "" : raw).trim();
  if (!input || input.length > LP_MAX_URL) return null;
  var u;
  try { u = new URL(input); } catch (e) { return null; }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (u.username || u.password) return null;
  var port = u.port || "";
  if (port && !((u.protocol === "http:" && port === "80") || (u.protocol === "https:" && port === "443"))) return null;
  if (lpHostIsPrivate(u.hostname)) return null;
  return u;
}

function lpDecodeEntities(text) {
  return String(text == null ? "" : text)
    .replace(/&#x([0-9a-fA-F]+);/g, function (m, h) { try { return String.fromCodePoint(parseInt(h, 16)); } catch (e) { return m; } })
    .replace(/&#(\d+);/g, function (m, d) { try { return String.fromCodePoint(parseInt(d, 10)); } catch (e) { return m; } })
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&");
}

function lpCleanText(text, max) {
  var out = lpDecodeEntities(text).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (max && out.length > max) out = out.slice(0, max - 1).trim() + "…";
  return out;
}

function lpParseAttrs(tag) {
  var attrs = {};
  var re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  var m;
  while ((m = re.exec(tag))) {
    var val = m[2] != null ? m[2] : (m[3] != null ? m[3] : m[4]);
    attrs[m[1].toLowerCase()] = lpDecodeEntities(val || "");
  }
  return attrs;
}

function lpResolveUrl(base, value) {
  if (!value) return null;
  try {
    var out = new URL(String(value).trim(), base);
    if (out.protocol !== "http:" && out.protocol !== "https:") return null;
    if (lpHostIsPrivate(out.hostname)) return null;
    return out.toString().slice(0, 1000);
  } catch (e) { return null; }
}

function lpExtract(html, pageUrl) {
  var result = { title: "", description: "", imageUrl: null, siteName: "", faviconUrl: null };
  var base = pageUrl;
  var baseTag = /<base\b[^>]*>/i.exec(html);
  if (baseTag) {
    var ba = lpParseAttrs(baseTag[0]);
    if (ba.href) { try { base = new URL(ba.href, pageUrl).toString(); } catch (e) {} }
  }
  var og = {}, tw = {}, plain = {};
  var metaRe = /<meta\b[^>]*>/gi;
  var mm;
  while ((mm = metaRe.exec(html))) {
    var a = lpParseAttrs(mm[0]);
    var key = String(a.property || a.name || "").toLowerCase();
    var content = a.content || "";
    if (!key || !content) continue;
    if (key.indexOf("og:") === 0) og[key] = content;
    else if (key.indexOf("twitter:") === 0) tw[key] = content;
    else plain[key] = content;
  }
  var titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  result.title = lpCleanText(og["og:title"] || tw["twitter:title"] || plain["title"] || (titleMatch ? titleMatch[1] : ""), 140);
  result.description = lpCleanText(og["og:description"] || tw["twitter:description"] || plain["description"] || plain["summary"] || "", 220);
  result.siteName = lpCleanText(og["og:site_name"] || tw["twitter:site"] || "", 60);
  var rawImg = og["og:image:secure_url"] || og["og:image:url"] || og["og:image"] || tw["twitter:image"] || tw["twitter:image:src"] || "";
  result.imageUrl = lpResolveUrl(base, rawImg);
  var linkRe = /<link\b[^>]*>/gi, lm, iconHref = "";
  while ((lm = linkRe.exec(html))) {
    var la = lpParseAttrs(lm[0]);
    var rel = String(la.rel || "").toLowerCase();
    if (!iconHref && la.href && /(^|\s)(icon|apple-touch-icon|shortcut icon)(\s|$)/.test(rel)) iconHref = la.href;
  }
  result.faviconUrl = lpResolveUrl(base, iconHref);
  return result;
}

async function lpFetchPage(startUrl) {
  var current = startUrl;
  var redirects = 0;
  while (redirects <= 4) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, LP_TIMEOUT_MS);
    var res;
    try {
      res = await fetch(current.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; ALIXLinkPreview/1.0; +https://alix.alphaandomegacollege.org)",
          "accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
          "accept-language": "en"
        }
      });
    } catch (e) {
      clearTimeout(timer);
      return { ok: false, status: 0, finalUrl: current.toString() };
    }
    clearTimeout(timer);
    if (res.status >= 300 && res.status < 400) {
      var loc = res.headers.get("location");
      if (!loc) return { ok: false, status: res.status, finalUrl: current.toString() };
      var next = lpValidateUrl(new URL(loc, current).toString());
      if (!next) return { ok: false, status: res.status, finalUrl: current.toString() };
      current = next;
      redirects++;
      continue;
    }
    if (!res.ok) return { ok: false, status: res.status, finalUrl: current.toString() };
    var ct = String(res.headers.get("content-type") || "").toLowerCase();
    if (ct.indexOf("text/html") === -1 && ct.indexOf("application/xhtml+xml") === -1) {
      try { if (res.body && res.body.cancel) await res.body.cancel(); } catch (e) {}
      return { ok: false, status: res.status, finalUrl: current.toString(), nonHtml: true };
    }
    var html = "";
    if (res.body && res.body.getReader) {
      var reader = res.body.getReader();
      var chunks = [];
      var total = 0;
      while (total < LP_MAX_BYTES) {
        var step = await reader.read();
        if (step.done) break;
        var chunk = step.value;
        var take = Math.min(chunk.length, LP_MAX_BYTES - total);
        chunks.push(chunk.subarray(0, take));
        total += take;
        if (take < chunk.length) { try { await reader.cancel(); } catch (e) {} break; }
      }
      var merged = new Uint8Array(total);
      var off = 0;
      for (var i = 0; i < chunks.length; i++) { merged.set(chunks[i], off); off += chunks[i].length; }
      html = new TextDecoder("utf-8").decode(merged);
    } else {
      html = (await res.text()).slice(0, LP_MAX_BYTES);
    }
    return { ok: true, status: res.status, finalUrl: current.toString(), html: html };
  }
  return { ok: false, status: 0, finalUrl: current.toString() };
}

async function handleLinkPreview(request, env, url) {
  var viewer = await sessionUser(request, env);
  if (!viewer) return alixJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
  if (!alixRateOk("link-preview", viewer.id, 50, 60000)) {
    return alixJson({ error: { code: "rate_limited", message: "Too many preview requests. Try again shortly." } }, 429);
  }
  var raw = String(url.searchParams.get("url") || "");
  var parsed = lpValidateUrl(raw);
  if (!parsed) return alixJson({ error: { code: "invalid_url", message: "That link cannot be previewed" } }, 400);
  parsed.hash = "";
  var canonical = parsed.toString();
  var domain = parsed.hostname.toLowerCase().replace(/^www\./, "");
  var fallback = { url: canonical, finalUrl: canonical, title: "", description: "", imageUrl: null, siteName: domain, domain: domain, faviconUrl: null, ok: false };
  var schemaOk = await ensureLinkPreviewSchema(env);
  var now = Date.now();
  if (schemaOk) {
    try {
      var cached = await env.DB.prepare("SELECT * FROM link_previews WHERE url = ?1").bind(canonical).first();
      if (cached) {
        var age = now - Number(cached.fetched_at || 0);
        var ttl = cached.status === "ok" ? LP_OK_TTL : LP_FAIL_TTL;
        if (age >= 0 && age < ttl) {
          return alixJson({
            preview: {
              url: cached.url || canonical,
              finalUrl: cached.url || canonical,
              title: cached.title || "", description: cached.description || "", imageUrl: cached.image_url || null,
              siteName: cached.site_name || domain, domain: cached.domain || domain, faviconUrl: cached.favicon_url || null,
              ok: cached.status === "ok" && !!(cached.title || cached.description || cached.image_url)
            }
          }, 200, { "cache-control": "private, max-age=300" });
        }
      }
    } catch (e) {}
  }
  var page = await lpFetchPage(parsed);
  var preview = fallback;
  if (page.ok && page.html) {
    var meta = lpExtract(page.html, page.finalUrl);
    preview = {
      url: canonical,
      finalUrl: page.finalUrl,
      title: meta.title,
      description: meta.description,
      imageUrl: meta.imageUrl,
      siteName: meta.siteName || domain,
      domain: domain,
      faviconUrl: meta.faviconUrl || (parsed.origin + "/favicon.ico"),
      ok: !!(meta.title || meta.description || meta.imageUrl)
    };
  } else {
    preview.faviconUrl = parsed.origin + "/favicon.ico";
  }
  if (schemaOk) {
    try {
      await env.DB.prepare(
        "INSERT INTO link_previews (url, title, description, image_url, site_name, favicon_url, domain, status, fetched_at) " +
        "VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(url) DO UPDATE SET title=excluded.title, description=excluded.description, " +
        "image_url=excluded.image_url, site_name=excluded.site_name, favicon_url=excluded.favicon_url, domain=excluded.domain, status=excluded.status, fetched_at=excluded.fetched_at"
      ).bind(canonical, preview.title || "", preview.description || "", preview.imageUrl || null, preview.siteName || domain, preview.faviconUrl || null, domain, preview.ok ? "ok" : "failed", now).run();
    } catch (e) {}
  }
  return alixJson({ preview: preview }, 200, { "cache-control": "private, max-age=120" });
}

/* ============================================================ CONTACTS */
var CONTACTS_SCHEMA_PROMISE = null;
function ensureContactsSchema(env) {
  if (!env.DB) return Promise.resolve(false);
  if (!CONTACTS_SCHEMA_PROMISE) {
    CONTACTS_SCHEMA_PROMISE = env.DB.batch([
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS user_contact_settings (" +
        "user_id TEXT PRIMARY KEY, discover_by_phone TEXT NOT NULL DEFAULT 'everyone', " +
        "contact_discovery_enabled INTEGER NOT NULL DEFAULT 1, phone_last4 TEXT, updated_at INTEGER NOT NULL)"
      ),
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS user_phone_hashes (" +
        "user_id TEXT NOT NULL, phone_hash TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (user_id, phone_hash))"
      ),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS user_phone_hashes_hash_idx ON user_phone_hashes(phone_hash)"),
    ]).then(function () { return true; }).catch(function () { CONTACTS_SCHEMA_PROMISE = null; return false; });
  }
  return CONTACTS_SCHEMA_PROMISE;
}

function alixNormalizePhone(raw) {
  var s = String(raw || "").trim();
  if (!s) return null;
  s = s.replace(/[\s\-\(\)\.]/g, "");
  if (s.indexOf("00") === 0) s = "+" + s.slice(2);
  if (s.charAt(0) !== "+") return null;
  if (!/^\+[1-9]\d{7,14}$/.test(s)) return null;
  return s;
}

async function alixPhoneHash(e164) {
  return mfaSha256("alix-phone-v1:" + e164);
}

async function contactSettingsPayload(env, userId) {
  var row = null, hasPhone = false;
  try {
    row = await env.DB.prepare("SELECT * FROM user_contact_settings WHERE user_id = ?1").bind(userId).first();
    var h = await env.DB.prepare("SELECT 1 AS ok FROM user_phone_hashes WHERE user_id = ?1 LIMIT 1").bind(userId).first();
    hasPhone = Boolean(h);
  } catch (e) {}
  return {
    discoverByPhone: row && row.discover_by_phone === "nobody" ? "nobody" : "everyone",
    contactDiscoveryEnabled: row ? Boolean(row.contact_discovery_enabled) : true,
    hasPhone: hasPhone,
    phoneLast4: (row && row.phone_last4) || null
  };
}

async function handleContacts(request, env, url) {
  var viewer = await sessionUser(request, env);
  if (!viewer) return alixJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
  var schemaOk = await ensureContactsSchema(env);
  if (!schemaOk) return alixJson({ error: { code: "unavailable", message: "Contacts are unavailable right now" } }, 503);
  var path = url.pathname;
  if (path === "/api/contacts/settings" && request.method === "GET") {
    return alixJson(await contactSettingsPayload(env, viewer.id));
  }
  if (path === "/api/contacts/settings" && (request.method === "PATCH" || request.method === "POST")) {
    var body = {};
    try { body = await request.json(); } catch (e) { return alixJson({ error: { code: "bad_request", message: "Invalid request" } }, 400); }
    var now = Date.now();
    var current = await env.DB.prepare("SELECT * FROM user_contact_settings WHERE user_id = ?1").bind(viewer.id).first();
    var discover = current && current.discover_by_phone === "nobody" ? "nobody" : "everyone";
    var enabled = current ? (current.contact_discovery_enabled ? 1 : 0) : 1;
    var last4 = current && current.phone_last4 ? current.phone_last4 : null;
    if (Object.prototype.hasOwnProperty.call(body, "discoverByPhone")) {
      if (body.discoverByPhone !== "everyone" && body.discoverByPhone !== "nobody") {
        return alixJson({ error: { code: "bad_request", message: "Choose who can find you by phone" } }, 400);
      }
      discover = body.discoverByPhone;
    }
    if (Object.prototype.hasOwnProperty.call(body, "contactDiscoveryEnabled")) {
      enabled = body.contactDiscoveryEnabled ? 1 : 0;
    }
    if (Object.prototype.hasOwnProperty.call(body, "phone")) {
      var rawPhone = String(body.phone == null ? "" : body.phone).trim();
      if (!rawPhone) {
        await env.DB.prepare("DELETE FROM user_phone_hashes WHERE user_id = ?1").bind(viewer.id).run();
        last4 = null;
      } else {
        var e164 = alixNormalizePhone(rawPhone);
        if (!e164) return alixJson({ error: { code: "invalid_phone", message: "Enter a phone number with country code, for example +254712345678" } }, 400);
        var hash = await alixPhoneHash(e164);
        await env.DB.prepare("DELETE FROM user_phone_hashes WHERE user_id = ?1").bind(viewer.id).run();
        await env.DB.prepare("INSERT OR REPLACE INTO user_phone_hashes (user_id, phone_hash, created_at) VALUES (?1, ?2, ?3)").bind(viewer.id, hash, now).run();
        last4 = e164.slice(-4);
      }
    }
    await env.DB.prepare(
      "INSERT INTO user_contact_settings (user_id, discover_by_phone, contact_discovery_enabled, phone_last4, updated_at) VALUES (?1,?2,?3,?4,?5) " +
      "ON CONFLICT(user_id) DO UPDATE SET discover_by_phone=excluded.discover_by_phone, contact_discovery_enabled=excluded.contact_discovery_enabled, phone_last4=excluded.phone_last4, updated_at=excluded.updated_at"
    ).bind(viewer.id, discover, enabled, last4, now).run();
    return alixJson(await contactSettingsPayload(env, viewer.id));
  }
  if (path === "/api/contacts/match" && request.method === "POST") {
    if (!alixRateOk("contacts-match", viewer.id, 30, 60000)) {
      return alixJson({ error: { code: "rate_limited", message: "Too many requests. Try again shortly." } }, 429);
    }
    var settings = await contactSettingsPayload(env, viewer.id);
    if (!settings.contactDiscoveryEnabled) {
      return alixJson({ error: { code: "discovery_disabled", message: "Contact discovery is turned off" } }, 403);
    }
    var payload = {};
    try { payload = await request.json(); } catch (e) { return alixJson({ error: { code: "bad_request", message: "Invalid request" } }, 400); }
    var rawHashes = Array.isArray(payload.hashes) ? payload.hashes : [];
    if (rawHashes.length > 2000) return alixJson({ error: { code: "too_many", message: "Too many contacts in one request" } }, 413);
    var seen = {};
    var hashes = [];
    for (var i = 0; i < rawHashes.length; i++) {
      var h = String(rawHashes[i] || "").toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(h)) continue;
      if (seen[h]) continue;
      seen[h] = 1;
      hashes.push(h);
    }
    var matches = [];
    var chunkSize = 60;
    for (var start = 0; start < hashes.length; start += chunkSize) {
      var part = hashes.slice(start, start + chunkSize);
      var marks = part.map(function () { return "?"; }).join(",");
      var sql =
        "SELECT h.phone_hash AS phone_hash, u.id, u.username, u.full_name, u.is_verified, u.verification_color, up.avatar_media_id " +
        "FROM user_phone_hashes h JOIN users u ON u.id = h.user_id " +
        "LEFT JOIN user_profiles up ON up.user_id = u.id " +
        "LEFT JOIN user_contact_settings cs ON cs.user_id = u.id " +
        "WHERE h.phone_hash IN (" + marks + ") AND u.status = 'active' AND u.id != ? " +
        "AND COALESCE(cs.discover_by_phone, 'everyone') = 'everyone' " +
        "AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ? AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?)) ";
      try {
        var stmt = env.DB.prepare(sql);
        var rows = await stmt.bind.apply(stmt, part.concat([viewer.id, viewer.id, viewer.id])).all();
        var list = rows.results || [];
        for (var j = 0; j < list.length; j++) {
          var r = list[j];
          matches.push({
            hash: r.phone_hash,
            user: {
              id: r.id,
              username: r.username,
              fullName: r.full_name,
              isVerified: Boolean(r.is_verified),
              badgeColor: r.verification_color || "blue",
              avatarUrl: r.avatar_media_id ? "/media/" + r.avatar_media_id + "?variant=avatar" : null
            }
          });
        }
      } catch (e) {
        return alixJson({ error: { code: "unavailable", message: "Contact matching failed" } }, 503);
      }
    }
    return alixJson({ matches: matches }, 200, { "cache-control": "no-store" });
  }
  return alixJson({ error: { code: "not_found", message: "Not found" } }, 404);
}

var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "GET" && (url.pathname === "/create" || url.pathname === "/create/")) {
      var createRes = await env.ASSETS.fetch(
        new Request(new URL("/create-studio", url).toString(), request)
      );
      var createHeaders = new Headers(createRes.headers);
      createHeaders.set("cache-control", "no-store");
      return new Response(createRes.body, { status: createRes.status, headers: createHeaders });
    }
    if (request.method === "GET" && url.pathname === "/download") {
      url.pathname = "/download/";
      return Response.redirect(url.toString(), 301);
    }
    // Source download: the archive lives in R2 and is only streamed after the
    // password below is verified server-side, so the file is never a public
    // static asset.
    if (url.pathname === "/source" || url.pathname === "/source/") {
      const page = await env.ASSETS.fetch(
        new Request(new URL("/source.html", url).toString(), { method: "GET" })
      );
      const pageHeaders = new Headers(page.headers);
      pageHeaders.set("cache-control", "no-store, must-revalidate");
      pageHeaders.set("content-type", "text/html; charset=utf-8");
      return new Response(page.body, { status: page.status, headers: pageHeaders });
    }
    if (url.pathname === "/source/download" || url.pathname === "/source/download/") {
      if (request.method !== "POST") {
        return new Response(JSON.stringify({ error: "method_not_allowed" }), {
          status: 405,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      }
      let supplied = "";
      try {
        const body = await request.json();
        supplied = String((body && body.password) || "");
      } catch (e) {
        supplied = "";
      }
      if (!sourcePasswordMatches(supplied)) {
        return new Response(JSON.stringify({ error: "invalid_password" }), {
          status: 401,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      }
      if (!env.MEDIA) {
        return new Response(JSON.stringify({ error: "storage_unavailable" }), {
          status: 500,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      }
      const object = await env.MEDIA.get(SOURCE_ARCHIVE_KEY);
      if (!object) {
        return new Response(JSON.stringify({ error: "archive_missing" }), {
          status: 404,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      }
      return new Response(object.body, {
        status: 200,
        headers: {
          "content-type": "application/zip",
          "content-disposition": 'attachment; filename="alix-source.zip"',
          "content-length": String(object.size),
          "cache-control": "no-store",
        },
      });
    }
    // Standalone destination pages and email-link aliases.
    if (request.method === "GET" && (url.pathname === "/calls" || url.pathname === "/calls/")) {
      return env.ASSETS.fetch(new Request(new URL("/calls/index.html", url).toString(), request));
    }
    if (request.method === "GET" && (url.pathname === "/support" || url.pathname === "/support/")) {
      return env.ASSETS.fetch(new Request(new URL("/support/index.html", url).toString(), request));
    }
    if (request.method === "GET" && (url.pathname === "/explore" || url.pathname === "/explore/")) {
      var searchUrl = new URL("/search" + url.search, url);
      return Response.redirect(searchUrl.toString(), 302);
    }
    if (request.method === "GET" && (url.pathname === "/stories" || url.pathname === "/stories/")) {
      return Response.redirect(new URL("/", url).toString(), 302);
    }
    if (request.method === "GET" && (url.pathname === "/events" || url.pathname === "/events/")) {
      return Response.redirect(new URL("/notifications", url).toString(), 302);
    }
    // Standalone new-message page. Cloudflare assets do not serve directory
    // indexes for this path, so route it explicitly before the SPA fallback.
    if (request.method === "GET" && (url.pathname === "/messages/new" || url.pathname === "/messages/new/")) {
      var newChatUrl = new URL("/messages/new/index.html", url);
      return env.ASSETS.fetch(new Request(newChatUrl.toString(), request));
    }
    // People directory for the new-message page. Read-only, authenticated,
    // and deliberately limited to public profile fields.
    if (request.method === "GET" && url.pathname === "/api/people") {
      var peopleViewer = await sessionUser(request, env);
      if (!peopleViewer)
        return new Response(JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }), { status: 401, headers: { "content-type": "application/json" } });
      if (!env.DB)
        return new Response(JSON.stringify({ error: { code: "unavailable", message: "Directory unavailable" } }), { status: 503, headers: { "content-type": "application/json" } });
      var peopleQuery = String(url.searchParams.get("query") || "").trim().slice(0, 60);
      var peopleLimit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), 100);
      var like = "%" + peopleQuery.replace(/[%_]/g, "") + "%";
      var peopleRows = await env.DB.prepare(
        "SELECT u.id, u.username, u.full_name, u.is_verified, u.verification_color, u.is_private, " +
        "up.avatar_media_id, COALESCE(u.followers_count, 0) AS followers_count " +
        "FROM users u LEFT JOIN user_profiles up ON up.user_id = u.id " +
        "WHERE u.status = 'active' AND u.id != ?1 " +
        "AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ?1 AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = ?1)) " +
        "AND (?2 = '' OR u.username LIKE ?3 OR u.full_name LIKE ?3) " +
        "ORDER BY followers_count DESC, u.created_at DESC LIMIT ?4"
      ).bind(peopleViewer.id, peopleQuery, like, peopleLimit).all();
      var people = (peopleRows.results || []).map(function (row) {
        return {
          id: row.id,
          username: row.username,
          fullName: row.full_name,
          isVerified: Boolean(row.is_verified),
          badgeColor: row.verification_color || "blue",
          avatarUrl: row.avatar_media_id ? "/media/" + row.avatar_media_id + "?variant=avatar" : null
        };
      });
      return new Response(JSON.stringify({ items: people }), {
        headers: { "content-type": "application/json", "cache-control": "private, max-age=30" }
      });
    }

    // Account recovery pages are static assets served from their own folder.
    if (
      request.method === "GET" &&
      (url.pathname === "/forgot-password" || url.pathname === "/reset-password" || url.pathname === "/verify-email")
    ) {
      url.pathname = url.pathname + "/";
      return Response.redirect(url.toString(), 308);
    }
    // Admin email tools: validate the session here so the key never reaches the browser.
    if (url.pathname === "/email" || url.pathname.startsWith("/email/")) {
      var who = await adminUser(request, env);
      if (!who) return new Response("Admins only", { status: 403 });
      var emailPath = url.pathname.slice("/email".length) || "/";
      var emailRes = await fetch(EMAIL_ORIGIN + emailPath + url.search, {
        method: request.method,
        headers: {
          "x-alix-key": EMAIL_ADMIN_KEY,
          "content-type": request.headers.get("content-type") || "application/json",
        },
        body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.text(),
      });
      return new Response(emailRes.body, {
        status: emailRes.status,
        headers: { "content-type": "application/json" },
      });
    }
    if (request.method === "GET" && (url.pathname === "/admin/email" || url.pathname === "/admin/email/")) {
      url.pathname = "/admin/email/";
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }
    // WebSocket signalling (calls, typing, presence) must go through the API
    // service binding. A plain fetch() back to this same zone is answered with
    // a 1042 error, which used to drop every realtime event and left calls
    // relying on slow polling (one side joined long after the other).
    if (String(request.headers.get("upgrade") || "").toLowerCase() === "websocket") {
      if (env.API) return env.API.fetch(request);
      return new Response(JSON.stringify({ error: { code: "realtime_unavailable", message: "Realtime is not configured" } }), {
        status: 503,
        headers: { "content-type": "application/json" },
      });
    }
    // Live typing state: stored in D1 and read by both chat participants.
    var typingMatch = /^\/api\/conversations\/([^/]+)\/typing$/.exec(url.pathname);
    if (typingMatch && request.method === "POST") {
      var typer = await sessionUser(request, env);
      var typingRaw = await request.text();
      var typingBody = {};
      try { typingBody = JSON.parse(typingRaw || "{}"); } catch (e) { typingBody = {}; }
      if (typer) {
        await fetch(EMAIL_ORIGIN + "/admin/typing", {
          method: "POST",
          headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
          body: JSON.stringify({
            conversationId: typingMatch[1],
            userId: typer.id,
            typing: Boolean(typingBody.typing),
          }),
        }).catch(function () {});
      }
      var typingUpstream = new Request(API_ORIGIN + url.pathname + url.search, {
        method: "POST",
        headers: request.headers,
        body: typingRaw,
      });
      if (env.API) env.API.fetch(typingUpstream).catch(function () {});
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    if (url.pathname === "/api/typing" && request.method === "GET") {
      var watcher = await sessionUser(request, env);
      if (!watcher) {
        return new Response(JSON.stringify({ userIds: [] }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      var conversation = url.searchParams.get("conversation") || "";
      var stateRes = await fetch(
        EMAIL_ORIGIN + "/admin/typing?conversationId=" + encodeURIComponent(conversation),
        { headers: { "x-alix-key": EMAIL_ADMIN_KEY } },
      );
      return new Response(stateRes.body, {
        status: stateRes.status,
        headers: { "content-type": "application/json" },
      });
    }
    // Create studio drafts: private to the signed-in user, stored in D1.
    if (url.pathname === "/api/studio/drafts" || url.pathname.startsWith("/api/studio/drafts/")) {
      var draftUser = await sessionUser(request, env);
      var draftJson = function (data, status) {
        return new Response(JSON.stringify(data), {
          status: status || 200,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      };
      if (!draftUser) return draftJson({ error: { code: "unauthorized", message: "Sign in to save drafts" } }, 401);
      var draftTypes = ["post", "carousel", "story", "reel", "text"];
      try {
        if (url.pathname === "/api/studio/drafts" && request.method === "GET") {
          var listed = await env.DB.prepare(
            "SELECT id, type, title, payload, thumb_url, created_at, updated_at FROM creation_drafts WHERE user_id = ?1 ORDER BY updated_at DESC LIMIT 100"
          ).bind(draftUser.id).all();
          var items = (listed.results || []).map(function (row) {
            var payload = null;
            try { payload = JSON.parse(row.payload); } catch (e) { payload = null; }
            return { id: row.id, type: row.type, title: row.title, payload: payload, thumbUrl: row.thumb_url, createdAt: row.created_at, updatedAt: row.updated_at };
          });
          return draftJson({ items: items });
        }
        if (url.pathname === "/api/studio/drafts" && request.method === "POST") {
          var draftBody = await request.json().catch(function () { return null; });
          if (!draftBody || typeof draftBody !== "object") return draftJson({ error: { code: "bad_request", message: "Invalid draft" } }, 400);
          var draftType = String(draftBody.type || "");
          if (draftTypes.indexOf(draftType) === -1) return draftJson({ error: { code: "bad_request", message: "Unknown draft type" } }, 400);
          var draftPayload = JSON.stringify(draftBody.payload == null ? {} : draftBody.payload);
          if (draftPayload.length > 200000) return draftJson({ error: { code: "bad_request", message: "Draft is too large" } }, 413);
          var draftTitle = String(draftBody.title || "").slice(0, 140);
          var draftThumb = draftBody.thumbUrl ? String(draftBody.thumbUrl).slice(0, 500) : null;
          var now = Date.now();
          var draftId = /^[A-Za-z0-9-]{8,64}$/.test(String(draftBody.id || "")) ? String(draftBody.id) : crypto.randomUUID();
          var existingDraft = await env.DB.prepare("SELECT id FROM creation_drafts WHERE id = ?1 AND user_id = ?2").bind(draftId, draftUser.id).first();
          if (existingDraft) {
            await env.DB.prepare("UPDATE creation_drafts SET type = ?1, title = ?2, payload = ?3, thumb_url = ?4, updated_at = ?5 WHERE id = ?6 AND user_id = ?7")
              .bind(draftType, draftTitle, draftPayload, draftThumb, now, draftId, draftUser.id).run();
          } else {
            await env.DB.prepare("INSERT INTO creation_drafts (id, user_id, type, title, payload, thumb_url, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")
              .bind(draftId, draftUser.id, draftType, draftTitle, draftPayload, draftThumb, now, now).run();
          }
          return draftJson({ draft: { id: draftId, type: draftType, title: draftTitle, thumbUrl: draftThumb, updatedAt: now } });
        }
        if (url.pathname.startsWith("/api/studio/drafts/") && request.method === "DELETE") {
          var delDraftId = decodeURIComponent(url.pathname.slice("/api/studio/drafts/".length));
          await env.DB.prepare("DELETE FROM creation_drafts WHERE id = ?1 AND user_id = ?2").bind(delDraftId, draftUser.id).run();
          return draftJson({ ok: true });
        }
        return draftJson({ error: { code: "method_not_allowed", message: "Method not allowed" } }, 405);
      } catch (err) {
        return draftJson({ error: { code: "unavailable", message: "Drafts are unavailable right now" } }, 503);
      }
    }
    // Text-only posts are not supported by the live API (it requires media).
    if (url.pathname === "/api/posts" && request.method === "POST") {
      var raw = await request.text();
      var payload = null;
      try { payload = JSON.parse(raw); } catch (e) { payload = null; }
      // The create studio sends `caption: null` for photo/video-only posts and
      // the live API rejects that with a 422 validation error.
      if (payload && (payload.caption === null || payload.caption === undefined)) {
        payload.caption = "";
        raw = JSON.stringify(payload);
      }
      if (payload && !Array.isArray(payload.mediaIds)) payload.mediaIds = [];
      if (payload && (!Array.isArray(payload.mediaIds) || payload.mediaIds.length === 0)) {
        var poster = await sessionUser(request, env);
        if (!poster) {
          return new Response(
            JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }),
            { status: 401, headers: { "content-type": "application/json" } },
          );
        }
        var textRes = await fetch(EMAIL_ORIGIN + "/admin/text-post", {
          method: "POST",
          headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
          body: JSON.stringify({ userId: poster.id, caption: payload.caption }),
        });
        return new Response(textRes.body, {
          status: textRes.status,
          headers: { "content-type": "application/json" },
        });
      }
      var forward = new Request(API_ORIGIN + url.pathname + url.search, {
        method: "POST",
        headers: request.headers,
        body: raw,
      });
      return env.API ? env.API.fetch(forward) : fetch(forward);
    }
    // Push device registration and the self-service push test live in alix-push.
    if (url.pathname === "/api/push/test" && request.method === "POST") {
      var testRes = await fetch("https://alix-push.geraldmariba.workers.dev/api/push/test", {
        method: "POST",
        headers: request.headers,
      });
      return new Response(testRes.body, { status: testRes.status, headers: { "content-type": "application/json" } });
    }
    if (url.pathname === "/api/push/devices") {
      var pushRes = await fetch("https://alix-push.geraldmariba.workers.dev/api/push/devices", {
        method: request.method,
        headers: request.headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.text(),
      });
      return new Response(pushRes.body, {
        status: pushRes.status,
        headers: { "content-type": "application/json" },
      });
    }
    // Deleting an account from the admin studio. The API worker keeps the
    // admin allowlist for reads, but the edge worker owns this write so the
    // D1 row and every cascading row go in one statement.
    if (/^\/api\/admin\/users\/[^/]+$/.test(url.pathname) && request.method === "DELETE") {
      var delAdmin = await adminUser(request, env);
      if (!delAdmin) {
        return new Response(
          JSON.stringify({ error: { code: "forbidden", message: "Only admins can delete users" } }),
          { status: 403, headers: { "content-type": "application/json" } },
        );
      }
      var deleteId = url.pathname.slice("/api/admin/users/".length);
      if (deleteId === delAdmin.id) {
        return new Response(
          JSON.stringify({ error: { code: "bad_request", message: "You cannot delete your own account here" } }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      }
      var targetRow = await env.DB.prepare("SELECT id, username, email FROM users WHERE id = ?1")
        .bind(deleteId)
        .first();
      if (!targetRow) {
        return new Response(
          JSON.stringify({ error: { code: "not_found", message: "User not found" } }),
          { status: 404, headers: { "content-type": "application/json" } },
        );
      }
      if (ADMIN_EMAILS.indexOf(String(targetRow.email || "").toLowerCase()) !== -1) {
        return new Response(
          JSON.stringify({ error: { code: "bad_request", message: "Remove this account from the admin list first" } }),
          { status: 400, headers: { "content-type": "application/json" } },
        );
      }
      await env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(deleteId).run();
      return new Response(JSON.stringify({ ok: true, id: deleteId }), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      });
    }
    // "Notify All" in the admin studio is served by the email worker.
    if (url.pathname === "/api/admin/notifications" && request.method === "POST") {
      var admin = await adminUser(request, env);
      if (!admin) {
        return new Response(
          JSON.stringify({ error: { code: "forbidden", message: "Only admins can send notifications" } }),
          { status: 403, headers: { "content-type": "application/json" } },
        );
      }
      var notifyRes = await fetch(EMAIL_ORIGIN + "/admin/notify", {
        method: "POST",
        headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
        body: await request.text(),
      });
      return new Response(notifyRes.body, {
        status: notifyRes.status,
        headers: { "content-type": "application/json" },
      });
    }
    if (request.method === "GET" && url.pathname === "/notification") {
      url.pathname = "/notification/";
      return Response.redirect(url.toString(), 308);
    }
    // Reel comment likes (stored by the email worker, which owns the DB).
    if (url.pathname === "/api/reel-comments/likes" && request.method === "GET") {
      var likeViewer = await sessionUser(request, env);
      var ids = url.searchParams.get("ids") || "";
      var likeRes = await fetch(
        EMAIL_ORIGIN + "/admin/reel-comment-likes?ids=" + encodeURIComponent(ids) + "&userId=" + encodeURIComponent(likeViewer ? likeViewer.id : ""),
        { headers: { "x-alix-key": EMAIL_ADMIN_KEY } },
      );
      return new Response(likeRes.body, { status: likeRes.status, headers: { "content-type": "application/json" } });
    }
    if (url.pathname === "/api/reel-comments/like" && request.method === "POST") {
      var liker = await sessionUser(request, env);
      if (!liker) {
        return new Response(
          JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }),
          { status: 401, headers: { "content-type": "application/json" } },
        );
      }
      var likeBody = await request.text();
      var likePayload = {};
      try { likePayload = JSON.parse(likeBody); } catch (e) { likePayload = {}; }
      var postLike = await fetch(EMAIL_ORIGIN + "/admin/reel-comment-like", {
        method: "POST",
        headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
        body: JSON.stringify({ commentId: likePayload.commentId, userId: liker.id, like: likePayload.like !== false }),
      });
      return new Response(postLike.body, { status: postLike.status, headers: { "content-type": "application/json" } });
    }
    /* ---------------- chat attachments (voice notes, files, images) ---------------- */
    function chatJson(payload, status) {
      return new Response(JSON.stringify(payload), { status: status || 200, headers: { "content-type": "application/json" } });
    }
    async function chatMembership(userId, conversationId) {
      if (!userId || !conversationId || !env.DB) return false;
      var row = await env.DB.prepare(
        "SELECT 1 AS ok FROM conversation_participants WHERE conversation_id = ? AND user_id = ?",
      ).bind(conversationId, userId).first();
      return !!(row && row.ok);
    }
    /* ---------------- public reels discovery ---------------- */
    if (url.pathname === "/api/reels/public") {
      var pubUser = await sessionUser(request, env);
      var limit = Math.min(parseInt(url.searchParams.get("limit") || "24", 10) || 24, 50);
      var pubRows = await env.DB.prepare(
        "SELECT r.id, r.user_id, r.media_id, r.caption, r.audio_title, r.like_count, r.comment_count, r.created_at, " +
        "u.username, u.full_name, u.is_verified, u.verification_color, p.avatar_media_id, " +
        "m.kind, m.width, m.height, m.duration_ms, m.blurhash, m.thumb_key " +
        "FROM reels r JOIN users u ON u.id = r.user_id JOIN media m ON m.id = r.media_id " +
        "LEFT JOIN user_profiles p ON p.user_id = r.user_id " +
        "WHERE r.deleted_at IS NULL AND m.status = 'ready' AND u.is_private = 0 AND u.status = 'active' " +
        "ORDER BY r.created_at DESC LIMIT ?",
      ).bind(limit).all();
      var rows = pubRows.results || [];
      var liked = new Set();
      var saved = new Set();
      if (pubUser && rows.length) {
        var ids = rows.map(function (r) { return r.id; });
        var marks = ids.map(function () { return "?"; }).join(",");
        try {
          var lkStmt = env.DB.prepare("SELECT reel_id FROM reel_likes WHERE user_id = ? AND reel_id IN (" + marks + ")");
          var lk = await lkStmt.bind.apply(lkStmt, [pubUser.id].concat(ids)).all();
          (lk.results || []).forEach(function (r) { liked.add(r.reel_id); });
        } catch (e) {}
        try {
          var svStmt = env.DB.prepare("SELECT reel_id FROM saved_reels WHERE user_id = ? AND reel_id IN (" + marks + ")");
          var sv = await svStmt.bind.apply(svStmt, [pubUser.id].concat(ids)).all();
          (sv.results || []).forEach(function (r) { saved.add(r.reel_id); });
        } catch (e) {}
      }
      return chatJson({
        items: rows.map(function (r) {
          return {
            id: r.id,
            caption: r.caption || "",
            audioTitle: r.audio_title || null,
            likeCount: r.like_count || 0,
            commentCount: r.comment_count || 0,
            likedByMe: liked.has(r.id),
            savedByMe: saved.has(r.id),
            createdAt: r.created_at,
            author: {
              id: r.user_id,
              username: r.username,
              fullName: r.full_name,
              avatarUrl: r.avatar_media_id ? "/media/" + r.avatar_media_id + "?variant=avatar" : null,
              isVerified: !!r.is_verified,
              badgeColor: r.verification_color || "blue",
            },
            media: {
              id: r.media_id,
              kind: r.kind,
              url: "/media/" + r.media_id,
              thumbUrl: r.thumb_key ? "/media/" + r.media_id + "?variant=thumb" : null,
              width: r.width, height: r.height,
              durationMs: r.duration_ms, blurhash: r.blurhash,
            },
          };
        }),
      });
    }

    /* ---------------- group chats ---------------- */
    function groupId() {
      return crypto.randomUUID().replace(/-/g, "").toUpperCase().slice(0, 26);
    }
    if (url.pathname === "/api/chat/groups" && request.method === "POST") {
      var grpUser = await sessionUser(request, env);
      if (!grpUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var grpBody = {};
      try { grpBody = await request.json(); } catch (e) { grpBody = {}; }
      var grpTitle = String(grpBody.title || "").trim().slice(0, 80) || "New group";
      var grpMembers = Array.isArray(grpBody.userIds) ? grpBody.userIds.filter(function (v) { return typeof v === "string" && /^[0-9A-Z]{26}$/.test(v) && v !== grpUser.id; }) : [];
      grpMembers = Array.from(new Set(grpMembers)).slice(0, 49);
      if (!grpMembers.length) return chatJson({ error: "Pick at least one member" }, 400);
      var gid = groupId();
      var gat = Date.now();
      var allMembers = [grpUser.id].concat(grpMembers);
      // Commit the conversation and its initial membership together.
      await env.DB.batch([
        env.DB.prepare("INSERT INTO conversations (id, is_group, title, created_by, last_message_at, created_at) VALUES (?, 1, ?, ?, ?, ?)")
          .bind(gid, grpTitle, grpUser.id, gat, gat),
        ...allMembers.map(function (uid) {
          return env.DB.prepare("INSERT INTO conversation_participants (conversation_id, user_id, joined_at, last_read_at, unread_count) VALUES (?, ?, ?, ?, 0)")
            .bind(gid, uid, gat, uid === grpUser.id ? gat : null);
        })
      ]);
      return chatJson({ id: gid, title: grpTitle, members: allMembers.length });
    }
    var grpMatch = /^\/api\/chat\/groups\/([0-9A-Z]{26})(\/(members|leave|remove|title|photo))?$/.exec(url.pathname);
    if (grpMatch) {
      var gUser = await sessionUser(request, env);
      if (!gUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var gId = grpMatch[1];
      var convRow = await env.DB.prepare("SELECT id, is_group, title, created_by, avatar_url FROM conversations WHERE id = ?").bind(gId).first();
      if (!convRow || !convRow.is_group) return chatJson({ error: "Group not found" }, 404);
      if (!(await chatMembership(gUser.id, gId))) return chatJson({ error: "Not a member" }, 403);
      var gBody = {};
      // Photo uploads are multipart; reading them as JSON first would consume
      // the body and make the file unavailable.
      if (!(request.method === "POST" && grpMatch[3] === "photo")) {
        try { gBody = await request.json(); } catch (e) { gBody = {}; }
      }

      if (request.method === "GET" && !grpMatch[2]) {
        var gParts = await env.DB.prepare(
          "SELECT u.id, u.username, u.full_name, u.is_verified FROM conversation_participants p JOIN users u ON u.id = p.user_id WHERE p.conversation_id = ?",
        ).bind(gId).all();
        var myMembership = await env.DB.prepare("SELECT is_muted FROM conversation_participants WHERE conversation_id = ? AND user_id = ?").bind(gId, gUser.id).first();
        return chatJson({
          id: gId,
          title: convRow.title,
          avatarUrl: convRow.avatar_url || null,
          createdBy: convRow.created_by,
          isAdmin: convRow.created_by === gUser.id,
          muted: !!(myMembership && myMembership.is_muted),
          participants: (gParts.results || []).map(function (r) { return { id: r.id, username: r.username, fullName: r.full_name, isVerified: !!r.is_verified }; }),
        });
      }

      if (request.method === "POST" && grpMatch[3] === "photo") {
        // Creator-only, enforced here rather than in the client.
        if (convRow.created_by !== gUser.id) {
          return chatJson({ error: { code: "forbidden", message: "Only the group creator can change the photo" } }, 403);
        }
        var photoForm;
        try { photoForm = await request.formData(); } catch (e) { photoForm = null; }
        var photo = photoForm && photoForm.get("file");
        if (!photo || typeof photo === "string") return chatJson({ error: "Choose an image" }, 400);
        var photoType = String(photo.type || "");
        if (!/^image\/(png|jpe?g|webp)$/.test(photoType)) {
          return chatJson({ error: "Use a PNG, JPEG or WebP image" }, 400);
        }
        if (photo.size > 5 * 1024 * 1024) return chatJson({ error: "Image must be under 5 MB" }, 413);
        var photoMediaId = groupId();
        var photoKey = "groups/" + gId + "/avatar-" + Date.now() + "-" + photoMediaId;
        await env.MEDIA.put(photoKey, await photo.arrayBuffer(), {
          httpMetadata: { contentType: photoType },
        });
        await env.DB.prepare(
          "INSERT INTO media (id, owner_id, kind, purpose, r2_key, mime_type, size_bytes, status, visibility, created_at) VALUES (?, ?, 'image', 'avatar', ?, ?, ?, 'ready', 'public', ?)",
        ).bind(photoMediaId, gUser.id, photoKey, photoType, photo.size, Date.now()).run();
        var photoUrl = "/media/" + photoMediaId + "?variant=avatar";
        await env.DB.prepare("UPDATE conversations SET avatar_url = ? WHERE id = ?").bind(photoUrl, gId).run();
        return chatJson({ ok: true, avatarUrl: photoUrl });
      }

      if (request.method === "POST" && grpMatch[3] === "title") {
        var newTitle = String(gBody.title || "").trim().slice(0, 80);
        if (!newTitle) return chatJson({ error: "Title is required" }, 400);
        await env.DB.prepare("UPDATE conversations SET title = ? WHERE id = ?").bind(newTitle, gId).run();
        return chatJson({ ok: true, title: newTitle });
      }

      if (request.method === "POST" && grpMatch[3] === "members") {
        var addId = String(gBody.userId || "");
        if (!/^[0-9A-Z]{26}$/.test(addId)) return chatJson({ error: "Invalid member" }, 400);
        var exists = await env.DB.prepare("SELECT 1 AS ok FROM users WHERE id = ?").bind(addId).first();
        if (!exists) return chatJson({ error: "Account not found" }, 404);
        await env.DB.prepare("INSERT OR IGNORE INTO conversation_participants (conversation_id, user_id, joined_at, unread_count) VALUES (?, ?, ?, 0)").bind(gId, addId, Date.now()).run();
        return chatJson({ ok: true, userId: addId });
      }

      if (request.method === "POST" && grpMatch[3] === "leave") {
        await env.DB.prepare("DELETE FROM conversation_participants WHERE conversation_id = ? AND user_id = ?").bind(gId, gUser.id).run();
        return chatJson({ ok: true, left: true });
      }

      if (request.method === "POST" && grpMatch[3] === "remove") {
        if (convRow.created_by !== gUser.id) return chatJson({ error: "Only the group creator can remove members" }, 403);
        var rmId = String(gBody.userId || "");
        if (!rmId || rmId === convRow.created_by) return chatJson({ error: "Invalid member" }, 400);
        await env.DB.prepare("DELETE FROM conversation_participants WHERE conversation_id = ? AND user_id = ?").bind(gId, rmId).run();
        return chatJson({ ok: true, removed: rmId });
      }
      return chatJson({ error: "Not found" }, 404);
    }

    if (url.pathname === "/api/chat/clear" && request.method === "POST") {
      var clrUser = await sessionUser(request, env);
      if (!clrUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var clrBody = {};
      try { clrBody = await request.json(); } catch (e) { clrBody = {}; }
      var clrConv = String(clrBody.conversationId || "");
      if (!(await chatMembership(clrUser.id, clrConv))) return chatJson({ error: "Not a member" }, 403);
      var clrAtts = await env.DB.prepare("SELECT r2_key FROM chat_attachments WHERE conversation_id = ?").bind(clrConv).all();
      for (const row of (clrAtts.results || [])) {
        try { await env.MEDIA.delete(row.r2_key); } catch (e) {}
        try { await env.MEDIA.delete(row.r2_key + ".thumb"); } catch (e) {}
        try { await env.MEDIA.delete(row.r2_key + ".preview"); } catch (e) {}
      }
      await env.DB.prepare("DELETE FROM chat_attachments WHERE conversation_id = ?").bind(clrConv).run();
      await env.DB.prepare("DELETE FROM message_reactions WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)").bind(clrConv).run();
      await env.DB.prepare("DELETE FROM message_replies WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?) OR parent_id IN (SELECT id FROM messages WHERE conversation_id = ?)").bind(clrConv, clrConv).run();
      await env.DB.prepare("DELETE FROM message_edits WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)").bind(clrConv).run();
      await env.DB.prepare("DELETE FROM message_deletions WHERE message_id IN (SELECT id FROM messages WHERE conversation_id = ?)").bind(clrConv).run();
      await env.DB.prepare("DELETE FROM messages WHERE conversation_id = ?").bind(clrConv).run();
      await env.DB.prepare("UPDATE conversations SET last_message_at = NULL WHERE id = ?").bind(clrConv).run();
      return chatJson({ ok: true, cleared: true });
    }
    if (url.pathname === "/api/chat/upload" && request.method === "POST") {
      var upUser = await sessionUser(request, env);
      if (!upUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var upConv = url.searchParams.get("conversation") || "";
      if (!(await chatMembership(upUser.id, upConv))) return chatJson({ error: "Not a member" }, 403);
      var kind = url.searchParams.get("kind") || "file";
      if (["audio", "image", "video", "file"].indexOf(kind) === -1) kind = "file";
      var upName = (url.searchParams.get("name") || "attachment").slice(0, 180);
      var upMime = (url.searchParams.get("mime") || "application/octet-stream").slice(0, 120);
      var upDuration = Number(url.searchParams.get("duration") || 0) || 0;
      var upMaxBytes = (kind === "video" || kind === "file") ? 100 * 1024 * 1024 : 25 * 1024 * 1024;
      var upDeclared = Number(request.headers.get("content-length") || 0) || 0;
      if (upDeclared > upMaxBytes) return chatJson({ error: "File is larger than " + Math.round(upMaxBytes / 1048576) + "MB" }, 413);
      if (!env.MEDIA) return chatJson({ error: "Storage unavailable" }, 503);
      var upId = crypto.randomUUID().replace(/-/g, "").toUpperCase().slice(0, 26);
      var upKey = "chat/" + upConv + "/" + upId;
      var upSize = 0;
      if (upDeclared > 0 && request.body) {
        // Stream straight into R2 so large videos do not use Worker memory.
        await env.MEDIA.put(upKey, request.body, {
          httpMetadata: { contentType: upMime, cacheControl: "private, max-age=3600" },
          customMetadata: { ownerId: upUser.id, conversationId: upConv, mediaId: upId },
        });
        upSize = upDeclared;
      } else {
        var upBytes = await request.arrayBuffer();
        if (!upBytes || upBytes.byteLength === 0) return chatJson({ error: "Empty file" }, 400);
        if (upBytes.byteLength > upMaxBytes) return chatJson({ error: "File is larger than " + Math.round(upMaxBytes / 1048576) + "MB" }, 413);
        await env.MEDIA.put(upKey, upBytes, {
          httpMetadata: { contentType: upMime, cacheControl: "private, max-age=3600" },
          customMetadata: { ownerId: upUser.id, conversationId: upConv, mediaId: upId },
        });
        upSize = upBytes.byteLength;
      }
      if (!upSize) return chatJson({ error: "Empty file" }, 400);
      var upAt = Date.now();
      await env.DB.prepare(
        "INSERT INTO chat_attachments (id, conversation_id, message_id, user_id, kind, name, mime, size, duration_ms, r2_key, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).bind(upId, upConv, upUser.id, kind, upName, upMime, upSize, upDuration, upKey, upAt).run();
      return chatJson({ id: upId, kind: kind, name: upName, mime: upMime, size: upSize, durationMs: upDuration, createdAt: upAt });
    }
    var variantMatch = /^\/api\/chat\/attachment\/([0-9A-Z]{26})\/variant$/.exec(url.pathname);
    if (variantMatch && request.method === "POST") {
      var vUser = await sessionUser(request, env);
      if (!vUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var vVariant = url.searchParams.get("variant") || "";
      if (vVariant !== "thumb" && vVariant !== "preview") return chatJson({ error: "Unknown variant" }, 400);
      var vRow = await env.DB.prepare(
        "SELECT conversation_id, user_id, r2_key FROM chat_attachments WHERE id = ?",
      ).bind(variantMatch[1]).first();
      if (!vRow) return chatJson({ error: "Not found" }, 404);
      if (!(await chatMembership(vUser.id, vRow.conversation_id))) return chatJson({ error: "Not found" }, 404);
      // Any member of the conversation may cache a preview thumbnail for an
      // attachment shared in it, so older photos without variants are fast too.
      if (!env.MEDIA) return chatJson({ error: "Storage unavailable" }, 503);
      var vDeclared = Number(request.headers.get("content-length") || 0) || 0;
      if (vDeclared > 3 * 1024 * 1024) return chatJson({ error: "Preview is too large" }, 413);
      var vBytes = await request.arrayBuffer();
      if (!vBytes || vBytes.byteLength === 0) return chatJson({ error: "Empty file" }, 400);
      if (vBytes.byteLength > 3 * 1024 * 1024) return chatJson({ error: "Preview is too large" }, 413);
      var vType = String(request.headers.get("content-type") || "image/jpeg").split(";")[0].trim().toLowerCase();
      if (vType.indexOf("image/") !== 0) return chatJson({ error: "Variants must be images" }, 400);
      await env.MEDIA.put(vRow.r2_key + "." + vVariant, vBytes, {
        httpMetadata: { contentType: vType, cacheControl: "private, max-age=3600" },
        customMetadata: { ownerId: vUser.id, mediaId: variantMatch[1], variant: vVariant },
      });
      return chatJson({ ok: true, id: variantMatch[1], variant: vVariant, size: vBytes.byteLength });
    }
    if (url.pathname === "/api/chat/attachments" && request.method === "GET") {
      var attUser = await sessionUser(request, env);
      if (!attUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var attConv = url.searchParams.get("conversation") || "";
      if (!(await chatMembership(attUser.id, attConv))) return chatJson({ error: "Not a member" }, 403);
      var attRows = await env.DB.prepare(
        "SELECT id, message_id, kind, name, mime, size, duration_ms, created_at FROM chat_attachments WHERE conversation_id = ? AND message_id IS NOT NULL ORDER BY created_at ASC",
      ).bind(attConv).all();
      return chatJson({ items: (attRows.results || []).map(function (r) {
        return { id: r.id, messageId: r.message_id, kind: r.kind, name: r.name, mime: r.mime, size: Number(r.size || 0), durationMs: Number(r.duration_ms || 0), createdAt: r.created_at };
      }) });
    }
    if (url.pathname === "/api/chat/attach" && request.method === "POST") {
      var linkUser = await sessionUser(request, env);
      if (!linkUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var linkBody = {};
      try { linkBody = await request.json(); } catch (e) { linkBody = {}; }
      var attId = String(linkBody.attachmentId || "");
      var msgId = String(linkBody.messageId || "");
      if (!attId || !msgId) return chatJson({ error: "Missing fields" }, 400);
      var att = await env.DB.prepare("SELECT conversation_id, user_id FROM chat_attachments WHERE id = ?").bind(attId).first();
      var msg = await env.DB.prepare("SELECT conversation_id, sender_id FROM messages WHERE id = ?").bind(msgId).first();
      if (!att || !msg || att.conversation_id !== msg.conversation_id) return chatJson({ error: "Invalid attachment" }, 400);
      if (!(await chatMembership(linkUser.id, att.conversation_id))) return chatJson({ error: "Not a member" }, 403);
      if (msg.sender_id !== linkUser.id) return chatJson({ error: "Not your message" }, 403);
      await env.DB.prepare("UPDATE chat_attachments SET message_id = ? WHERE id = ?").bind(msgId, attId).run();
      return chatJson({ ok: true, id: attId, messageId: msgId });
    }
    var attMatch = /^\/api\/chat\/attachment\/([0-9A-Z]{26})$/.exec(url.pathname);
    if (attMatch && (request.method === "GET" || request.method === "HEAD")) {
      var dlUser = await sessionUser(request, env);
      if (!dlUser) return chatJson({ error: { code: "unauthorized", message: "You need to sign in" } }, 401);
      var dlRow = await env.DB.prepare(
        "SELECT conversation_id, name, mime, size, r2_key FROM chat_attachments WHERE id = ?",
      ).bind(attMatch[1]).first();
      if (!dlRow) return chatJson({ error: "Not found" }, 404);
      if (!(await chatMembership(dlUser.id, dlRow.conversation_id))) return chatJson({ error: "Not found" }, 404);
      var dlVariant = url.searchParams.get("variant") || "";
      var dlType = dlRow.mime || "application/octet-stream";
      var dlKey = dlRow.r2_key;
      var dlRange = request.headers.get("range") ? { range: request.headers } : undefined;
      var dlObj;
      var dlIsVariant = false;
      var dlFallback = false;
      if (dlVariant === "thumb" || dlVariant === "preview") {
        dlObj = await env.MEDIA.get(dlRow.r2_key + "." + dlVariant);
        if (dlObj) {
          dlIsVariant = true;
          dlType = (dlObj.httpMetadata && dlObj.httpMetadata.contentType) || "image/jpeg";
          dlRange = undefined;
        } else if (String(dlRow.mime || "").indexOf("image/") === 0) {
          // Older uploads have no stored variant; the image itself is the fallback.
          dlFallback = true;
          dlObj = await env.MEDIA.get(dlKey, dlRange);
        } else {
          return chatJson({ error: "Not found" }, 404);
        }
      } else {
        dlObj = await env.MEDIA.get(dlKey, dlRange);
      }
      if (!dlObj) return chatJson({ error: "Not found" }, 404);
      var dlHeaders = new Headers();
      dlHeaders.set("content-type", dlType);
      dlHeaders.set("accept-ranges", "bytes");
      dlHeaders.set("cache-control", dlIsVariant || dlFallback ? "private, max-age=86400" : "private, max-age=3600");
      if (dlFallback) dlHeaders.set("x-alix-variant", "original");
      dlHeaders.set("content-disposition", 'inline; filename="' + String(dlRow.name || "attachment").replace(/["\\]/g, "") + '"');
      if (dlObj.httpEtag) dlHeaders.set("etag", dlObj.httpEtag);
      var dlStatus = 200;
      var dlLength = dlObj.size;
      var dlWantsRange = request.headers.get("range");
      var dlGotRange = dlObj.range && typeof dlObj.range.offset === "number";
      if (dlWantsRange && dlGotRange) {
        var r0 = dlObj.range.offset || 0;
        var r1 = dlObj.range.end != null ? dlObj.range.end : dlObj.size - 1;
        var rLen = typeof dlObj.range.length === "number" ? dlObj.range.length : (r1 - r0 + 1);
        dlStatus = 206;
        dlLength = rLen;
        dlHeaders.set("content-range", "bytes " + r0 + "-" + (r0 + rLen - 1) + "/" + dlObj.size);
      }
      dlHeaders.set("content-length", String(dlLength));
      return new Response(request.method === "HEAD" ? null : dlObj.body, { status: dlStatus, headers: dlHeaders });
    }

    // Chat phase 1 (reactions, replies, edits, deletes, pin/mute/archive).
    if (url.pathname === "/api/chat/extras" && request.method === "GET") {
      var chatViewer = await sessionUser(request, env);
      if (!chatViewer) return new Response(JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }), { status: 401, headers: { "content-type": "application/json" } });
      var extrasRes = await fetch(
        EMAIL_ORIGIN + "/admin/chat-extras?conversationId=" + encodeURIComponent(url.searchParams.get("conversation") || "") + "&userId=" + encodeURIComponent(chatViewer.id),
        { headers: { "x-alix-key": EMAIL_ADMIN_KEY } },
      );
      return new Response(extrasRes.body, { status: extrasRes.status, headers: { "content-type": "application/json" } });
    }
    if (url.pathname === "/api/chat/prefs/list" && request.method === "GET") {
      var prefsViewer = await sessionUser(request, env);
      if (!prefsViewer) return new Response(JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }), { status: 401, headers: { "content-type": "application/json" } });
      var prefsRes = await fetch(EMAIL_ORIGIN + "/admin/chat-prefs-list?userId=" + encodeURIComponent(prefsViewer.id), { headers: { "x-alix-key": EMAIL_ADMIN_KEY } });
      return new Response(prefsRes.body, { status: prefsRes.status, headers: { "content-type": "application/json" } });
    }
    if (url.pathname.indexOf("/api/chat/") === 0 && request.method === "POST") {
      var chatUser = await sessionUser(request, env);
      if (!chatUser) return new Response(JSON.stringify({ error: { code: "unauthorized", message: "You need to sign in" } }), { status: 401, headers: { "content-type": "application/json" } });
      var chatAction = url.pathname.slice("/api/chat/".length);
      var chatTarget = { react: "/admin/chat-react", edit: "/admin/chat-edit", delete: "/admin/chat-delete", reply: "/admin/chat-reply", prefs: "/admin/chat-prefs" }[chatAction];
      if (!chatTarget) return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers: { "content-type": "application/json" } });
      var chatPayload = {};
      try { chatPayload = await request.json(); } catch (e) { chatPayload = {}; }
      chatPayload.userId = chatUser.id;
      var chatRes = await fetch(EMAIL_ORIGIN + chatTarget, {
        method: "POST",
        headers: { "x-alix-key": EMAIL_ADMIN_KEY, "content-type": "application/json" },
        body: JSON.stringify(chatPayload),
      });
      return new Response(chatRes.body, { status: chatRes.status, headers: { "content-type": "application/json" } });
    }
    /* ----------------------------------------------------------- 2FA login */
    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      var loginBody = await request.text();
      var loginHeaders = new Headers(request.headers);
      loginHeaders.delete("host");
      // This is a server-side proxy hop; the API validates the browser origin
      // against its own host, so forward the credentials body without it.
      loginHeaders.delete("origin");
      loginHeaders.delete("referer");
      loginHeaders.delete("sec-fetch-site");
      var loginUpstream = new Request(API_ORIGIN + "/api/auth/login", {
        method: "POST", headers: loginHeaders, body: loginBody
      });
      var loginRes = env.API ? await env.API.fetch(loginUpstream) : await fetch(loginUpstream);
      if (!loginRes.ok) return loginRes;
      var loginData = null;
      try { loginData = await loginRes.clone().json(); } catch (e) { loginData = null; }
      var loginUser = loginData && loginData.user;
      var loginSettings = loginUser ? await mfaSettings(env, loginUser.id) : null;
      if (!loginUser || !loginSettings || (!loginSettings.email_enabled && !loginSettings.totp_enabled)) return loginRes;
      var loginCookie = loginRes.headers.get("set-cookie") || "";
      if (!loginCookie) return loginRes;

      var challengeId = mfaRandomHex(16);
      var methods = [];
      if (loginSettings.totp_enabled) methods.push("totp");
      if (loginSettings.email_enabled) methods.push("email");
      var codeHash = null, sends = 0, emailCode = null;
      if (methods.length === 1 && methods[0] === "email") {
        emailCode = String(Math.floor(100000 + Math.random() * 900000));
        codeHash = await mfaCodeHash(challengeId, emailCode);
        sends = 1;
      }
      await env.DB.prepare(
        "INSERT INTO mfa_challenges(id,user_id,method,code_hash,cookie_enc,attempts,sends,expires_at) VALUES(?1,?2,?3,?4,?5,0,?6,?7)"
      ).bind(challengeId, loginUser.id, methods[0], codeHash, await mfaSeal(env, loginCookie), sends, Date.now() + 600000).run();
      if (emailCode) await mfaSendEmail(env, loginUser, emailCode);
      return mfaJson({ mfaRequired: true, challengeId: challengeId, methods: methods });
    }

    if (url.pathname === "/api/auth/2fa/email/send" && request.method === "POST") {
      var sendBody = {};
      try { sendBody = await request.json(); } catch (e) {}
      var sendRow = await env.DB.prepare(
        "SELECT c.*, u.email, u.full_name FROM mfa_challenges c JOIN users u ON u.id = c.user_id WHERE c.id = ?1"
      ).bind(String(sendBody.challengeId || "")).first();
      if (!sendRow || sendRow.used_at || sendRow.expires_at < Date.now()) return mfaJson({ error: "Challenge expired" }, 400);
      if (sendRow.sends >= 3) return mfaJson({ error: "Too many codes requested" }, 429);
      var resendCode = String(Math.floor(100000 + Math.random() * 900000));
      await env.DB.prepare("UPDATE mfa_challenges SET method = 'email', code_hash = ?1, sends = sends + 1 WHERE id = ?2")
        .bind(await mfaCodeHash(sendRow.id, resendCode), sendRow.id).run();
      await mfaSendEmail(env, { id: sendRow.user_id, email: sendRow.email, full_name: sendRow.full_name }, resendCode);
      return mfaJson({ ok: true, sent: true });
    }

    if (url.pathname === "/api/auth/2fa/verify" && request.method === "POST") {
      var verifyBody = {};
      try { verifyBody = await request.json(); } catch (e) {}
      var challenge = await env.DB.prepare("SELECT * FROM mfa_challenges WHERE id = ?1")
        .bind(String(verifyBody.challengeId || "")).first();
      if (!challenge || challenge.used_at || challenge.expires_at < Date.now()) return mfaJson({ error: "Code expired. Sign in again." }, 400);
      if (challenge.attempts >= 5) return mfaJson({ error: "Too many attempts. Sign in again." }, 429);
      var supplied = String(verifyBody.code || "").trim();
      var ok = false;
      if (challenge.code_hash) ok = mfaEqual(await mfaCodeHash(challenge.id, supplied), challenge.code_hash);
      if (!ok && !challenge.code_hash) {
        var totpRow = await mfaSettings(env, challenge.user_id);
        var totpSecret = totpRow && totpRow.totp_secret_enc ? await mfaOpen(env, totpRow.totp_secret_enc) : null;
        if (totpSecret) ok = await mfaVerifyTotp(totpSecret, supplied);
      }
      if (!ok) ok = await mfaConsumeRecovery(env, challenge.user_id, supplied);
      if (!ok) {
        await env.DB.prepare("UPDATE mfa_challenges SET attempts = attempts + 1 WHERE id = ?1").bind(challenge.id).run();
        return mfaJson({ error: "That code is not correct." }, 400);
      }
      await env.DB.prepare("UPDATE mfa_challenges SET used_at = ?1 WHERE id = ?2").bind(Date.now(), challenge.id).run();
      var cookie = await mfaOpen(env, challenge.cookie_enc);
      if (!cookie) return mfaJson({ error: "Sign in again." }, 400);
      return new Response(JSON.stringify({ ok: true }), {
        headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": cookie }
      });
    }

    /* -------------------------------------------------------- 2FA settings */
    if (url.pathname === "/api/2fa/status" && request.method === "GET") {
      var statusUser = await sessionUser(request, env);
      if (!statusUser) return mfaJson({ error: "unauthorized" }, 401);
      var statusRow = await mfaSettings(env, statusUser.id);
      return mfaJson({
        emailEnabled: Boolean(statusRow && statusRow.email_enabled),
        totpEnabled: Boolean(statusRow && statusRow.totp_enabled),
        recoveryCount: statusRow ? statusRow.recovery_count : 0
      });
    }

    if (url.pathname === "/api/2fa/email/enable" && request.method === "POST") {
      var emailUser = await sessionUser(request, env);
      if (!emailUser) return mfaJson({ error: "unauthorized" }, 401);
      await env.DB.prepare("INSERT OR IGNORE INTO mfa_settings(user_id, updated_at) VALUES(?1, ?2)").bind(emailUser.id, Date.now()).run();
      await env.DB.prepare("UPDATE mfa_settings SET email_enabled = 1, updated_at = ?1 WHERE user_id = ?2").bind(Date.now(), emailUser.id).run();
      return mfaJson({ ok: true, emailEnabled: true });
    }

    if (url.pathname === "/api/2fa/email/disable" && request.method === "POST") {
      var emailOffUser = await sessionUser(request, env);
      if (!emailOffUser) return mfaJson({ error: "unauthorized" }, 401);
      await env.DB.prepare("UPDATE mfa_settings SET email_enabled = 0, updated_at = ?1 WHERE user_id = ?2").bind(Date.now(), emailOffUser.id).run();
      return mfaJson({ ok: true, emailEnabled: false });
    }

    if (url.pathname === "/api/2fa/totp/start" && request.method === "POST") {
      var totpUser = await sessionUser(request, env);
      if (!totpUser) return mfaJson({ error: "unauthorized" }, 401);
      var secret = mfaBase32Encode(crypto.getRandomValues(new Uint8Array(20)));
      await env.DB.prepare("INSERT OR IGNORE INTO mfa_settings(user_id, updated_at) VALUES(?1, ?2)").bind(totpUser.id, Date.now()).run();
      await env.DB.prepare("UPDATE mfa_settings SET totp_pending_enc = ?1, updated_at = ?2 WHERE user_id = ?3")
        .bind(await mfaSeal(env, secret), Date.now(), totpUser.id).run();
      var label = encodeURIComponent("ALIX:" + (totpUser.username || "account"));
      return mfaJson({
        secret: secret,
        uri: "otpauth://totp/" + label + "?secret=" + secret + "&issuer=ALIX&algorithm=SHA1&digits=6&period=30"
      });
    }

    if (url.pathname === "/api/2fa/totp/enable" && request.method === "POST") {
      var enableUser = await sessionUser(request, env);
      if (!enableUser) return mfaJson({ error: "unauthorized" }, 401);
      var enableBody = {};
      try { enableBody = await request.json(); } catch (e) {}
      var enableRow = await mfaSettings(env, enableUser.id);
      var pendingSecret = enableRow && enableRow.totp_pending_enc ? await mfaOpen(env, enableRow.totp_pending_enc) : null;
      if (!pendingSecret) return mfaJson({ error: "Start setup again." }, 400);
      if (!(await mfaVerifyTotp(pendingSecret, enableBody.code))) return mfaJson({ error: "That code is not correct." }, 400);
      await env.DB.prepare(
        "UPDATE mfa_settings SET totp_enabled = 1, totp_secret_enc = ?1, totp_pending_enc = NULL, updated_at = ?2 WHERE user_id = ?3"
      ).bind(await mfaSeal(env, pendingSecret), Date.now(), enableUser.id).run();
      await env.DB.prepare("DELETE FROM mfa_recovery_codes WHERE user_id = ?1").bind(enableUser.id).run();
      var recoveryCodes = [];
      for (var rc = 0; rc < 8; rc++) {
        var rawCode = mfaRandomHex(5).toUpperCase();
        recoveryCodes.push(rawCode.slice(0, 5) + "-" + rawCode.slice(5));
        await env.DB.prepare("INSERT INTO mfa_recovery_codes(user_id, code_hash) VALUES(?1, ?2)")
          .bind(enableUser.id, await mfaSha256("recovery:" + rawCode)).run();
      }
      await env.DB.prepare("UPDATE mfa_settings SET recovery_count = 8 WHERE user_id = ?1").bind(enableUser.id).run();
      return mfaJson({ ok: true, recoveryCodes: recoveryCodes });
    }

    if (url.pathname === "/api/2fa/totp/disable" && request.method === "POST") {
      var disableUser = await sessionUser(request, env);
      if (!disableUser) return mfaJson({ error: "unauthorized" }, 401);
      var disableBody = {};
      try { disableBody = await request.json(); } catch (e) {}
      var disableRow = await mfaSettings(env, disableUser.id);
      var activeSecret = disableRow && disableRow.totp_secret_enc ? await mfaOpen(env, disableRow.totp_secret_enc) : null;
      var allowed = activeSecret ? await mfaVerifyTotp(activeSecret, disableBody.code) : false;
      if (!allowed) allowed = await mfaConsumeRecovery(env, disableUser.id, disableBody.code);
      if (!allowed) return mfaJson({ error: "That code is not correct." }, 400);
      await env.DB.prepare(
        "UPDATE mfa_settings SET totp_enabled = 0, totp_secret_enc = NULL, totp_pending_enc = NULL, recovery_count = 0, updated_at = ?1 WHERE user_id = ?2"
      ).bind(Date.now(), disableUser.id).run();
      await env.DB.prepare("DELETE FROM mfa_recovery_codes WHERE user_id = ?1").bind(disableUser.id).run();
      return mfaJson({ ok: true, totpEnabled: false });
    }


    // Media is streamed from this worker (range-aware, edge cached).
    if (
      (request.method === "GET" || request.method === "HEAD") &&
      /^\/media\/[0-9A-Z]{26}$/.test(url.pathname) &&
      env.DB &&
      env.MEDIA
    ) {
      return serveMedia(request, env, url, ctx);
    }
    if (url.pathname === "/api/launch" && request.method === "GET") {
      var launchAt = (env && env.ALIX_LAUNCH_AT) ? env.ALIX_LAUNCH_AT : "2026-12-21T13:00:00Z";
      launchAt = String(launchAt || "2026-12-21T13:00:00Z").trim();
      var launchMs = Date.parse(launchAt);
      if (!isFinite(launchMs)) launchMs = Date.parse("2026-12-21T13:00:00Z");
      var now = Date.now();
      var launchViewer = null;
      var launchCookie = request.headers.get("cookie") || "";
      if (launchCookie) {
        try { launchViewer = await sessionUser(request, env); } catch (e) { launchViewer = null; }
      }
      var launchExempt = !!(launchViewer && ["geniusmariba", "alix.official"].indexOf(String(launchViewer.username || "").toLowerCase()) !== -1);
      return new Response(JSON.stringify({
        launchAt: new Date(launchMs).toISOString(),
        now: now,
        launched: now >= launchMs,
        exempt: launchExempt,
        timezone: "UTC"
      }), {
        status: 200,
        headers: { "content-type": "application/json", "cache-control": "no-store, must-revalidate" }
      });
    }

    if (url.pathname === "/api/link-preview" && request.method === "GET") {
      return handleLinkPreview(request, env, url);
    }
    if (url.pathname.indexOf("/api/contacts/") === 0) {
      return handleContacts(request, env, url);
    }
    if (url.pathname === "/api" || url.pathname.startsWith("/api/") || url.pathname === "/media" || url.pathname.startsWith("/media/")) {
      const target = API_ORIGIN + url.pathname + url.search;
      const subrequest = new Request(target, request);
      return env.API ? env.API.fetch(subrequest) : fetch(subrequest);
    }
    const res = await env.ASSETS.fetch(request);
    // Content-hashed bundles and ?v= overlay scripts never change under the same
    // URL, so let browsers and the edge keep them instead of revalidating on
    // every navigation (a big win once many users are online at once).
    if (
      request.method === "GET" &&
      res.status === 200 &&
      url.pathname.startsWith("/assets/") &&
      (/^\/assets\/(index|create|vendor|chunk)-[A-Za-z0-9_-]{6,}\.(js|css)$/.test(url.pathname) ||
        /[?&]v=\d+/.test(url.search))
    ) {
      const cached = new Headers(res.headers);
      cached.set("cache-control", "public, max-age=31536000, immutable");
      return new Response(res.body, { status: 200, headers: cached });
    }
    // HTML must never be cached, or devices keep loading old script versions.
    if (request.method === "GET" && (res.headers.get("content-type") || "").indexOf("text/html") !== -1) {
      const freshHeaders = new Headers(res.headers);
      freshHeaders.set("cache-control", "no-store, must-revalidate");
      return new Response(res.body, { status: res.status, headers: freshHeaders });
    }
    if (res.status === 404 && request.method === "GET") {
      const index = await env.ASSETS.fetch(
        new Request(new URL("/index.html", url).toString(), { method: "GET" })
      );
      const indexHeaders = new Headers(index.headers);
      indexHeaders.set("cache-control", "no-store, must-revalidate");
      return new Response(index.body, { status: 200, headers: indexHeaders });
    }
    return res;
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=_worker.js.map
