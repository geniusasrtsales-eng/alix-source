// src/emails.mjs
var SITE = "https://alix.alphaandomegacollege.org";
var LOGO = SITE + "/logo-mark.png";
var C = {
  navy: "#0B1B33",
  ink: "#1E2E45",
  muted: "#52647A",
  faint: "#8493A6",
  blue: "#1463E0",
  blueDark: "#0E4FB8",
  blueSoft: "#EEF4FE",
  green: "#0E9F76",
  greenDark: "#0A7A5B",
  greenSoft: "#EAF7F2",
  surface: "#E9F0F8",
  surface2: "#EAF0F7",
  border: "#E1E8F0",
  borderStrong: "#CFD9E5",
  white: "#FFFFFF",
  red: "#C93A3F",
  redSoft: "#FDF1F1",
  amber: "#8A5A12",
  amberSoft: "#FDF7EC"
};
var FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
var MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
var YEAR = 2026;
var CATEGORIES = [
  { id: "onboarding", name: "Account & Onboarding" },
  { id: "security", name: "Authentication & Security" },
  { id: "social", name: "Social Notifications" },
  { id: "messaging", name: "Messaging & Communication" },
  { id: "platform", name: "Platform & Community" },
  { id: "account", name: "Account Management" },
  { id: "marketing", name: "Marketing & Engagement" }
];
function esc(v) {
  return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function attr(v) {
  return esc(v);
}
function first(name) {
  const s = String(name || "").trim();
  return s ? s.split(/\s+/)[0] : "";
}
function initials(name) {
  const parts = String(name || "ALIX").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "A";
  return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}
function fmt(value, d, opts) {
  if (value == null || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return String(value);
  try {
    return new Intl.DateTimeFormat(d && d.locale || "en", opts || { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  } catch (e) {
    return date.toUTCString();
  }
}
function fmtTime(value, d) {
  return fmt(value, d, { hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" });
}
function tr(d, key, fallback) {
  return d && d.strings && d.strings[key] != null ? d.strings[key] : fallback;
}
function abs(path) {
  if (!path) return SITE;
  return /^https?:\/\//.test(path) ? path : SITE + (path.startsWith("/") ? path : "/" + path);
}
function header(d, badge, category) {
  const label = badge || "Official";
  return `
  <tr>
    <td class="sm-px" bgcolor="#031b25" style="padding:24px 32px 22px;background-color:#031b25;background-image:linear-gradient(135deg,#03141e 15%,#003c31 100%);border-bottom:4px solid #00d882">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
        <tr>
          <td width="44" style="vertical-align:middle"><img referrerpolicy="no-referrer" src="${LOGO}" width="40" height="40" alt="" style="display:block;width:40px;height:40px;border:0;border-radius:10px" /></td>
          <td style="vertical-align:middle;padding-left:10px;font-family:${FONT};font-size:25px;line-height:30px;font-weight:800;letter-spacing:1px;color:#ffffff">ALIX</td>
          <td align="right" style="vertical-align:middle;font-family:${FONT};font-size:11px;line-height:16px;color:#b8ffe1;font-weight:700">${esc(label)}</td>
        </tr>
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:22px">
        <tr>
          <td style="vertical-align:middle;padding-right:12px">
            <div style="font-family:${FONT};font-size:11px;line-height:16px;letter-spacing:2px;font-weight:700;color:#50f5a5;text-transform:uppercase">${esc(tr(d, "tagline", "More together"))}</div>
            <div style="font-family:${FONT};font-size:27px;line-height:34px;font-weight:800;color:#ffffff;padding-top:9px">Connect.<br />Share. <span style="color:#55f5a7">Explore.</span></div>
            <div style="height:3px;width:56px;line-height:3px;background-color:#00e88a;margin-top:16px">&nbsp;</div>
          </td>
          <td width="180" align="right" style="vertical-align:middle"><img referrerpolicy="no-referrer" class="alix-hero-art" src="${SITE}/email-welcome-alix.jpg" width="180" height="320" alt="Alix: Connect, Share, Grow" style="display:block;width:180px;max-width:100%;height:auto;border:0;border-radius:14px" /></td>
        </tr>
      </table>
    </td>
  </tr>`;
}


function footer(d, opts) {
  const support = d && d.supportEmail || "alix@alphaandomegacollege.org";
  const links = [
    ["Help & support", SITE + "/support"],
    ["Privacy Policy", SITE + "/privacy"],
    ["Terms of Service", SITE + "/terms"],
    ["Unsubscribe from optional emails", SITE + "/unsubscribe"]
  ];
  if (opts.preferencesUrl) links.push(["Email preferences", opts.preferencesUrl]);
  const social = d && d.socialLinks || [
    { label: "Community", href: SITE + "/search" },
    { label: "Creators", href: SITE + "/reels" },
    { label: "Updates", href: SITE + "/support" }
  ];
  const linkStyle = `font-family:${FONT};font-size:12px;line-height:24px;color:#d5e8e6;text-decoration:underline`;
  return `
  <tr>
    <td class="sm-px" bgcolor="#031b25" style="padding:26px 40px;background-color:#031b25;background-image:linear-gradient(145deg,#03141e,#003b31);border-top:4px solid #00d882" align="center">
      <img referrerpolicy="no-referrer" src="${LOGO}" width="34" height="34" alt="" style="display:block;width:34px;height:34px;border:0;border-radius:8px;margin:0 auto 8px" />
      <div style="font-family:${FONT};font-size:20px;line-height:25px;font-weight:800;letter-spacing:2px;color:#ffffff">ALIX</div>
      <div style="font-family:${FONT};font-size:10px;line-height:18px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#50f5a5;padding:4px 0 12px">${esc(tr(d, "brandStatement", "More together"))}</div>
      <div style="font-family:${FONT};font-size:12px;line-height:24px;color:#d5e8e6">${social.map((s, i) => `${i ? ' &nbsp; &#183; &nbsp; ' : ''}<a href="${attr(s.href)}" style="${linkStyle}">${esc(s.label)}</a>`).join("")}</div>
      <div style="font-family:${FONT};font-size:12px;line-height:24px;color:#d5e8e6;padding-top:10px">${links.map((l, i) => `${i ? ' &nbsp; &#183; &nbsp; ' : ''}<a href="${attr(l[1])}" style="${linkStyle}">${esc(l[0])}</a>`).join("")}</div>
      <div style="font-family:${FONT};font-size:12px;line-height:20px;color:#d5e8e6;padding-top:10px">Need help? <a href="mailto:${attr(support)}" style="color:#8fffc5;text-decoration:underline">${esc(support)}</a></div>
      <div style="font-family:${FONT};font-size:11px;line-height:18px;color:#b1c6c8;padding-top:12px">&#169; ${YEAR} ALIX. All rights reserved.<br />${esc(opts.reason || tr(d, "footerReason", "You received this email because you have an ALIX account."))}</div>
    </td>
  </tr>`;
}

function layout(d, opts) {
  const title = esc(opts.subject || "ALIX");
  const preheader = esc(opts.preheader || "");
  const inner = opts.inner || "";
  return `<!doctype html>
<html lang="${attr(d && d.locale || "en")}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light only" />
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no" />
<title>${title}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style>
  body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
  table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}
  img{-ms-interpolation-mode:bicubic;border:0;height:auto;line-height:100%;outline:none;text-decoration:none}
  a{text-decoration:none}
  .body{width:100%!important}
  @media (max-width:620px){
    .wrap{width:100%!important;max-width:100%!important}
    .sm-px{padding-left:22px!important;padding-right:22px!important}
    .h1{font-size:24px!important;line-height:31px!important}
    .h2{font-size:17px!important;line-height:24px!important}
    .stack{display:block!important;width:100%!important;padding-left:0!important;padding-right:0!important;padding-top:10px!important}
    .sm-center{text-align:center!important}
    .alix-hero-art{width:130px!important;height:auto!important}
    .btn a{display:block!important;width:auto!important;text-align:center!important}
    .stat{display:inline-block!important;width:46%!important;padding:8px 4px!important}
  }
  @media (prefers-color-scheme:dark){
    .body,.canvas{background-color:#E9F0F8!important}
    .dark-text{color:${C.navy}!important}
  }
</style>
</head>
<body class="body" style="margin:0;padding:0;width:100%;background-color:${C.white};">
<div style="display:none;font-size:1px;color:${C.white};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">${preheader}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" class="body" style="background-color:${C.surface}">
  <tr>
    <td align="center" style="padding:28px 12px 36px 12px">
      <table role="presentation" class="wrap" cellpadding="0" cellspacing="0" border="0" width="600" style="width:600px;max-width:600px;background-color:${C.white};border:1px solid ${C.border};border-radius:18px;overflow:hidden">
        ${header(d, opts.badge, opts.category)}
        <tr><td class="sm-px" style="padding:34px 40px 32px 40px">${inner}</td></tr>
        ${footer(d, opts)}
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}
function textDoc(d, opts) {
  const name = first(d && d.name);
  const lines = [];
  if (name) lines.push(`Hi ${name},`);
  (opts.text || []).filter(Boolean).forEach((line) => lines.push("", String(line)));
  if (opts.action && opts.url) lines.push("", `${opts.action}: ${opts.url}`);
  lines.push("", "\u2014", "ALIX \xB7 Connect \u2022 Share \u2022 Grow", `${SITE}/support \xB7 ${SITE}/privacy \xB7 ${SITE}/terms`);
  lines.push(`Unsubscribe from optional emails: ${SITE}/unsubscribe`);
  lines.push(`\xA9 ${YEAR} ALIX. All rights reserved.`);
  return lines.join("\n");
}
function mail(d, opts) {
  const subject = typeof opts.subject === "function" ? opts.subject(d) : opts.subject || d.__subject || "ALIX";
  const marketing = Boolean(opts.marketing);
  const inner = opts.inner || "";
  return {
    subject,
    html: layout(d, {
      subject,
      preheader: opts.preheader || subject,
      badge: opts.badge,
      category: opts.category,
      inner,
      marketing,
      unsubscribeUrl: opts.unsubscribeUrl || d.unsubscribeUrl,
      preferencesUrl: opts.preferencesUrl || d.preferencesUrl,
      reason: opts.reason
    }),
    text: textDoc(d, { ...opts, text: opts.text || [] })
  };
}
function h1(txt, center) {
  return `<h1 class="h1" style="margin:0 0 12px;font-family:${FONT};font-size:28px;line-height:35px;font-weight:750;letter-spacing:-.5px;color:${C.navy};${center ? "text-align:center" : ""}">${txt}</h1>`;
}
function p(txt, opts) {
  opts = opts || {};
  return `<p style="margin:0 0 ${opts.mb || 14}px;font-family:${FONT};font-size:15px;line-height:24px;color:${opts.muted ? C.muted : C.ink};${opts.center ? "text-align:center" : ""}">${txt}</p>`;
}
function eyebrow(txt, center) {
  return `<div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.5px;text-transform:uppercase;color:${C.greenDark};padding-bottom:10px;${center ? "text-align:center" : ""}">${esc(txt)}</div>`;
}
function button(href, label) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn" style="margin:22px 0 14px"><tr><td bgcolor="#00724d" style="border-radius:10px;background-color:#00724d;border:1px solid #00d882">
    <a href="${attr(href)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;line-height:20px;font-weight:650;color:${C.white};text-decoration:none;border-radius:10px">${esc(label)}</a>
  </td></tr></table>`;
}
function welcomeFeatures() {
  const tile = (title, description) => `<td width="50%" style="padding:4px;vertical-align:top">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td bgcolor="#edf5fb" style="padding:14px;background-color:#edf5fb;border:1px solid #dce9ef;border-radius:12px;font-family:${FONT}">
        <div style="font-size:14px;line-height:20px;font-weight:700;color:${C.greenDark}">${esc(title)}</div>
        <div style="font-size:12px;line-height:18px;color:${C.ink};padding-top:4px">${esc(description)}</div>
      </td>
    </tr></table>
  </td>`;
  return `<div style="font-family:${FONT};font-size:19px;line-height:25px;font-weight:750;color:${C.navy};padding:16px 0 8px">What you can do</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 12px"><tr>
    ${tile("Share", "Photos and videos")}${tile("Chat", "Friends and communities")}
  </tr><tr>
    ${tile("Stories", "Share your moments")}${tile("Explore", "Discover new content")}
  </tr></table>`;
}
function buttonRow(href, label, center) {
  const b = button(href, label);
  return center ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td>${b.replace(/^<table[^>]*>/, "").replace(/<\/table>$/, "")}</td></tr></table>` : b;
}
function secondary(href, label) {
  return `<p style="margin:0 0 14px;font-family:${FONT};font-size:13px;line-height:20px"><a href="${attr(href)}" style="color:${C.blue};text-decoration:none;font-weight:600">${esc(label)}</a></p>`;
}
function fallbackLink(href, d) {
  return `<p style="margin:16px 0 8px;font-family:${FONT};font-size:12px;line-height:18px;color:${C.faint}">${esc(tr(d, "fallbackLink", "If the button does not work, copy this link into your browser:"))}</p>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 16px"><tr>
    <td style="background-color:${C.surface};border:1px solid ${C.border};border-radius:8px;padding:11px 13px;font-family:${MONO};font-size:12px;line-height:19px;color:${C.muted};word-break:break-all">
      <a href="${attr(href)}" style="color:${C.blue};text-decoration:none">${esc(href)}</a>
    </td>
  </tr></table>`;
}
function panel(body, opts) {
  opts = opts || {};
  const bg = opts.tone === "warn" ? C.amberSoft : opts.tone === "green" ? C.greenSoft : opts.tone === "red" ? C.redSoft : C.surface;
  const border = opts.tone === "warn" ? "#F0E2C8" : opts.tone === "green" ? "#CDEBDF" : opts.tone === "red" ? "#F3D4D5" : C.border;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:${opts.mt == null ? 18 : opts.mt}px 0 ${opts.mb == null ? 16 : opts.mb}px">
    <tr><td style="background-color:${bg};border:1px solid ${border};border-radius:12px;padding:${opts.pad || "16px 18px"}">
      ${opts.title ? `<div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.2px;text-transform:uppercase;color:${opts.tone === "warn" ? C.amber : opts.tone === "red" ? C.red : opts.tone === "green" ? C.greenDark : C.muted};padding-bottom:8px">${esc(opts.title)}</div>` : ""}
      <div style="font-family:${FONT};font-size:13.5px;line-height:21px;color:${opts.tone === "warn" ? "#6B4910" : opts.tone === "red" ? "#8F2B30" : opts.tone === "green" ? "#0A5C45" : C.ink}">${body}</div>
    </td></tr>
  </table>`;
}
function rows(items) {
  return items.filter((r) => r && r[1] !== void 0 && r[1] !== null && r[1] !== "").map((r, i) => `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td style="padding:${i ? "9px 0 0 0" : "0"};font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};width:40%;vertical-align:top">${esc(r[0])}</td>
      <td style="padding:${i ? "9px 0 0 0" : "0"};font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;color:${C.navy};text-align:right;vertical-align:top;word-break:break-word">${r[2] ? r[1] : esc(r[1])}</td>
    </tr></table>`).join("");
}
function detailsPanel(title, items, opts) {
  return panel(rows(items), { title, ...opts || {} });
}
function verifiedPill(person) {
  return person && (person.verified || person.isVerified) ? ` <span style="display:inline-block;font-family:${FONT};font-size:10px;line-height:15px;font-weight:700;color:${C.blue};background-color:${C.blueSoft};border-radius:999px;padding:2px 7px;vertical-align:middle">Verified</span>` : "";
}
function avatar(person, size) {
  size = size || 56;
  const name = person && (person.name || person.username) || "ALIX";
  const src = person && (person.avatarUrl || person.avatar_url);
  if (src) {
    return `<img src="${attr(abs(src))}" width="${size}" height="${size}" alt="${esc(initials(name))}" style="display:block;width:${size}px;height:${size}px;border-radius:50%;border:0;object-fit:cover;background-color:${C.surface2}" />`;
  }
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:${size}px;height:${size}px"><tr>
    <td align="center" valign="middle" bgcolor="${C.greenSoft}" style="width:${size}px;height:${size}px;border-radius:50%;background-color:${C.greenSoft};font-family:${FONT};font-size:${Math.round(size * 0.36)}px;font-weight:700;color:${C.greenDark};text-align:center">${esc(initials(name))}</td>
  </tr></table>`;
}
function actorRow(person, line, opts) {
  opts = opts || {};
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 16px"><tr>
    <td width="${(opts.size || 56) + 14}" style="vertical-align:middle;width:${(opts.size || 56) + 14}px">${avatar(person, opts.size || 56)}</td>
    <td style="vertical-align:middle">
      <div style="font-family:${FONT};font-size:16px;line-height:22px;font-weight:700;color:${C.navy}">${esc(person && (person.name || person.username) || "Someone")}${verifiedPill(person)}</div>
      ${person && person.username ? `<div style="font-family:${FONT};font-size:12.5px;line-height:18px;color:${C.muted}">@${esc(person.username)}</div>` : ""}
      ${line ? `<div style="font-family:${FONT};font-size:13px;line-height:19px;color:${C.muted};padding-top:2px">${line}</div>` : ""}
    </td>
  </tr></table>`;
}
function heroMark(opts) {
  opts = opts || {};
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 22px"><tr>
    <td align="center" style="background-color:${opts.tone === "green" ? C.greenSoft : C.surface};border:1px solid ${opts.tone === "green" ? "#CDEBDF" : C.border};border-radius:16px;padding:26px 20px 22px">
      <img src="${opts.logo || LOGO}" width="54" height="54" alt="ALIX" style="display:block;width:54px;height:54px;margin:0 auto 14px;border:0;border-radius:14px" />
      <div style="font-family:${FONT};font-size:12px;line-height:18px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${opts.tone === "green" ? C.greenDark : C.blue}">${esc(opts.label || "Connect \u2022 Share \u2022 Grow")}</div>
    </td>
  </tr></table>`;
}
function codeBox(code, d, expires) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:18px 0 16px"><tr>
    <td align="center" style="background-color:${C.blueSoft};border:1px solid #D5E3FB;border-radius:14px;padding:22px 18px">
      <div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.5px;text-transform:uppercase;color:${C.blue};padding-bottom:8px">${esc(tr(d, "verificationCode", "Your verification code"))}</div>
      <div style="font-family:${MONO};font-size:34px;line-height:40px;font-weight:700;letter-spacing:10px;color:${C.navy}">${esc(code)}</div>
      ${expires ? `<div style="font-family:${FONT};font-size:12.5px;line-height:18px;color:${C.muted};padding-top:8px">${esc(expires)}</div>` : ""}
    </td>
  </tr></table>`;
}
function noteText(html, tone) {
  return panel(html, { tone: tone || "grey", pad: "13px 16px", mt: 16, mb: 8 });
}
function quoteCard(opts) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:6px 0 18px"><tr>
    <td style="background-color:${C.surface};border:1px solid ${C.border};border-radius:12px;padding:15px 17px">
      ${opts.label ? `<div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.1px;text-transform:uppercase;color:${C.faint};padding-bottom:6px">${esc(opts.label)}</div>` : ""}
      <div style="font-family:${FONT};font-size:14.5px;line-height:23px;color:${C.ink}">${opts.html || esc(opts.text || "")}</div>
      ${opts.meta ? `<div style="font-family:${FONT};font-size:12px;line-height:18px;color:${C.faint};padding-top:9px">${opts.meta}</div>` : ""}
    </td>
  </tr></table>`;
}
function postPreview(d, opts) {
  opts = opts || {};
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 18px"><tr>
    <td style="border:1px solid ${C.border};border-radius:14px;padding:16px 17px;background-color:${C.white}">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        <td width="40" style="width:40px;vertical-align:middle">${avatar(opts.person || d.actor, 36)}</td>
        <td style="vertical-align:middle;padding-left:9px">
          <div style="font-family:${FONT};font-size:13.5px;line-height:18px;font-weight:700;color:${C.navy}">${esc(opts.person && opts.person.name || opts.person && opts.person.username || d.name || "ALIX Member")}${verifiedPill(opts.person)}</div>
          ${opts.person && opts.person.username ? `<div style="font-family:${FONT};font-size:11.5px;line-height:16px;color:${C.muted}">@${esc(opts.person.username)}</div>` : ""}
        </td>
      </tr></table>
      ${opts.text ? `<div style="font-family:${FONT};font-size:14.5px;line-height:23px;color:${C.ink};padding-top:11px">${esc(opts.text)}</div>` : ""}
      ${opts.imageUrl ? `<img src="${attr(abs(opts.imageUrl))}" width="100%" alt="${esc(opts.imageAlt || "Post image")}" style="display:block;width:100%;max-width:100%;height:auto;border-radius:10px;margin-top:12px;border:0;background-color:${C.surface2}" />` : ""}
      ${opts.meta ? `<div style="font-family:${FONT};font-size:12px;line-height:18px;color:${C.faint};padding-top:10px">${esc(opts.meta)}</div>` : ""}
    </td>
  </tr></table>`;
}
function messagePreview(d, opts) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 18px"><tr>
    <td style="background-color:${C.blueSoft};border:1px solid #D5E3FB;border-radius:14px;padding:15px 17px">
      <div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.1px;text-transform:uppercase;color:${C.blue};padding-bottom:7px">${esc(opts.label || "Message")}</div>
      <div style="font-family:${FONT};font-size:14.5px;line-height:23px;color:${C.navy}">${opts.html || esc(opts.text || "")}</div>
    </td>
  </tr></table>`;
}
function callPanel(opts) {
  const missed = opts.missed !== false;
  return panel(`
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
      <td width="46" style="width:46px;vertical-align:top">
        <span style="display:inline-block;width:38px;height:38px;line-height:38px;text-align:center;border-radius:12px;background-color:${missed ? C.redSoft : C.greenSoft};color:${missed ? C.red : C.greenDark};font-family:${FONT};font-size:15px;font-weight:800">${opts.video ? "\u25B6" : "\u2706"}</span>
      </td>
      <td style="vertical-align:top;padding-left:10px">
        <div style="font-family:${FONT};font-size:14.5px;line-height:21px;font-weight:700;color:${C.navy}">${esc(opts.title || (missed ? "Missed call" : "Call"))}</div>
        <div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};padding-top:2px">${esc(opts.detail || "")}</div>
      </td>
    </tr></table>`, { title: opts.label || null, pad: "15px 17px" });
}
function statGrid(stats) {
  const cells = stats.map((s) => `<td class="stat" align="center" style="width:${Math.floor(100 / stats.length)}%;padding:12px 6px;vertical-align:top">
      <div style="font-family:${FONT};font-size:22px;line-height:27px;font-weight:750;color:${C.navy}">${esc(s[1])}</div>
      <div style="font-family:${FONT};font-size:11.5px;line-height:17px;color:${C.muted};padding-top:2px">${esc(s[0])}</div>
    </td>`).join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:6px 0 18px"><tr>
    <td style="background-color:${C.surface};border:1px solid ${C.border};border-radius:14px;padding:8px 6px"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>${cells}</tr></table></td>
  </tr></table>`;
}
function listItems(items, opts) {
  opts = opts || {};
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:${opts.mt == null ? 4 : opts.mt}px 0 16px">${items.map((it, i) => {
    if (Array.isArray(it)) {
      return `<tr><td style="padding:${i ? "11px 0 0 0" : "0"};vertical-align:top" width="22"><span style="font-family:${FONT};font-size:12px;font-weight:750;color:${C.greenDark}">${String(i + 1).padStart(2, "0")}</span></td>
        <td style="padding:${i ? "11px 0 0 0" : "0"};vertical-align:top"><div style="font-family:${FONT};font-size:14px;line-height:21px;font-weight:650;color:${C.navy}">${esc(it[0])}</div><div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};padding-top:2px">${esc(it[1])}</div></td></tr>`;
    }
    return `<tr><td style="padding:${i ? "9px 0 0 0" : "0"};font-family:${FONT};font-size:14px;line-height:22px;color:${C.ink}">${it}</td></tr>`;
  }).join("")}</table>`;
}
function profileCard(person, opts) {
  opts = opts || {};
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 10px"><tr>
    <td style="background-color:${C.white};border:1px solid ${C.border};border-radius:13px;padding:13px 15px">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
        <td width="48" style="width:48px;vertical-align:middle">${avatar(person, 42)}</td>
        <td style="vertical-align:middle;padding-left:11px">
          <div style="font-family:${FONT};font-size:14px;line-height:20px;font-weight:700;color:${C.navy}">${esc(person.name || person.username || "ALIX Member")}${verifiedPill(person)}</div>
          <div style="font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted}">${esc(opts.subtitle || (person.username ? "@" + person.username : ""))}</div>
        </td>
        ${opts.action ? `<td style="vertical-align:middle;text-align:right"><a href="${attr(opts.href || SITE)}" style="font-family:${FONT};font-size:12px;font-weight:650;color:${C.blue};text-decoration:none">${esc(opts.action)}</a></td>` : ""}
      </tr></table>
    </td>
  </tr></table>`;
}
var fullName = (d) => d.name || d.username || "there";
var profileUrl = (d, u) => SITE + "/u/" + encodeURIComponent(u || d.actor && d.actor.username || d.username || "");
var T = [];
function add(n, cat, key, name, subject, build, opts) {
  const mbuild = (d) => {
    const subjectText = typeof subject === "function" ? subject(d) : subject;
    const out = build({ ...d || {}, __subject: subjectText });
    return { ...out, subject: out.subject || subjectText };
  };
  T.push({ n, cat, key, name, subject, build: mbuild, ...opts || {} });
}
add(1, "onboarding", "welcome", "Welcome to ALIX", (d) => `Welcome to ALIX, ${first(d.name) || "friend"}`, (d) => mail(d, {
  badge: "Welcome",
  category: "onboarding",
  preheader: "Your account is ready. Here is how to get started.",
  inner: `${heroMark({ label: "Welcome to the community", tone: "green" })}
    ${h1(`Welcome to ALIX, ${esc(first(d.name) || "friend")}`, true)}
    ${p("You are now part of a community built to connect, share and grow together. Your account is ready.", { center: true })}
    ${welcomeFeatures()}
    ${detailsPanel("Your ALIX account", [["Username", "@" + (d.username || "alixmember")], ["Email", d.email || ""], ["Joined", fmt(d.joinedAt || d.date, d)]])}
    ${listItems([["Complete your profile", "Add a photo, bio and your interests."], ["Follow a few people", "Your feed gets better when it reflects you."], ["Share your first post", "Say hello to the community."]])}
    ${buttonRow(SITE, "Open ALIX", true)}
    ${noteText("Need a hand? Visit our Help Centre or reply to this email.")}`,
  text: ["Welcome to ALIX!", "You are now part of a community built to connect, share and grow together.", `Your username: @${d.username || "alixmember"}`, "Complete your profile, follow a few people and share your first post."],
  action: "Open ALIX",
  url: SITE
}));
add(2, "onboarding", "verify_email", "Email address verification", () => "Verify your ALIX email address", (d) => mail(d, {
  badge: "Verify email",
  category: "onboarding",
  preheader: "Confirm your email to finish setting up your ALIX account.",
  inner: `${eyebrow("One quick step")}
    ${h1("Confirm your email address")}
    ${p(`Hi ${esc(first(d.name) || "there")}, welcome to ALIX. Confirm this email address to finish setting up your account and keep it secure.`)}
    ${button(d.link || SITE + "/verify-email", "Verify my email")}
    ${fallbackLink(d.link || SITE + "/verify-email", d)}
    ${noteText(`This link expires in ${esc(d.expiresIn || "24 hours")}. If you did not create an ALIX account, ignore this email and nothing will happen.`)}`,
  text: [`Confirm your ALIX email address (expires in ${d.expiresIn || "24 hours"}).`, "If you did not sign up, ignore this email."],
  action: "Verify my email",
  url: d.link
}));
add(3, "onboarding", "registration_complete", "Successful account registration", (d) => `Your ALIX account is ready, ${first(d.name) || "friend"}`, (d) => mail(d, {
  badge: "Account ready",
  category: "onboarding",
  preheader: "Registration complete. Welcome to ALIX.",
  inner: `${heroMark({ label: "Account created" })}
    ${h1("Your ALIX account is ready", true)}
    ${p(`Welcome, ${esc(fullName(d))}. Your registration is complete and you can start using ALIX right away.`, { center: true })}
    ${detailsPanel("Account details", [["Name", d.name || ""], ["Username", "@" + (d.username || "")], ["Email", d.email || ""], ["Created", fmt(d.createdAt || d.date, d)]])}
    ${buttonRow(SITE, "Go to ALIX", true)}
    ${noteText("Keep your login details private. ALIX will never ask for your password by email.")}`,
  text: ["Your registration is complete.", `Username: @${d.username || ""}`, `Email: ${d.email || ""}`, "You can start using ALIX right away."],
  action: "Go to ALIX",
  url: SITE
}));
add(4, "onboarding", "profile_completion", "Profile completion reminder", (d) => `${first(d.name) || "Your"} ALIX profile is almost there`, (d) => mail(d, {
  badge: "Profile",
  category: "onboarding",
  preheader: "Finish your profile so people can find and recognise you.",
  inner: `${eyebrow("A small step, a big difference")}
    ${h1("Finish your ALIX profile")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your profile helps people recognise you and decide to connect. You are ${d.progress != null ? esc(String(d.progress)) + "%" : "almost"} done.`)}
    ${detailsPanel("Still to add", [["Profile photo", d.hasPhoto ? "Added" : "Not added"], ["Bio", d.hasBio ? "Added" : "Not added"], ["Interests", d.hasInterests ? "Added" : "Not added"]])}
    ${button(SITE + "/settings/profile", "Complete my profile")}
    ${secondary(profileUrl(d, d.username), "Preview my profile")}
    ${noteText("A complete profile gets more views, followers and replies.")}`,
  text: ["Your profile helps people recognise you and connect with you.", "Add a profile photo, a short bio and your interests."],
  action: "Complete my profile",
  url: SITE + "/settings/profile"
}));
add(5, "onboarding", "username_confirmed", "Username confirmation", (d) => `@${d.username || "username"} is your ALIX username`, (d) => mail(d, {
  badge: "Username",
  category: "onboarding",
  preheader: "Your chosen username is confirmed.",
  inner: `${eyebrow("Username confirmed")}
    ${h1(`@${esc(d.username || "username")} is yours`)}
    ${p(`Hi ${esc(first(d.name) || "there")}, your username on ALIX is confirmed. People can find you with this name and your profile link.`)}
    ${panel(`<div style="font-family:${FONT};font-size:22px;line-height:28px;font-weight:750;color:${C.blue}">@${esc(d.username || "username")}</div>
      <div style="font-family:${FONT};font-size:12.5px;line-height:19px;color:${C.muted};padding-top:4px;word-break:break-all">${esc(profileUrl(d, d.username))}</div>`, { title: "Your username" })}
    ${button(profileUrl(d, d.username), "View my profile")}
    ${noteText("Usernames are unique on ALIX. Choose carefully before you share your profile link widely.")}`,
  text: [`Your username @${d.username || "username"} is confirmed.`, `Profile link: ${profileUrl(d, d.username)}`],
  action: "View my profile",
  url: profileUrl(d, d.username)
}));
add(6, "onboarding", "account_activated", "Account activation", () => "Your ALIX account is active", (d) => mail(d, {
  badge: "Activated",
  category: "onboarding",
  preheader: "Your account is now active and ready to use.",
  inner: `${heroMark({ label: "Account activated", tone: "green" })}
    ${h1("Your account is now active", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account has been activated. You can sign in, post, chat and join the community.`, { center: true })}
    ${buttonRow(SITE, "Open ALIX", true)}
    ${noteText("If you did not activate this account, contact support right away.")}`,
  text: ["Your ALIX account is now active. You can sign in, post, chat and join the community."],
  action: "Open ALIX",
  url: SITE
}));
add(7, "onboarding", "account_approved", "Account approval", () => "Your ALIX account has been approved", (d) => mail(d, {
  badge: "Approved",
  category: "onboarding",
  preheader: "Good news \u2014 your account is approved.",
  inner: `${heroMark({ label: "You are approved", tone: "green" })}
    ${h1("Your account has been approved", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, our team has reviewed your account and approved it. Welcome to the community.`, { center: true })}
    ${detailsPanel("Approval summary", [["Account", d.username ? "@" + d.username : d.email || ""], ["Approved on", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Status", "Active"]])}
    ${buttonRow(SITE, "Start exploring", true)}
    ${noteText("Follow the community guidelines to keep ALIX a friendly place for everyone.")}`,
  text: ["Your ALIX account has been approved. Welcome to the community."],
  action: "Start exploring",
  url: SITE
}));
add(8, "security", "password_reset", "Password reset request", () => "Reset your ALIX password", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Your password reset link expires in one hour.",
  inner: `${eyebrow("Account security")}
    ${h1("Reset your password")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we received a request to reset the password for your ALIX account. Choose a new password with the button below.`)}
    ${button(d.link || SITE + "/reset-password", "Choose a new password")}
    ${fallbackLink(d.link || SITE + "/reset-password", d)}
    ${panel(`<strong style="color:${C.amber}">This link works once and expires in ${esc(d.expiresIn || "one hour")}.</strong><br />If you did not ask for this, ignore this email. Your password will not change.`, { tone: "warn" })}`,
  text: [`Use this link within ${d.expiresIn || "one hour"} to reset your password.`, "If you did not request this, ignore this email. Your password will not change."],
  action: "Choose a new password",
  url: d.link
}));
add(9, "security", "password_changed", "Password successfully changed", () => "Your ALIX password was changed", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Your password was changed successfully.",
  inner: `${h1("Your password was changed")}
    ${p(`Hi ${esc(first(d.name) || "there")}, the password for your ALIX account was changed. You can now sign in with your new password.`)}
    ${detailsPanel("Change details", [["Time", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)], ["Device", d.device || ""], ["Location", d.location || ""], ["IP address", d.ip || ""]])}
    ${panel(`<strong style="color:${C.red}">Did not make this change?</strong><br />Reset your password now and contact support at alix@alphaandomegacollege.org.`, { tone: "red" })}
    ${button(SITE + "/forgot-password", "Secure my account")}`,
  text: ["Your ALIX password was changed.", `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`, `Device: ${d.device || "Unknown"}`, `Location: ${d.location || "Unknown"}`, "If this was not you, reset your password and contact support."],
  action: "Secure my account",
  url: SITE + "/forgot-password"
}));
add(10, "security", "new_device_login", "New device login alert", () => "New login to your ALIX account", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "A new device just signed in to your account.",
  inner: `${eyebrow("New sign-in")}
    ${h1("New device signed in")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we noticed a sign-in to your ALIX account from a device we have not seen before.`)}
    ${detailsPanel("Sign-in details", [["Device", d.device || "Unknown device"], ["Browser", d.browser || ""], ["Location", d.location || "Unknown"], ["Time", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)], ["IP address", d.ip || ""]])}
    ${button(SITE + "/settings/security", "Review active sessions")}
    ${secondary(SITE + "/forgot-password", "This was not me \u2014 secure my account")}
    ${noteText("If this was you, no action is needed.")}`,
  text: ["A new device signed in to your ALIX account.", `Device: ${d.device || "Unknown"}`, `Location: ${d.location || "Unknown"}`, `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`, "If this was not you, reset your password and review active sessions."],
  action: "Review active sessions",
  url: SITE + "/settings/security"
}));
add(11, "security", "new_location_login", "New location login alert", () => "New location sign-in on ALIX", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Your account was accessed from a new location.",
  inner: `${eyebrow("New location")}
    ${h1("New location sign-in")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account was accessed from a location we do not usually see.`)}
    ${detailsPanel("Location details", [["Location", d.location || "Unknown"], ["Approximate area", d.area || ""], ["Device", d.device || ""], ["Time", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)]])}
    ${button(SITE + "/settings/security", "Check account activity")}
    ${secondary(SITE + "/forgot-password", "This was not me")}
    ${noteText("Location is estimated from your network address and may not be exact.")}`,
  text: ["Your ALIX account was accessed from a new location.", `Location: ${d.location || "Unknown"}`, `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`, "If this was not you, reset your password and check account activity."],
  action: "Check account activity",
  url: SITE + "/settings/security"
}));
add(12, "security", "suspicious_login", "Suspicious login attempt", () => "We blocked a suspicious sign-in attempt", (d) => mail(d, {
  badge: "Security alert",
  category: "security",
  preheader: "We stopped a sign-in attempt that looked unusual.",
  inner: `${eyebrow("Security alert")}
    ${h1("We blocked a suspicious sign-in")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we stopped a sign-in attempt to your ALIX account because it looked unusual. Your account is still secure.`)}
    ${detailsPanel("Attempt details", [["Time", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)], ["Location", d.location || "Unknown"], ["Device", d.device || "Unknown"], ["Reason", d.reason || "Unusual sign-in pattern"], ["IP address", d.ip || ""]])}
    ${button(SITE + "/settings/security", "Secure my account")}
    ${secondary(SITE + "/settings/security", "It was me \u2014 review my security")}
    ${noteText("Turning on two-factor authentication gives your account an extra layer of protection.")}`,
  text: ["We blocked a suspicious sign-in attempt to your ALIX account.", "Your account is still secure.", `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`, `Location: ${d.location || "Unknown"}`, "Review your security settings to protect your account further."],
  action: "Secure my account",
  url: SITE + "/settings/security"
}));
add(13, "security", "email_change_confirm", "Email address change confirmation", () => "Confirm your new ALIX email address", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Confirm the change to your ALIX account email.",
  inner: `${eyebrow("Email change")}
    ${h1("Confirm your new email")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we received a request to change the email address on your ALIX account.`)}
    ${detailsPanel("Requested change", [["Current email", d.oldEmail || ""], ["New email", d.newEmail || d.email || ""], ["Requested", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)]])}
    ${button(d.link || SITE + "/verify-email", "Confirm new email")}
    ${fallbackLink(d.link || SITE + "/verify-email", d)}
    ${panel(`This link expires in ${esc(d.expiresIn || "24 hours")}. Until you confirm, your account email will not change. If you did not ask for this, ignore this email.`, { tone: "warn" })}`,
  text: [`We received a request to change your ALIX email from ${d.oldEmail || "your old email"} to ${d.newEmail || d.email || "your new email"}.`, `Confirm within ${d.expiresIn || "24 hours"}.`, "If you did not request this, ignore this email."],
  action: "Confirm new email",
  url: d.link
}));
add(14, "security", "two_factor_code", "Two-factor authentication verification", () => "Your ALIX verification code", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Use this code to finish signing in to ALIX.",
  inner: `${eyebrow("Two-factor verification")}
    ${h1("Your verification code")}
    ${p(`Hi ${esc(first(d.name) || "there")}, use the code below to finish signing in. Do not share it with anyone.`)}
    ${codeBox(d.code || "000000", d, `This code expires in ${d.expiresIn || "10 minutes"}.`)}
    ${noteText("ALIX will never ask you for this code by email, phone or chat. If you did not try to sign in, change your password.")}`,
  text: [`Your ALIX verification code is ${d.code || "000000"}.`, `It expires in ${d.expiresIn || "10 minutes"}. Do not share it with anyone.`, "If you did not try to sign in, change your password."]
}));
add(15, "security", "security_settings_updated", "Security settings updated", () => "Your ALIX security settings were updated", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "A security setting on your account changed.",
  inner: `${eyebrow("Security settings")}
    ${h1("Your security settings changed")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX security settings were updated.`)}
    ${detailsPanel("What changed", [["Setting", d.setting || "Security setting"], ["New value", d.value || "Updated"], ["Changed on", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)], ["Device", d.device || ""]])}
    ${button(SITE + "/settings/security", "Review security settings")}
    ${noteText(`If you did not make this change, secure your account and contact support at alix@alphaandomegacollege.org.`)}`,
  text: ["Your ALIX security settings were updated.", `Setting: ${d.setting || "Security setting"}`, `New value: ${d.value || "Updated"}`, "If you did not make this change, contact support."],
  action: "Review security settings",
  url: SITE + "/settings/security"
}));
add(16, "security", "account_recovery", "Account recovery confirmation", () => "Your ALIX account has been recovered", (d) => mail(d, {
  badge: "Security",
  category: "security",
  preheader: "Account recovery is complete. You can sign in again.",
  inner: `${heroMark({ label: "Recovery complete", tone: "green" })}
    ${h1("Your account is recovered", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account recovery is complete. You can sign in with your new password now.`, { center: true })}
    ${detailsPanel("Recovery summary", [["Account", d.username ? "@" + d.username : d.email || ""], ["Completed", fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)], ["Device", d.device || ""]])}
    ${buttonRow(SITE + "/login", "Sign in to ALIX", true)}
    ${noteText("For your safety, all other sessions were signed out.")}`,
  text: ["Your ALIX account recovery is complete. You can sign in with your new password now.", "For your safety, all other sessions were signed out."],
  action: "Sign in to ALIX",
  url: SITE + "/login"
}));
add(17, "social", "new_follower", "New follower", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} started following you on ALIX`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: `${d.actor && (d.actor.name || d.actor.username) || "Someone"} is now following you.`,
  inner: `${eyebrow("New follower")}
    ${actorRow(d.actor, `started following you${d.followersCount ? ` \xB7 now ${d.followersCount} followers` : ""}`)}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} started following you`)}
    ${p("Take a look at their profile and follow back if you like what they share.")}
    ${button(profileUrl(d, d.actor && d.actor.username), "View profile")}
    ${secondary(profileUrl(d, d.actor && d.actor.username), "Follow back")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} started following you on ALIX.`, `Profile: ${profileUrl(d, d.actor && d.actor.username)}`],
  action: "View profile",
  url: profileUrl(d, d.actor && d.actor.username)
}));
add(18, "social", "post_like", "Someone liked your post", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} liked your post`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: `${d.actor && (d.actor.name || d.actor.username) || "Someone"} liked your post.`,
  inner: `${eyebrow("New like")}
    ${actorRow(d.actor, d.likesCount !== void 0 ? `liked your post \xB7 ${d.likesCount} likes` : "liked your post")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} liked your post`)}
    ${postPreview(d, { person: d.owner || d, text: d.post && d.post.text, imageUrl: d.post && d.post.imageUrl, meta: d.post && d.post.meta })}
    ${button(d.post && d.post.url || SITE, "View post")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} liked your post.`, d.post && d.post.text ? `Post: ${d.post.text}` : null],
  action: "View post",
  url: d.post && d.post.url
}));
add(19, "social", "post_comment", "Someone commented on your post", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} commented on your post`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: `${d.actor && (d.actor.name || d.actor.username) || "Someone"} left a comment.`,
  inner: `${eyebrow("New comment")}
    ${actorRow(d.actor, "commented on your post")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} commented on your post`)}
    ${quoteCard({ label: "Comment", text: d.comment || d.post && d.post.comment || "", meta: d.post && d.post.text ? `On your post: ${esc(d.post.text.slice(0, 90))}` : "" })}
    ${button(d.post && d.post.url || SITE, "Reply to comment")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} commented on your post.`, `Comment: ${d.comment || ""}`],
  action: "Reply to comment",
  url: d.post && d.post.url
}));
add(20, "social", "mention", "Someone mentioned you", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} mentioned you on ALIX`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: `${d.actor && (d.actor.name || d.actor.username) || "Someone"} mentioned you.`,
  inner: `${eyebrow("New mention")}
    ${actorRow(d.actor, `mentioned @${d.username || "you"}`)}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} mentioned you`)}
    ${postPreview(d, { person: d.actor, text: d.post && d.post.text || `@${d.username || "you"} look at this!`, imageUrl: d.post && d.post.imageUrl, meta: d.post && d.post.meta })}
    ${button(d.post && d.post.url || SITE, "View mention")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} mentioned you on ALIX.`, d.post && d.post.text ? `Post: ${d.post.text}` : null],
  action: "View mention",
  url: d.post && d.post.url
}));
add(21, "social", "post_share", "Someone shared your post", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} shared your post`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "Your post is reaching more people.",
  inner: `${eyebrow("Post shared")}
    ${actorRow(d.actor, "shared your post")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} shared your post`)}
    ${postPreview(d, { person: d.owner || d, text: d.post && d.post.text, imageUrl: d.post && d.post.imageUrl, meta: d.post && d.post.meta ? `${d.post.meta}${d.sharesCount ? " \xB7 " + d.sharesCount + " shares" : ""}` : "" })}
    ${button(d.post && d.post.url || SITE, "View post")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} shared your post.`],
  action: "View post",
  url: d.post && d.post.url
}));
add(22, "social", "repost", "Someone reposted your content", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} reposted your post`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "Your content was reposted to their followers.",
  inner: `${eyebrow("Reposted")}
    ${actorRow(d.actor, "reposted your content")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} reposted your post`)}
    ${postPreview(d, { person: d.owner || d, text: d.post && d.post.text, imageUrl: d.post && d.post.imageUrl, meta: d.post && d.post.meta })}
    ${button(d.post && d.post.url || SITE, "View repost")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} reposted your post.`],
  action: "View repost",
  url: d.post && d.post.url
}));
add(23, "social", "tag", "Someone tagged you", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} tagged you in a post`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "You were tagged in a post on ALIX.",
  inner: `${eyebrow("You were tagged")}
    ${actorRow(d.actor, "tagged you in a post")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} tagged you`)}
    ${postPreview(d, { person: d.actor, text: d.post && d.post.text, imageUrl: d.post && d.post.imageUrl, meta: d.post && d.post.meta })}
    ${button(d.post && d.post.url || SITE, "View post")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} tagged you in a post.`],
  action: "View post",
  url: d.post && d.post.url
}));
add(24, "social", "follow_accepted", "Someone accepted your follow request", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} accepted your follow request`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "You can now see their posts.",
  inner: `${eyebrow("Request accepted")}
    ${actorRow(d.actor, "accepted your follow request")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} accepted your request`)}
    ${p("You now follow each other. Say hello or send a message to start a conversation.")}
    ${profileCard(d.actor, { action: "View profile", href: profileUrl(d, d.actor && d.actor.username), subtitle: d.actor && d.actor.bio })}
    ${button(SITE + "/messages", "Send a message")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} accepted your follow request.`, "You can now see their posts."],
  action: "View profile",
  url: profileUrl(d, d.actor && d.actor.username)
}));
add(25, "social", "connection_request", "New friend or connection request", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} sent you a connection request`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "Someone wants to connect with you on ALIX.",
  inner: `${eyebrow("Connection request")}
    ${actorRow(d.actor, "sent you a friend request")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} wants to connect`)}
    ${p("Accept the request to share posts and start a conversation.")}
    ${button(d.acceptUrl || SITE + "/notifications", "Accept request")}
    ${secondary(profileUrl(d, d.actor && d.actor.username), "View profile")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} sent you a connection request on ALIX.`, "Accept the request to connect."],
  action: "Accept request",
  url: d.acceptUrl || SITE + "/notifications"
}));
add(26, "social", "collab_invite", "Collaborative post invitation", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} invited you to collaborate`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "You have a new collaboration invitation.",
  inner: `${eyebrow("Collaboration invitation")}
    ${actorRow(d.actor, "invited you to collaborate on a post")}
    ${h1("Collaborate on a post")}
    ${p(`<strong>${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")}</strong> wants to create a post with you. Review the idea and accept if you are happy to join.`)}
    ${quoteCard({ label: "Invitation note", text: d.note || "Would you like to collaborate on this post?", meta: d.expiresIn ? `Expires in ${d.expiresIn}` : "" })}
    ${button(d.inviteUrl || SITE + "/notifications", "Review invitation")}
    ${secondary(profileUrl(d, d.actor && d.actor.username), "View profile")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} invited you to collaborate on a post.`, d.note || ""],
  action: "Review invitation",
  url: d.inviteUrl || SITE + "/notifications"
}));
add(27, "social", "comment_reply", "Someone replied to your comment", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} replied to your comment`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "You have a new reply on ALIX.",
  inner: `${eyebrow("New reply")}
    ${actorRow(d.actor, "replied to your comment")}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} replied to you`)}
    ${d.comment ? quoteCard({ label: "Your comment", text: d.comment }) : ""}
    ${quoteCard({ label: "Reply", text: d.reply || "", meta: d.post && d.post.text ? `On: ${esc(d.post.text.slice(0, 90))}` : "" })}
    ${button(d.post && d.post.url || SITE, "View reply")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} replied to your comment.`, `Reply: ${d.reply || ""}`],
  action: "View reply",
  url: d.post && d.post.url
}));
add(28, "social", "story_interaction", "Someone interacted with your story", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} reacted to your story`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "Your story is getting attention.",
  inner: `${eyebrow("Story activity")}
    ${actorRow(d.actor, d.interaction || "reacted to your story")}
    ${h1(`Your story got a ${esc((d.interaction || "reaction").toLowerCase())}`)}
    ${d.reaction ? quoteCard({ label: "Reaction", text: d.reaction }) : ""}
    ${postPreview(d, { person: d.actor, text: d.storyText || "Story preview", imageUrl: d.storyImage, meta: d.expiresIn ? `Story available for ${d.expiresIn}` : "Story" })}
    ${button(d.storyUrl || SITE + "/stories", "View story")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} ${d.interaction || "reacted to your story"}.`, d.reaction || ""],
  action: "View story",
  url: d.storyUrl || SITE + "/stories"
}));
add(29, "social", "question_answer", "Someone answered your question", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} answered your question`, (d) => mail(d, {
  badge: "Social",
  category: "social",
  preheader: "Your question has a new answer.",
  inner: `${eyebrow("New answer")}
    ${actorRow(d.actor, "answered your question")}
    ${h1("Your question has an answer")}
    ${quoteCard({ label: "You asked", text: d.question || "" })}
    ${quoteCard({ label: "Answer", text: d.answer || "", meta: d.actor ? `\u2014 ${esc(d.actor.name || d.actor.username || "ALIX Member")}` : "" })}
    ${button(d.post && d.post.url || SITE, "View answer")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} answered your question.`, `Question: ${d.question || ""}`, `Answer: ${d.answer || ""}`],
  action: "View answer",
  url: d.post && d.post.url
}));
add(30, "social", "circles_invite", "ALIX Circles invitation", (d) => `You are invited to ${d.circle && d.circle.name || "a new ALIX Circle"}`, (d) => mail(d, {
  badge: "Circles",
  category: "social",
  preheader: "You have an invitation to join an ALIX Circle.",
  inner: `${eyebrow("ALIX Circles")}
    ${actorRow(d.actor, `invited you to ${d.circle && d.circle.name || "a Circle"}`)}
    ${h1("Join the circle")}
    ${panel(`<div style="font-family:${FONT};font-size:17px;line-height:23px;font-weight:700;color:${C.navy}">${esc(d.circle && d.circle.name || "ALIX Circle")}</div>
      <div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};padding-top:4px">${esc(d.circle && d.circle.description || "A space to share and connect with people who care about the same things.")}</div>
      ${d.circle && d.circle.members ? `<div style="font-family:${FONT};font-size:12px;line-height:18px;color:${C.greenDark};font-weight:650;padding-top:8px">${esc(String(d.circle.members))} members</div>` : ""}`, { title: "Circle details" })}
    ${button(d.inviteUrl || SITE + "/circles", "Join circle")}
    ${secondary(SITE + "/circles", "Explore ALIX Circles")}`,
  text: [`You are invited to join ${d.circle && d.circle.name || "an ALIX Circle"}.`, d.circle && d.circle.description || ""],
  action: "Join circle",
  url: d.inviteUrl || SITE + "/circles"
}));
add(31, "messaging", "new_message", "New message notification", (d) => `${d.actor && (d.actor.name || d.actor.username) || "Someone"} sent you a message`, (d) => mail(d, {
  badge: "Messages",
  category: "messaging",
  preheader: `New message from ${d.actor && (d.actor.name || d.actor.username) || "someone"}.`,
  inner: `${eyebrow("New message")}
    ${actorRow(d.actor, `messaged you${d.conversation && d.conversation.title ? " \xB7 " + d.conversation.title : ""}`)}
    ${h1(`${esc(d.actor && (d.actor.name || d.actor.username) || "Someone")} sent you a message`)}
    ${d.showPreview === false ? panel("You have a new private message. Open ALIX to read it.", { title: "Private message" }) : messagePreview(d, { label: "Message", text: d.message || "" })}
    ${button(d.conversation && d.conversation.url || SITE + "/messages", "Open chat")}
    ${noteText("For privacy, message previews can be turned off in notification settings.")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} sent you a message on ALIX.`, d.showPreview === false ? "Open ALIX to read it." : `Message: ${d.message || ""}`],
  action: "Open chat",
  url: d.conversation && d.conversation.url || SITE + "/messages"
}));
add(32, "messaging", "missed_voice_call", "Missed voice call", (d) => `Missed voice call from ${d.actor && (d.actor.name || d.actor.username) || "someone"}`, (d) => mail(d, {
  badge: "Missed call",
  category: "messaging",
  preheader: `You missed a voice call from ${d.actor && (d.actor.name || d.actor.username) || "someone"}.`,
  inner: `${eyebrow("Missed voice call")}
    ${actorRow(d.actor, `called you${d.time ? " \xB7 " + fmtTime(d.time, d) : ""}`)}
    ${h1("You missed a voice call")}
    ${callPanel({ video: false, title: `Missed voice call from ${d.actor && (d.actor.name || d.actor.username) || "Someone"}`, detail: `${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}${d.duration ? " \xB7 Rang for " + d.duration : ""}` })}
    ${button(d.callUrl || SITE + "/calls", "Call back")}
    ${secondary(profileUrl(d, d.actor && d.actor.username), "View profile")}`,
  text: [`You missed a voice call from ${d.actor && (d.actor.name || d.actor.username) || "Someone"}.`, `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`],
  action: "Call back",
  url: d.callUrl || SITE + "/calls"
}));
add(33, "messaging", "missed_video_call", "Missed video call", (d) => `Missed video call from ${d.actor && (d.actor.name || d.actor.username) || "someone"}`, (d) => mail(d, {
  badge: "Missed call",
  category: "messaging",
  preheader: `You missed a video call from ${d.actor && (d.actor.name || d.actor.username) || "someone"}.`,
  inner: `${eyebrow("Missed video call")}
    ${actorRow(d.actor, `tried to video call you${d.time ? " \xB7 " + fmtTime(d.time, d) : ""}`)}
    ${h1("You missed a video call")}
    ${callPanel({ video: true, title: `Missed video call from ${d.actor && (d.actor.name || d.actor.username) || "Someone"}`, detail: `${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}${d.duration ? " \xB7 Rang for " + d.duration : ""}` })}
    ${button(d.callUrl || SITE + "/calls", "Call back")}
    ${secondary(profileUrl(d, d.actor && d.actor.username), "View profile")}`,
  text: [`You missed a video call from ${d.actor && (d.actor.name || d.actor.username) || "Someone"}.`, `Time: ${fmtTime(d.time || d.date || /* @__PURE__ */ new Date(), d)}`],
  action: "Call back",
  url: d.callUrl || SITE + "/calls"
}));
add(34, "messaging", "group_invite", "Group conversation invitation", (d) => `You were added to ${d.group && d.group.name || "a group conversation"}`, (d) => mail(d, {
  badge: "Messages",
  category: "messaging",
  preheader: "You have been added to a group conversation.",
  inner: `${eyebrow("Group conversation")}
    ${actorRow(d.actor, `added you to ${d.group && d.group.name || "a group chat"}`)}
    ${h1("You are in the group")}
    ${detailsPanel("Group details", [["Group", d.group && d.group.name || "Group chat"], ["Members", d.group && d.group.members != null ? String(d.group.members) : ""], ["Added by", d.actor && (d.actor.name || d.actor.username) || ""]])}
    ${p("Open the conversation to say hello and see what you missed.")}
    ${button(d.group && d.group.url || SITE + "/messages", "Open conversation")}`,
  text: [`${d.actor && (d.actor.name || d.actor.username) || "Someone"} added you to ${d.group && d.group.name || "a group conversation"}.`],
  action: "Open conversation",
  url: d.group && d.group.url || SITE + "/messages"
}));
add(35, "messaging", "added_to_circle", "Added to an ALIX Circle", (d) => `You were added to ${d.circle && d.circle.name || "an ALIX Circle"}`, (d) => mail(d, {
  badge: "Circles",
  category: "messaging",
  preheader: "You are now part of an ALIX Circle.",
  inner: `${eyebrow("Added to a Circle")}
    ${actorRow(d.actor, `added you to ${d.circle && d.circle.name || "a Circle"}`)}
    ${h1(`Welcome to ${esc(d.circle && d.circle.name || "the Circle")}`)}
    ${panel(`${esc(d.circle && d.circle.description || "A space to share and connect with your circle.")}${d.circle && d.circle.members ? `<div style="font-family:${FONT};font-size:12px;line-height:18px;color:${C.greenDark};font-weight:650;padding-top:8px">${esc(String(d.circle.members))} members</div>` : ""}`, { title: "Circle details" })}
    ${button(d.circle && d.circle.url || SITE + "/circles", "Open Circle")}
    ${noteText("You can leave a Circle at any time from its settings.")}`,
  text: [`You were added to ${d.circle && d.circle.name || "an ALIX Circle"}.`],
  action: "Open Circle",
  url: d.circle && d.circle.url || SITE + "/circles"
}));
add(36, "messaging", "group_announcement", "Group announcement", (d) => `Announcement in ${d.group && d.group.name || "your group"}`, (d) => mail(d, {
  badge: "Announcement",
  category: "messaging",
  preheader: `New announcement from ${d.actor && (d.actor.name || d.actor.username) || "your group"}.`,
  inner: `${eyebrow("Group announcement")}
    ${actorRow(d.actor, `posted an announcement in ${d.group && d.group.name || "your group"}`)}
    ${h1("A new announcement")}
    ${quoteCard({ label: d.group && d.group.name || "Announcement", text: d.message || d.announcement || "", meta: d.time ? fmtTime(d.time, d) : "" })}
    ${button(d.group && d.group.url || SITE + "/messages", "Open group")}`,
  text: [`Announcement in ${d.group && d.group.name || "your group"}:`, d.message || d.announcement || ""],
  action: "Open group",
  url: d.group && d.group.url || SITE + "/messages"
}));
add(37, "messaging", "important_conversation", "Important conversation notification", (d) => `Important message from ${d.actor && (d.actor.name || d.actor.username) || "someone"}`, (d) => mail(d, {
  badge: "Important",
  category: "messaging",
  preheader: "A conversation needs your attention.",
  inner: `${eyebrow("Needs your attention")}
    ${actorRow(d.actor, `marked this conversation as important${d.conversation && d.conversation.title ? " \xB7 " + d.conversation.title : ""}`)}
    ${h1("An important message is waiting")}
    ${messagePreview(d, { label: "Important message", text: d.message || "" })}
    ${button(d.conversation && d.conversation.url || SITE + "/messages", "Open conversation")}
    ${noteText("You receive this because this conversation is marked important.")}`,
  text: [`Important message from ${d.actor && (d.actor.name || d.actor.username) || "Someone"}:`, d.message || ""],
  action: "Open conversation",
  url: d.conversation && d.conversation.url || SITE + "/messages"
}));
add(38, "platform", "announcement", "ALIX announcements", (d) => d.title || "An announcement from ALIX", (d) => mail(d, {
  badge: "Announcement",
  category: "platform",
  preheader: d.preheader || "News from the ALIX team.",
  inner: `${eyebrow("From the ALIX team")}
    ${h1(esc(d.title || "An update from ALIX"))}
    ${p(`Hi ${esc(first(d.name) || "there")},`)}
    ${(d.paragraphs || [d.body || ""]).map((x) => p(esc(x))).join("")}
    ${d.highlights && d.highlights.length ? listItems(d.highlights) : ""}
    ${d.link ? button(d.link, d.ctaLabel || "Read announcement") : ""}`,
  text: [d.title || "", ...d.paragraphs || [d.body || ""]],
  action: d.ctaLabel || "Read announcement",
  url: d.link || SITE
}));
add(39, "platform", "feature_update", "New features introduced", (d) => `New on ALIX: ${d.title || "features you will love"}`, (d) => mail(d, {
  badge: "New features",
  category: "platform",
  preheader: d.title || "Fresh features are now live on ALIX.",
  inner: `${heroMark({ label: "Now live" })}
    ${h1(esc(d.title || "New features on ALIX"))}
    ${p(`Hi ${esc(first(d.name) || "there")}, we have been building. Here is what is new and ready to use.`)}
    ${listItems((d.features || []).map((f) => [f.title, f.description]))}
    ${button(d.link || SITE, d.ctaLabel || "Try it now")}`,
  text: [d.title || "New features on ALIX", ...(d.features || []).map((f) => `\u2022 ${f.title}: ${f.description}`)],
  action: d.ctaLabel || "Try it now",
  url: d.link || SITE
}));
add(40, "platform", "guidelines_update", "Community guidelines updates", () => "An update to the ALIX Community Guidelines", (d) => mail(d, {
  badge: "Community",
  category: "platform",
  preheader: "We are updating our Community Guidelines.",
  inner: `${eyebrow("Community guidelines")}
    ${h1("Our Community Guidelines are changing")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we are updating the ALIX Community Guidelines. These rules help keep ALIX helpful, safe and welcoming.`)}
    ${d.effectiveDate ? detailsPanel("Effective date", [["Effective from", fmt(d.effectiveDate, d)]]) : ""}
    ${d.changes && d.changes.length ? listItems(d.changes.map((c) => [c.title, c.description])) : ""}
    ${button(d.link || SITE + "/terms", "Read the guidelines")}
    ${noteText("By continuing to use ALIX after the effective date, you agree to the updated guidelines.")}`,
  text: ["We are updating the ALIX Community Guidelines.", ...(d.changes || []).map((c) => `\u2022 ${c.title}: ${c.description}`)],
  action: "Read the guidelines",
  url: d.link || SITE + "/terms"
}));
add(41, "platform", "account_verified", "Account verification confirmation", () => "You\u2019re verified on ALIX", (d) => mail(d, {
  badge: "Verified",
  category: "platform",
  preheader: "Your ALIX account now has a verified badge.",
  inner: `${heroMark({ label: "Verified account", tone: "green" })}
    ${h1("You\u2019re verified on ALIX", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, good news: <strong style="color:${C.navy}">your account is verified</strong>. A verification badge now appears next to your name on your profile, posts, reels, comments and messages.`, { center: true })}
    ${detailsPanel("Verification", [["Account", d.username ? "@" + d.username : ""], ["Verified on", fmt(d.date || /* @__PURE__ */ new Date(), d)]], { mt: 0 })}
    ${buttonRow(profileUrl(d, d.username), "View your profile", true)}`,
  text: ["Your ALIX account is now verified. The badge appears next to your name across the app.", `Profile: ${profileUrl(d, d.username)}`],
  action: "View your profile",
  url: profileUrl(d, d.username)
}));
add(42, "platform", "maintenance_notice", "Important platform maintenance notices", (d) => `Scheduled maintenance: ${d.title || "ALIX service window"}`, (d) => mail(d, {
  badge: "Service notice",
  category: "platform",
  preheader: "ALIX will be briefly unavailable for scheduled maintenance.",
  inner: `${eyebrow("Scheduled maintenance")}
    ${h1(esc(d.title || "Planned maintenance"))}
    ${p(`Hi ${esc(first(d.name) || "there")}, we will carry out scheduled maintenance to keep ALIX fast and reliable.`)}
    ${detailsPanel("Maintenance window", [["Starts", fmtTime(d.start || d.date || /* @__PURE__ */ new Date(), d)], ["Ends", d.end ? fmtTime(d.end, d) : ""], ["Duration", d.duration || ""], ["Affected services", d.affected || "Some features may be unavailable"]])}
    ${d.body ? p(esc(d.body)) : ""}
    ${button(d.link || SITE + "/support", "View service status")}
    ${noteText("No action is needed. We will be back as soon as possible.")}`,
  text: [`Scheduled maintenance: ${d.title || "ALIX service window"}`, `Starts: ${fmtTime(d.start || d.date || /* @__PURE__ */ new Date(), d)}`, d.end ? `Ends: ${fmtTime(d.end, d)}` : null, `Affected: ${d.affected || "Some features may be unavailable"}`],
  action: "View service status",
  url: d.link || SITE + "/support"
}));
add(43, "platform", "community_event", "ALIX community events", (d) => `You\u2019re invited: ${d.title || "an ALIX community event"}`, (d) => mail(d, {
  badge: "Community event",
  category: "platform",
  preheader: d.title || "A new ALIX community event is open.",
  inner: `${eyebrow("Community event")}
    ${h1(esc(d.title || "An ALIX community event"))}
    ${p(`Hi ${esc(first(d.name) || "there")}, ${esc(d.description || "Join the ALIX community for a live event.")}`)}
    ${detailsPanel("Event details", [["Date", fmt(d.start || d.date || /* @__PURE__ */ new Date(), d)], ["Time", fmtTime(d.start || d.date || /* @__PURE__ */ new Date(), d)], ["Where", d.location || "Online on ALIX"], ["Host", d.host || "ALIX Team"]])}
    ${button(d.link || SITE + "/notifications", d.ctaLabel || "Reserve your spot")}
    ${noteText("Places may be limited. Reserve early to make sure you do not miss it.")}`,
  text: [d.title || "ALIX community event", d.description || "", `Date: ${fmt(d.start || d.date || /* @__PURE__ */ new Date(), d)}`, `Where: ${d.location || "Online on ALIX"}`],
  action: d.ctaLabel || "Reserve your spot",
  url: d.link || SITE + "/notifications"
}));
add(44, "platform", "referral_update", "Referral programme updates", () => "An update to the ALIX referral programme", (d) => mail(d, {
  badge: "Referrals",
  category: "platform",
  preheader: "New referral rewards and programme details.",
  inner: `${eyebrow("Referral programme")}
    ${h1("The referral programme is growing")}
    ${p(`Hi ${esc(first(d.name) || "there")}, here is what is new in the ALIX referral programme.`)}
    ${d.stats ? statGrid(d.stats) : ""}
    ${listItems((d.changes || []).map((c) => [c.title, c.description]))}
    ${d.referralCode ? detailsPanel("Your referral code", [["Code", d.referralCode], ["Link", d.referralLink || SITE + "/join?ref=" + d.referralCode]]) : ""}
    ${button(d.link || SITE + "/referrals", d.ctaLabel || "View referral programme")}`,
  text: ["An update to the ALIX referral programme.", ...(d.changes || []).map((c) => `\u2022 ${c.title}: ${c.description}`), d.referralCode ? `Your code: ${d.referralCode}` : null],
  action: d.ctaLabel || "View referral programme",
  url: d.link || SITE + "/referrals"
}));
add(45, "platform", "referral_reward", "Referral reward confirmation", (d) => `You earned a referral reward${d.reward ? ": " + d.reward : ""}`, (d) => mail(d, {
  badge: "Reward",
  category: "platform",
  preheader: "A referral reward has been added to your account.",
  inner: `${heroMark({ label: "Reward unlocked", tone: "green" })}
    ${h1("You earned a referral reward", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, thank you for sharing ALIX. Your referral ${d.referredName ? `(${esc(d.referredName)}) ` : ""}joined, and your reward is confirmed.`, { center: true })}
    ${panel(`<div style="font-family:${FONT};font-size:28px;line-height:34px;font-weight:750;color:${C.greenDark};text-align:center">${esc(d.reward || "Reward confirmed")}</div>
      ${d.detail ? `<div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};text-align:center;padding-top:4px">${esc(d.detail)}</div>` : ""}`, { title: "Your reward", tone: "green", pad: "18px 18px" })}
    ${detailsPanel("Referral details", [["Referred member", d.referredName || ""], ["Joined", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Status", "Reward confirmed"]])}
    ${button(d.link || SITE + "/referrals", "View rewards")}`,
  text: [`You earned a referral reward: ${d.reward || "confirmed"}.`, d.referredName ? `Referred member: ${d.referredName}` : null],
  action: "View rewards",
  url: d.link || SITE + "/referrals"
}));
add(46, "platform", "wrapped", "ALIX Wrapped notifications", (d) => `Your ALIX Wrapped ${d.year || YEAR} is ready`, (d) => mail(d, {
  badge: "ALIX Wrapped",
  category: "platform",
  preheader: "Look back at your year on ALIX.",
  inner: `${heroMark({ label: `ALIX Wrapped ${d.year || YEAR}` })}
    ${h1(`Your ALIX Wrapped ${esc(String(d.year || YEAR))} is here`, true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, take a look back at the moments, people and posts that shaped your year on ALIX.`, { center: true })}
    ${statGrid(d.stats || [["Posts", "0"], ["Followers", "0"], ["Likes", "0"], ["Comments", "0"]])}
    ${d.highlight ? quoteCard({ label: "Your highlight", text: d.highlight }) : ""}
    ${buttonRow(d.link || SITE + "/wrapped", "See my Wrapped", true)}`,
  text: [`Your ALIX Wrapped ${d.year || YEAR} is ready.`, ...(d.stats || []).map((s) => `${s[0]}: ${s[1]}`)],
  action: "See my Wrapped",
  url: d.link || SITE + "/wrapped"
}));
add(47, "account", "account_deactivated", "Account deactivation confirmation", () => "Your ALIX account is deactivated", (d) => mail(d, {
  badge: "Account",
  category: "account",
  preheader: "Your account has been deactivated.",
  inner: `${eyebrow("Account deactivated")}
    ${h1("Your account is deactivated")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account has been deactivated as you requested. Your profile is hidden and you will not receive notifications.`)}
    ${detailsPanel("Deactivation details", [["Account", d.username ? "@" + d.username : d.email || ""], ["Deactivated on", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Reactivate before", d.reactivateBy ? fmt(d.reactivateBy, d) : ""]])}
    ${button(SITE + "/login", "Reactivate my account")}
    ${noteText("Sign in at any time before the date above to restore your account.")}`,
  text: ["Your ALIX account has been deactivated. Your profile is hidden and you will not receive notifications.", d.reactivateBy ? `Reactivate before ${fmt(d.reactivateBy, d)} by signing in.` : "Sign in at any time to restore your account."],
  action: "Reactivate my account",
  url: SITE + "/login"
}));
add(48, "account", "account_deletion_request", "Account deletion request", () => "We received your request to delete your ALIX account", (d) => mail(d, {
  badge: "Account",
  category: "account",
  preheader: "Your deletion request is open. You can still cancel it.",
  inner: `${eyebrow("Deletion requested")}
    ${h1("Your deletion request is open")}
    ${p(`Hi ${esc(first(d.name) || "there")}, we received your request to delete your ALIX account. Nothing is deleted yet.`)}
    ${detailsPanel("Request details", [["Requested on", fmt(d.requestedAt || d.date || /* @__PURE__ */ new Date(), d)], ["Reference", d.reference || ""], ["Account", d.username ? "@" + d.username : d.email || ""]])}
    ${panel(`Your account will be deleted after the grace period${d.gracePeriod ? ` of ${esc(d.gracePeriod)}` : ""}. Sign in before then to cancel the request.`, { tone: "warn" })}
    ${button(SITE + "/login", "Cancel deletion and sign in")}
    ${secondary(SITE + "/settings", "Manage my account")}`,
  text: ["We received your request to delete your ALIX account. Nothing is deleted yet.", d.gracePeriod ? `Grace period: ${d.gracePeriod}. Sign in before it ends to cancel.` : "Sign in to cancel the request."],
  action: "Cancel deletion and sign in",
  url: SITE + "/login"
}));
add(49, "account", "account_deletion_confirmed", "Account deletion confirmation", () => "Your ALIX account has been deleted", (d) => mail(d, {
  badge: "Account",
  category: "account",
  preheader: "Your account and personal data have been deleted.",
  inner: `${eyebrow("Account deleted")}
    ${h1("Your account has been deleted")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account has been deleted as requested. Your profile, posts and personal data have been removed.`)}
    ${detailsPanel("Deletion summary", [["Account", d.username ? "@" + d.username : d.email || ""], ["Deleted on", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Reference", d.reference || ""]])}
    ${panel("Some records, such as security and legal logs, may be kept for a limited time where the law requires it.")}
    ${secondary(SITE, "Visit ALIX")}
    ${noteText("Thank you for being part of the community. You are welcome back any time.")}`,
  text: ["Your ALIX account has been deleted. Your profile, posts and personal data have been removed.", `Deleted on: ${fmt(d.date || /* @__PURE__ */ new Date(), d)}`]
}));
add(50, "account", "data_export_ready", "Data export ready", () => "Your ALIX data export is ready", (d) => mail(d, {
  badge: "Data export",
  category: "account",
  preheader: "Your download link is ready. It expires soon.",
  inner: `${eyebrow("Your data")}
    ${h1("Your data export is ready")}
    ${p(`Hi ${esc(first(d.name) || "there")}, the export of your ALIX account data is ready to download.`)}
    ${detailsPanel("Export details", [["Requested on", fmt(d.requestedAt || d.date || /* @__PURE__ */ new Date(), d)], ["Expires", d.expiresAt ? fmt(d.expiresAt, d) : d.expiresIn || "in 7 days"], ["Format", d.format || "ZIP archive"]])}
    ${button(d.link || SITE + "/settings", "Download my data")}
    ${fallbackLink(d.link || SITE + "/settings", d)}
    ${noteText("This link is private and works for a limited time. Keep the file safe.")}`,
  text: ["Your ALIX data export is ready to download.", d.expiresAt ? `Expires: ${fmt(d.expiresAt, d)}` : null, "Keep the download link and file safe."],
  action: "Download my data",
  url: d.link || SITE + "/settings"
}));
add(51, "account", "appeal_received", "Appeal received", () => "We received your ALIX appeal", (d) => mail(d, {
  badge: "Appeal",
  category: "account",
  preheader: "Our team has your appeal and will review it.",
  inner: `${eyebrow("Appeal received")}
    ${h1("We received your appeal")}
    ${p(`Hi ${esc(first(d.name) || "there")}, thank you for contacting us. Our team has received your appeal and will review it carefully.`)}
    ${detailsPanel("Appeal details", [["Reference", d.reference || ""], ["Submitted", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Account", d.username ? "@" + d.username : d.email || ""], ["Expected response", d.responseTime || "within 7 days"]])}
    ${d.reason ? quoteCard({ label: "Your note", text: d.reason }) : ""}
    ${button(d.link || SITE + "/support", "Track my appeal")}
    ${noteText("You do not need to send the appeal again. We will email you with the outcome.")}`,
  text: ["We received your ALIX appeal. Our team will review it carefully.", d.reference ? `Reference: ${d.reference}` : null],
  action: "Track my appeal",
  url: d.link || SITE + "/support"
}));
add(52, "account", "account_restricted", "Account restriction notification", (d) => `Your ALIX account has been restricted${d.reason ? ": " + d.reason : ""}`, (d) => mail(d, {
  badge: "Account notice",
  category: "account",
  preheader: "A restriction has been placed on your account.",
  inner: `${eyebrow("Account restriction")}
    ${h1("Your account has been restricted")}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account has been restricted because of a breach of our Community Guidelines.`)}
    ${detailsPanel("Restriction details", [["Reason", d.reason || "Community Guidelines"], ["Restriction", d.restriction || "Posting limited"], ["Duration", d.duration || "Temporary"], ["Reference", d.reference || ""], ["Applied on", fmt(d.date || /* @__PURE__ */ new Date(), d)]])}
    ${panel(`<strong style="color:${C.red}">What this means</strong><br />${esc(d.impact || "Some features on your account are limited while the restriction is active.")}`, { tone: "red" })}
    ${button(d.appealUrl || SITE + "/support", "Appeal this decision")}
    ${secondary(SITE + "/privacy", "Read Community Guidelines")}`,
  text: ["Your ALIX account has been restricted.", `Reason: ${d.reason || "Community Guidelines"}`, `Restriction: ${d.restriction || "Posting limited"}`, d.impact || "Some features are limited while the restriction is active."],
  action: "Appeal this decision",
  url: d.appealUrl || SITE + "/support"
}));
add(53, "account", "account_reinstated", "Account reinstatement confirmation", () => "Your ALIX account has been restored", (d) => mail(d, {
  badge: "Account",
  category: "account",
  preheader: "Good news \u2014 your account is active again.",
  inner: `${heroMark({ label: "Account restored", tone: "green" })}
    ${h1("Your account is restored", true)}
    ${p(`Hi ${esc(first(d.name) || "there")}, your ALIX account has been reinstated. Your profile is visible and all features are available again.`, { center: true })}
    ${detailsPanel("Reinstatement details", [["Account", d.username ? "@" + d.username : d.email || ""], ["Restored on", fmt(d.date || /* @__PURE__ */ new Date(), d)], ["Status", "Active"]], { mt: 0 })}
    ${buttonRow(SITE, "Open ALIX", true)}
    ${noteText("Welcome back. Please follow the Community Guidelines to keep your account in good standing.")}`,
  text: ["Your ALIX account has been reinstated. All features are available again."],
  action: "Open ALIX",
  url: SITE
}));
var digestLink = (d) => d.unsubscribeUrl || SITE + "/unsubscribe";
add(54, "marketing", "weekly_digest", "Weekly ALIX digest", (d) => `Your weekly ALIX digest${d.weekOf ? " \xB7 " + d.weekOf : ""}`, (d) => mail(d, {
  badge: "Weekly digest",
  category: "marketing",
  marketing: true,
  preheader: "The people, posts and conversations you may have missed this week.",
  unsubscribeUrl: digestLink(d),
  inner: `${eyebrow(`Week of ${esc(d.weekOf || fmt(d.date, d))}`)}
    ${h1("Your weekly digest")}
    ${p(`Hi ${esc(first(d.name) || "there")}, here is a short look at what is happening in your community this week.`)}
    ${d.stats ? statGrid(d.stats) : ""}
    ${d.highlights && d.highlights.length ? `<div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.2px;text-transform:uppercase;color:${C.faint};padding-bottom:8px">Highlights</div>` + d.highlights.map((h) => profileCard(h.person || h, { subtitle: h.text || h.subtitle, action: "View", href: h.url || SITE + "/search" })).join("") : ""}
    ${d.posts && d.posts.length ? `<div style="padding-top:12px">${d.posts.map((x) => postPreview(d, { person: x.person || d.actor, text: x.text, imageUrl: x.imageUrl, meta: x.meta })).join("")}</div>` : ""}
    ${buttonRow(SITE + "/search", "Open ALIX", true)}
    ${noteText(`You can change or turn off your weekly digest in <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a>.`)}`,
  text: ["Your weekly ALIX digest", ...(d.highlights || []).map((h) => `\u2022 ${h.name || h.person && h.person.name || "Member"}: ${h.text || h.subtitle || ""}`)],
  action: "Open ALIX",
  url: SITE + "/search"
}));
add(55, "marketing", "monthly_recap", "Monthly community recap", (d) => `Your ${d.month || "monthly"} ALIX community recap`, (d) => mail(d, {
  badge: "Community recap",
  category: "marketing",
  marketing: true,
  preheader: "A look back at the month in your ALIX community.",
  unsubscribeUrl: digestLink(d),
  inner: `${eyebrow("Monthly recap")}
    ${h1(`Your ${esc(d.month || "monthly")} recap`)}
    ${p(`Hi ${esc(first(d.name) || "there")}, here is what our community shared, built and celebrated this month.`)}
    ${d.stats ? statGrid(d.stats) : ""}
    ${d.topPosts && d.topPosts.length ? `<div style="font-family:${FONT};font-size:11px;line-height:16px;font-weight:750;letter-spacing:1.2px;text-transform:uppercase;color:${C.faint};padding-bottom:8px">Top posts</div>` + d.topPosts.map((x) => postPreview(d, { person: x.person || d.actor, text: x.text, imageUrl: x.imageUrl, meta: x.meta })).join("") : ""}
    ${d.note ? quoteCard({ label: "From the team", text: d.note }) : ""}
    ${button(SITE + "/search", "Explore the community")}
    ${noteText(`Prefer fewer emails? Update your <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a>.`)}`,
  text: ["Your ALIX community recap", ...(d.topPosts || []).map((x) => `\u2022 ${x.text || ""}`)],
  action: "Explore the community",
  url: SITE + "/search"
}));
add(56, "marketing", "recommended_accounts", "Recommended accounts", (d) => `People to follow on ALIX${d.category ? ": " + d.category : ""}`, (d) => mail(d, {
  badge: "For you",
  category: "marketing",
  marketing: true,
  preheader: "Accounts you may enjoy following on ALIX.",
  unsubscribeUrl: digestLink(d),
  inner: `${eyebrow("Recommended for you")}
    ${h1("People you may want to follow")}
    ${p(`Hi ${esc(first(d.name) || "there")}, based on your interests${d.category ? ` in ${esc(d.category)}` : ""}, here are a few accounts worth a look.`)}
    ${(d.accounts || []).map((a) => profileCard(a, { action: "View", href: profileUrl(d, a.username), subtitle: a.bio || (a.username ? "@" + a.username : "") })).join("")}
    ${button(SITE + "/search", "See more accounts")}
    ${noteText(`These suggestions are based on your activity. Manage them in <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">settings</a>.`)}`,
  text: ["People you may want to follow on ALIX:", ...(d.accounts || []).map((a) => `\u2022 ${a.name || a.username} (@${a.username || ""})`)],
  action: "See more accounts",
  url: SITE + "/search"
}));
add(57, "marketing", "suggested_content", "Suggested content", (d) => `Content picked for you on ALIX${d.topic ? ": " + d.topic : ""}`, (d) => mail(d, {
  badge: "For you",
  category: "marketing",
  marketing: true,
  preheader: "Posts and conversations you may enjoy.",
  unsubscribeUrl: digestLink(d),
  inner: `${eyebrow("Suggested content")}
    ${h1("Content you may enjoy")}
    ${p(`Hi ${esc(first(d.name) || "there")}, here are some posts and conversations that match your interests${d.topic ? ` in ${esc(d.topic)}` : ""}.`)}
    ${(d.items || []).map((x) => postPreview(d, { person: x.person || x.author || d.actor, text: x.text, imageUrl: x.imageUrl, meta: x.meta })).join("")}
    ${button(SITE + "/search", "Explore more")}
    ${noteText(`Suggestions are based on your activity. Update your <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a> at any time.`)}`,
  text: ["Content you may enjoy on ALIX:", ...(d.items || []).map((x) => `\u2022 ${x.text || ""}`)],
  action: "Explore more",
  url: SITE + "/search"
}));
add(58, "marketing", "reengagement", "Inactive account re-engagement", (d) => `${first(d.name) || "Friend"}, we saved your seat on ALIX`, (d) => mail(d, {
  badge: "We miss you",
  category: "marketing",
  marketing: true,
  preheader: "A lot has happened on ALIX since your last visit.",
  unsubscribeUrl: digestLink(d),
  inner: `${heroMark({ label: "Your community is waiting", tone: "green" })}
    ${h1(`We saved your seat, ${esc(first(d.name) || "friend")}`, true)}
    ${p(`It has been a little while${d.daysAway ? ` \u2014 ${esc(String(d.daysAway))} days` : ""} since your last visit. Your friends have been sharing new posts, reels and conversations.`, { center: true })}
    ${d.highlights && d.highlights.length ? listItems(d.highlights.map((h) => [h.title, h.description])) : ""}
    ${buttonRow(SITE, "See what you missed", true)}
    ${noteText(`If you prefer not to receive reminders, update your <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a>.`)}`,
  text: ["It has been a little while since your last visit.", "Your friends have been sharing new posts, reels and conversations."],
  action: "See what you missed",
  url: SITE
}));
add(59, "marketing", "product_updates", "Product updates newsletter", (d) => `${d.title || "What\u2019s new on ALIX"}`, (d) => mail(d, {
  badge: "Newsletter",
  category: "marketing",
  marketing: true,
  preheader: d.preheader || "Product news, improvements and fixes from the ALIX team.",
  unsubscribeUrl: digestLink(d),
  inner: `${eyebrow("Product updates")}
    ${h1(esc(d.title || "What\u2019s new on ALIX"))}
    ${p(`Hi ${esc(first(d.name) || "there")}, ${esc(d.intro || "here is a quick look at what we shipped and improved recently.")}`)}
    ${listItems((d.updates || []).map((u) => [u.title, u.description]))}
    ${d.fixes && d.fixes.length ? panel(`<strong style="color:${C.navy}">Also fixed</strong><br />${d.fixes.map((f) => "\u2022 " + esc(f)).join("<br />")}`) : ""}
    ${button(d.link || SITE, d.ctaLabel || "See what\u2019s new")}
    ${noteText(`You receive product news because you have an ALIX account. Manage your <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a> at any time.`)}`,
  text: [d.title || "What\u2019s new on ALIX", ...(d.updates || []).map((u) => `\u2022 ${u.title}: ${u.description}`)],
  action: d.ctaLabel || "See what\u2019s new",
  url: d.link || SITE
}));
add(60, "marketing", "campaign", "Special ALIX campaigns", (d) => d.title || "A special campaign from ALIX", (d) => mail(d, {
  badge: "Campaign",
  category: "marketing",
  marketing: true,
  preheader: d.subtitle || d.title || "A special moment on ALIX.",
  unsubscribeUrl: digestLink(d),
  inner: `${heroMark({ label: d.eyebrow || "Special campaign", tone: "green" })}
    ${h1(esc(d.title || "A special campaign from ALIX"), true)}
    ${p(esc(d.subtitle || d.intro || "Join us for something special on ALIX."), { center: true })}
    ${d.reward || d.perk ? panel(`<div style="font-family:${FONT};font-size:22px;line-height:28px;font-weight:750;color:${C.greenDark};text-align:center">${esc(d.reward || d.perk)}</div>${d.campaignDetail || d.detail ? `<div style="font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};text-align:center;padding-top:4px">${esc(d.campaignDetail || d.detail)}</div>` : ""}`, { tone: "green", pad: "18px" }) : ""}
    ${(d.paragraphs || []).map((x) => p(esc(x))).join("")}
    ${d.endsAt ? detailsPanel("Campaign ends", [["Ends", fmt(d.endsAt, d)]], { mt: 6 }) : ""}
    ${buttonRow(d.campaignLink || d.link || SITE, d.ctaLabel || "Join the campaign", true)}
    ${noteText(`You can unsubscribe from campaign emails in <a href="${attr(SITE + "/unsubscribe")}" style="color:${C.blue};text-decoration:none;font-weight:600">email preferences</a>.`)}`,
  text: [d.title || "Special campaign from ALIX", d.subtitle || "", ...d.paragraphs || []],
  action: d.ctaLabel || "Join the campaign",
  url: d.link || SITE
}));

add(61, "security", "email_confirmed", "Email address confirmed", () => "Your ALIX email address is confirmed", (d) => mail(d, {
  badge: "Account security",
  category: "security",
  preheader: "Your email address is confirmed. No further action is needed.",
  inner: `${eyebrow("Email confirmation")}
    ${h1("Your email address is confirmed")}
    ${p(`Hi ${esc(first(d.name) || "there")}, you confirmed the email address for your ALIX account.`)}
    ${detailsPanel("Account details", [["Username", d.username ? "@" + d.username : ""], ["Email address", d.email || ""]])}
    ${p("Email confirmation does not grant a profile verification badge.", { muted: true })}
    ${button(SITE, "Open ALIX")}
    ${noteText("If you did not make this change, contact ALIX support.")}`,
  text: ["Your ALIX email address is confirmed. No further action is needed.",
    "Email confirmation does not grant a profile verification badge.",
    "If you did not make this change, contact ALIX support."],
  action: "Open ALIX",
  url: SITE
}));
var TEMPLATES = T;
function findTemplate(key) {
  if (typeof key === "number") return T.find((t) => t.n === key);
  const k = String(key || "").toLowerCase();
  return T.find((t) => t.key === k || String(t.n) === k);
}
function renderEmail(key, data) {
  const tpl = findTemplate(key);
  if (!tpl) throw new Error("Unknown email template: " + key);
  const d = data || {};
  return { ...tpl.build(d), template: tpl.key, category: tpl.cat, marketing: Boolean(tpl.marketing) };
}
var sampleData = {
  name: "Amani Njoroge",
  username: "amani",
  email: "amani@example.com",
  newEmail: "amani.new@example.com",
  oldEmail: "amani@example.com",
  link: SITE + "/verify-email?token=ALIX-DEMO-TOKEN-7f3c9a2e",
  joinUrl: SITE + "/join?ref=AMANI2026",
  code: "482916",
  expiresIn: "10 minutes",
  locale: "en",
  joinedAt: "2026-02-14T09:30:00Z",
  createdAt: "2026-02-14T09:30:00Z",
  date: "2026-12-18T10:15:00Z",
  time: "2026-12-18T10:15:00Z",
  device: "Chrome on Android",
  browser: "Chrome 131",
  location: "Nairobi, Kenya",
  area: "Westlands",
  ip: "102.68.77.14",
  progress: 65,
  hasPhoto: true,
  hasBio: false,
  hasInterests: false,
  setting: "Two-factor authentication",
  value: "Turned on",
  followersCount: 1248,
  likesCount: 342,
  sharesCount: 18,
  actor: { name: "Zuri Wanjiku", username: "zuriw", verified: true, bio: "Photographer \xB7 Nairobi \xB7 Sharing light and colour.", avatarUrl: null },
  owner: { name: "Amani Njoroge", username: "amani", verified: false },
  post: { text: "Golden hour over the city skyline. This week has been full of small wins.", imageUrl: null, meta: "Dec 17 \xB7 248 likes \xB7 32 comments", url: SITE + "/posts/demo" },
  comment: "This is beautiful! Which camera did you use?",
  reply: "Thank you! I used the 35mm lens \u2014 happy to share the settings.",
  note: "Would you love to create a photo series together?",
  interaction: "loved your story",
  reaction: "That view is unreal.",
  storyText: "Morning walk by the river",
  question: "What is one place everyone should visit in Kenya?",
  answer: "Diani Beach. Go on a weekday morning and walk the whole shoreline before the tide comes in.",
  circle: { name: "Nairobi Photographers", description: "A circle for people who love light, lenses and the streets of Nairobi.", members: 1284, url: SITE + "/circles/demo" },
  group: { name: "Study Buddies", members: 42, url: SITE + "/messages/demo" },
  conversation: { title: "Zuri Wanjiku", url: SITE + "/messages/demo" },
  message: "Hey! Are we still on for the photo walk on Saturday morning?",
  announcement: "Practice starts at 4pm this Friday. Please bring your notes.",
  callUrl: SITE + "/calls",
  inviteUrl: SITE + "/notifications",
  storyUrl: SITE + "/stories",
  title: "Introducing ALIX Circles",
  preheader: "A calmer way to share with the people who matter.",
  body: "ALIX Circles is a new space for small groups to share posts, plan events and stay close. We built it because the best conversations often happen in smaller rooms.",
  paragraphs: ["ALIX Circles is a new space for small groups to share posts, plan events and stay close.", "You can create a Circle for family, friends, a class or a project. Members can post, reply and share without the noise of a public feed.", "We are rolling Circles out to everyone over the next two weeks. Open the app to find Circles in the menu."],
  highlights: [{ title: "Private by design", description: "Only members can see what is shared in a Circle." }, { title: "Easy to start", description: "Create a Circle and invite people in a few taps." }, { title: "Made for real conversation", description: "A calm space with room for every voice." }],
  features: [{ title: "Circles", description: "Small, private groups for the people you care about." }, { title: "Voice notes in chat", description: "Record a quick voice note and send it in one tap." }, { title: "Faster photo uploads", description: "Photos upload up to twice as fast on slow networks." }],
  changes: [{ title: "Clearer rules on respect", description: "We made the language simpler and added examples." }, { title: "Better reporting tools", description: "You can now report a comment or message directly." }],
  effectiveDate: "2027-01-15T00:00:00Z",
  start: "2026-12-21T22:00:00Z",
  end: "2026-12-21T23:00:00Z",
  duration: "1 hour",
  affected: "Posting and messages may be briefly unavailable",
  host: "ALIX Team",
  description: "An evening of storytelling, music and photos from the ALIX community. Meet creators, share your work and win small prizes.",
  stats: [["Followers", "1,248"], ["Posts", "36"], ["Likes", "2,940"], ["New connections", "84"]],
  referralCode: "AMANI2026",
  reward: "250 ALIX points",
  detail: "Added to your account on 18 Dec 2026.",
  referredName: "Baraka Otieno",
  year: 2026,
  reactivateBy: "2027-01-17T00:00:00Z",
  requestedAt: "2026-12-18T10:15:00Z",
  reference: "ALX-4820-DEL",
  expiresAt: "2026-12-25T10:15:00Z",
  format: "ZIP archive",
  gracePeriod: "14 days",
  reason: "Spam or misleading content",
  restriction: "Posting limited",
  impact: "You can still browse and chat, but you cannot post or comment for 7 days.",
  appealUrl: SITE + "/support",
  responseTime: "within 7 days",
  weekOf: "14\u201320 December 2026",
  month: "December",
  category: "Photography",
  topic: "Photography & travel",
  accounts: [
    { name: "Zuri Wanjiku", username: "zuriw", verified: true, bio: "Photographer \xB7 Nairobi", avatarUrl: null },
    { name: "David Kimani", username: "dkimani", verified: false, bio: "Coffee roaster \xB7 Reviews", avatarUrl: null },
    { name: "Neema Achieng", username: "neemawrites", verified: true, bio: "Writer \xB7 Stories from Kisumu", avatarUrl: null }
  ],
  items: [
    { person: { name: "Zuri Wanjiku", username: "zuriw", verified: true }, text: "Golden hour over the city skyline. This week has been full of small wins.", meta: "248 likes \xB7 32 comments" },
    { person: { name: "David Kimani", username: "dkimani", verified: false }, text: "Five caf\xE9s in Nairobi that roast their own beans. A thread.", meta: "132 likes \xB7 18 comments" }
  ],
  digestHighlights: [{ name: "Zuri Wanjiku", text: "Posted 4 new photos", url: SITE + "/u/zuriw" }, { name: "Neema Achieng", text: "Started a new Circle: Kisumu Writers", url: SITE + "/circles/demo" }],
  daysAway: 12,
  intro: "here is a quick look at what we shipped and improved recently.",
  updates: [{ title: "ALIX Wrapped 2026", description: "Your year in posts, reels and connections is ready to view." }, { title: "Better call quality", description: "Calls now connect faster and recover more smoothly on mobile data." }, { title: "New notification controls", description: "Choose exactly which moments send you an email." }],
  fixes: ["Fixed an issue where some photo uploads failed on slow networks.", "Improved loading speed for long comment threads."],
  subtitle: "Share your best moment of the year with the community.",
  perk: "3 months of ALIX Plus",
  campaignDetail: "For the top 20 stories shared before 31 December.",
  endsAt: "2026-12-31T23:59:00Z",
  ctaLabel: "Join the campaign",
  campaignLink: SITE,
  badge: "Official"
};

// src/worker.mjs
var __name = (target) => target;
var APP_ORIGIN = "https://alix.alphaandomegacollege.org";
var APP_ORIGINS = [
  "https://alix.alphaandomegacollege.org",
  "https://alix-app.geraldmariba.workers.dev",
  "http://localhost:8080"
];
var FROM = "ALIX <alix@alphaandomegacollege.org>";
var RESET_TTL_MS = 60 * 60 * 1e3;
var COOLDOWN_MS = 60 * 1e3;
var SEND_BATCH = 40;
var CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
function newId(at = Date.now()) {
  let timePart = "";
  let t = at;
  for (let i = 0; i < 10; i += 1) {
    timePart = CROCKFORD[t % 32] + timePart;
    t = Math.floor(t / 32);
  }
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let rand = "";
  for (let i = 0; i < 16; i += 1)
    rand += CROCKFORD[bytes[i % 10] % 32];
  return timePart + rand;
}
__name(newId, "newId");
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes)
    binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(b64url, "b64url");
function randomToken(bytes = 32) {
  const view = new Uint8Array(bytes);
  crypto.getRandomValues(view);
  return b64url(view);
}
__name(randomToken, "randomToken");
async function sha256Hex(input) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
function cors(origin) {
  const allowed = APP_ORIGINS.indexOf(origin) !== -1;
  return {
    "access-control-allow-origin": allowed ? origin : APP_ORIGIN,
    "access-control-allow-headers": "content-type, x-alix-key",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "content-type": "application/json"
  };
}
__name(cors, "cors");
function json(body, status, origin) {
  return new Response(JSON.stringify(body), { status, headers: cors(origin) });
}
__name(json, "json");
function isValidEmail(value) {
  return typeof value === "string" && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
}
__name(isValidEmail, "isValidEmail");
function isAdmin(request, env) {
  const key = env.EMAIL_ADMIN_KEY;
  return Boolean(key) && request.headers.get("x-alix-key") === key;
}
__name(isAdmin, "isAdmin");
async function sendReset(env, email) {
  const user = await env.DB.prepare(
    "SELECT id, full_name FROM users WHERE email = ? LIMIT 1"
  ).bind(email).first();
  if (!user)
    return { ok: true, sent: false };
  const now = Date.now();
  const recent = await env.DB.prepare(
    "SELECT id FROM password_resets WHERE user_id = ? AND used_at IS NULL AND created_at > ? LIMIT 1"
  ).bind(user.id, now - COOLDOWN_MS).first();
  await env.DB.prepare("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL").bind(user.id).run();
  if (recent)
    return { ok: true, sent: false, throttled: true };
  const token = randomToken(32);
  await env.DB.prepare(
    "INSERT INTO password_resets (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(newId(now), user.id, await sha256Hex(token), now, now + RESET_TTL_MS).run();
  const mail2 = renderEmail("password_reset", {
    name: user.full_name,
    email,
    link: `${APP_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`
  });
  await env.EMAIL.send({ to: email, from: FROM, ...mail2 });
  return { ok: true, sent: true };
}
__name(sendReset, "sendReset");
async function sendVerifyEmail(env, email) {
  const user = await env.DB.prepare(
    "SELECT id, full_name, email_verified_at FROM users WHERE email = ? LIMIT 1"
  ).bind(email).first();
  if (!user)
    return { ok: true, sent: false };
  if (user.email_verified_at)
    return { ok: true, sent: false, alreadyVerified: true };
  const now = Date.now();
  const token = randomToken(32);
  await env.DB.prepare(
    "DELETE FROM email_verifications WHERE user_id = ? AND used_at IS NULL"
  ).bind(user.id).run();
  await env.DB.prepare(
    "INSERT INTO email_verifications (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(await sha256Hex(token), user.id, now, now + 24 * 60 * 60 * 1e3).run();
  const mail2 = renderEmail("verify_email", {
    name: user.full_name,
    email,
    link: `${APP_ORIGIN}/verify-email?token=${encodeURIComponent(token)}`
  });
  await env.EMAIL.send({ to: email, from: FROM, ...mail2 });
  return { ok: true, sent: true };
}
__name(sendVerifyEmail, "sendVerifyEmail");
async function consumeVerifyToken(env, token) {
  if (!token || token.length < 20)
    throw new Error("Invalid verification link");
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    "SELECT user_id, expires_at, used_at FROM email_verifications WHERE token_hash = ? LIMIT 1"
  ).bind(hash).first();
  if (!row)
    throw new Error("This verification link is not valid");
  if (row.used_at)
    throw new Error("This link has already been used");
  if (row.expires_at < Date.now())
    throw new Error("This link has expired \u2014 request a new one");
  const now = Date.now();
  await env.DB.prepare("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?").bind(now, now, row.user_id).run();
  await env.DB.prepare("UPDATE email_verifications SET used_at = ? WHERE token_hash = ?").bind(now, hash).run();
  const user = await env.DB.prepare("SELECT username, full_name, email FROM users WHERE id = ? LIMIT 1").bind(row.user_id).first();
  return { ok: true, username: user ? user.username : null, email: user ? user.email : null, name: user ? user.full_name : null };
}
__name(consumeVerifyToken, "consumeVerifyToken");
async function listUsers(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, email, full_name, username, is_verified, status FROM users WHERE status = 'active' ORDER BY created_at DESC LIMIT 2000"
  ).all();
  return (results || []).map((row) => ({
    id: row.id,
    email: row.email,
    name: row.full_name,
    username: row.username,
    verified: Boolean(row.is_verified)
  }));
}
__name(listUsers, "listUsers");
async function maySendOptionalEmail(env, to) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS email_unsubscribes (user_id TEXT PRIMARY KEY, created_at INTEGER NOT NULL)").run();
  const optedOut = await env.DB.prepare(
    "SELECT 1 FROM email_unsubscribes e JOIN users u ON u.id = e.user_id WHERE lower(u.email) = lower(?) LIMIT 1"
  ).bind(to).first();
  return !optedOut;
}
async function recordAdminEmailFailure(env, person, kind, reason) {
  const attemptedAt = Date.now();
  const failure = { username: person.username, email: person.email, kind, reason, attemptedAt };
  try {
    await env.DB.prepare(
      "INSERT INTO admin_email_failures (id, user_id, kind, reason, attempted_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(newId(attemptedAt), person.id, kind, reason, attemptedAt).run();
  } catch {
    failure.historyUnavailable = true;
    console.error("admin_email_failure_history_write_failed");
  }
  return failure;
}
async function adminEmailHistory(env, origin) {
  const { results } = await env.DB.prepare(
    `SELECT u.username, u.email, f.kind, f.reason, f.attempted_at AS attemptedAt
     FROM admin_email_failures f LEFT JOIN users u ON u.id = f.user_id
     ORDER BY f.attempted_at DESC, f.id DESC LIMIT 100`
  ).all();
  return new Response(JSON.stringify({ items: results || [] }), {
    headers: { ...cors(origin), "cache-control": "private, no-store" }
  });
}
async function sendBroadcast(env, body) {
  const subject = String(body && body.subject || "").trim();
  const message = String(body && body.message || "").trim();
  if (!subject)
    throw new Error("Subject is required");
  if (!message)
    throw new Error("Message is required");
  let recipients;
  if (body.all) {
    const { results } = await env.DB.prepare(
      "SELECT id, email, full_name, username FROM users WHERE status = 'active' AND email IS NOT NULL LIMIT ?"
    ).bind(SEND_BATCH).all();
    recipients = results || [];
  } else {
    const ids = Array.isArray(body.userIds) ? body.userIds.filter(Boolean).slice(0, SEND_BATCH) : [];
    if (!ids.length)
      throw new Error("Pick at least one recipient");
    const placeholders = ids.map(() => "?").join(",");
    const { results } = await env.DB.prepare(
      `SELECT id, email, full_name, username FROM users WHERE id IN (${placeholders}) AND status = 'active'`
    ).bind(...ids).all();
    recipients = results || [];
  }
  let sent = 0;
  const failures = [];
  let skipped = 0;
  for (const person of recipients) {
    if (!isValidEmail(person.email)) {
      failures.push(await recordAdminEmailFailure(env, person, "Broadcast", "Missing or invalid email address"));
      continue;
    }
    try {
      if (!(await maySendOptionalEmail(env, person.email))) { skipped += 1; continue; }
      const mail2 = renderEmail("announcement", { name: person.full_name, title: subject, paragraphs: String(message).split(/\n{2,}/).map((x) => x.trim()).filter(Boolean), preheader: message.slice(0, 120) });
      await env.EMAIL.send({ to: person.email, from: FROM, ...mail2 });
      sent += 1;
    } catch (error) {
      failures.push(await recordAdminEmailFailure(env, person, "Broadcast", "Email could not be sent"));
    }
  }
  return { ok: true, sent, failed: failures.length, failures, skipped, total: recipients.length };
}
__name(sendBroadcast, "sendBroadcast");
var PUSH_URL = "https://alix-push.geraldmariba.workers.dev/internal/notify";
async function pushNotify(env, userIds, title, body, data) {
  if (!env.PUSH_NOTIFY_SECRET || !userIds || !userIds.length)
    return;
  try {
    await fetch(PUSH_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-notify-secret": env.PUSH_NOTIFY_SECRET },
      body: JSON.stringify({ userIds, title, body, data: data || {} })
    });
  } catch (error) {
  }
}
__name(pushNotify, "pushNotify");
async function insertNotification(env, userId, title, body) {
  const now = Date.now();
  const id = newId(now);
  await env.DB.prepare(
    "INSERT INTO notification_details (id, title, body, type, created_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(id, title, body, "system", now).run();
  await env.DB.prepare(
    "INSERT INTO notifications (id, user_id, actor_id, type, entity_type, entity_id, preview, dedupe_key, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, NULL, ?)"
  ).bind(newId(now), userId, "system", "notification", id, title, now).run();
  await pushNotify(env, [userId], "ALIX", title, {
    type: "system",
    notificationId: id,
    entityType: "notification",
    entityId: id
  });
  return id;
}
__name(insertNotification, "insertNotification");
async function notifyAll(env, body) {
  const title = String(body && body.title || "").trim().slice(0, 140);
  const message = String(body && body.body || "").trim();
  if (!title)
    throw new Error("Title is required");
  let recipients;
  if (Array.isArray(body.userIds) && body.userIds.length) {
    const ids = body.userIds.filter(Boolean).slice(0, SEND_BATCH);
    const placeholders = ids.map(() => "?").join(",");
    const { results } = await env.DB.prepare(
      `SELECT id FROM users WHERE id IN (${placeholders}) AND status = 'active'`
    ).bind(...ids).all();
    recipients = results || [];
  } else {
    const { results } = await env.DB.prepare(
      "SELECT id FROM users WHERE status = 'active' LIMIT ?"
    ).bind(SEND_BATCH).all();
    recipients = results || [];
  }
  const now = Date.now();
  const detailId = newId(now);
  await env.DB.prepare(
    "INSERT INTO notification_details (id, title, body, type, created_at) VALUES (?, ?, ?, ?, ?)"
  ).bind(detailId, title, message, "admin", now).run();
  let sent = 0;
  for (const person of recipients) {
    await env.DB.prepare(
      "INSERT INTO notifications (id, user_id, actor_id, type, entity_type, entity_id, preview, dedupe_key, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, NULL, ?)"
    ).bind(newId(now), person.id, "system", "notification", detailId, title, now).run();
    sent += 1;
  }
  await pushNotify(
    env,
    recipients.map((r) => r.id),
    title,
    message || title,
    { type: "admin", entityType: "notification", entityId: detailId }
  );
  return { ok: true, sent, total: recipients.length };
}
__name(notifyAll, "notifyAll");
async function notifyVerified(env) {
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.email, u.full_name, u.username
       FROM users u
       LEFT JOIN email_verify_notified n ON n.user_id = u.id
      WHERE u.is_verified = 1 AND u.status = 'active' AND n.user_id IS NULL
      LIMIT 10`
  ).all();
  let processed = 0;
  for (const person of results || []) {
    const now = Date.now();
    try {
      const mail2 = renderEmail("account_verified", { name: person.full_name, username: person.username, email: person.email });
      await env.EMAIL.send({ to: person.email, from: FROM, ...mail2 });
      await insertNotification(
        env,
        person.id,
        "You're verified on ALIX",
        `Your account @${person.username} has been verified. The verification badge now appears next to your name on your profile, posts, reels, comments and messages, so people know the account is really you.

Verified on ${(/* @__PURE__ */ new Date()).toUTCString()}.

You can view your profile at ${APP_ORIGIN}/u/${encodeURIComponent(person.username)}.`
      );
    } catch (error) {
      continue;
    }
    await env.DB.prepare("INSERT OR REPLACE INTO email_verify_notified (user_id, at) VALUES (?, ?)").bind(person.id, now).run();
    processed += 1;
  }
  return processed;
}
__name(notifyVerified, "notifyVerified");
async function sendTemplate(env, template, to, data) {
  const mail2 = renderEmail(template, data || {});
  if (mail2.template === "account_verified") {
    const recipient = await env.DB.prepare("SELECT 1 FROM users WHERE lower(email) = lower(?) AND is_verified = 1 AND status = 'active' LIMIT 1").bind(to).first();
    if (!recipient) return { ok: false, sent: false, error: "The recipient does not have an approved profile badge." };
  }
  if ((mail2.marketing || mail2.template === "announcement") && !(await maySendOptionalEmail(env, to))) return { ok: true, sent: false, reason: "unsubscribed" };
  const res = await env.EMAIL.send({ to, from: FROM, subject: mail2.subject, html: mail2.html, text: mail2.text });
  return { ok: true, sent: true, template: mail2.template, messageId: res && res.messageId };
}
async function sendTemplateToUser(env, template, userId, data) {
  const user = await env.DB.prepare("SELECT id, email, full_name, username FROM users WHERE id = ? LIMIT 1").bind(userId).first();
  if (!user || !user.email) return { ok: false, sent: false, error: "User has no email" };
  return sendTemplate(env, template, user.email, { name: user.full_name, username: user.username, email: user.email, ...data || {} });
}
function previewPage(templateKey) {
  if (templateKey) {
    const tpl = findTemplate(templateKey);
    if (!tpl) return null;
    return renderEmail(tpl.key, sampleData).html;
  }
  const items = TEMPLATES.map((t) => `<li style="margin:6px 0"><a href="/preview?template=${t.key}" style="color:#1463E0;text-decoration:none;font-weight:600">${String(t.n).padStart(2, "0")} \xB7 ${t.name}</a> <span style="color:#8493A6;font-size:12px">${t.key}</span></li>`).join("");
  const cats = CATEGORIES.map((c) => `<h2 style="font-size:15px;margin:22px 0 6px;color:#0B1B33">${c.name}</h2><ul style="padding-left:18px;margin:0">${TEMPLATES.filter((t) => t.cat === c.id).map((t) => `<li style="margin:6px 0"><a href="/preview?template=${t.key}" style="color:#1463E0;text-decoration:none;font-weight:600">${String(t.n).padStart(2, "0")} \xB7 ${t.name}</a> <span style="color:#8493A6;font-size:12px">${t.key}</span></li>`).join("")}</ul>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALIX Email Templates</title></head><body style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:720px;margin:0 auto;padding:28px 20px;color:#0B1B33"><div style="display:flex;align-items:center;gap:10px"><img src="${APP_ORIGIN}/logo-mark.png" width="36" height="36" alt="ALIX" style="border-radius:10px"><div><div style="font-weight:800;letter-spacing:3px">ALIX</div><div style="font-size:11px;color:#8493A6;letter-spacing:1.4px;text-transform:uppercase">Email templates</div></div></div><p style="color:#52647A;font-size:14px;line-height:1.6;margin:18px 0 6px">Live previews rendered from the production templates with sample data. Plain-text alternatives and the full gallery are in <code>alix-email/preview/</code>.</p>${cats}</body></html>`;
}
var src_default = {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("origin") || "";
    const url = new URL(request.url);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true }, 200, origin);
    }
    if (request.method === "GET" && url.pathname === "/preview") {
      const key = url.searchParams.get("template") || "";
      const html = previewPage(key);
      if (html === null) return json({ error: "Template not found" }, 404, origin);
      return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
    }
    try {
      if (url.pathname.startsWith("/admin/")) {
        if (!isAdmin(request, env))
          return json({ error: "Unauthorized" }, 401, origin);
        if (request.method === "GET" && url.pathname === "/admin/users") {
          return json({ items: await listUsers(env) }, 200, origin);
        }
        if (request.method === "GET" && url.pathname === "/admin/templates") {
          return json({ categories: CATEGORIES, templates: TEMPLATES.map((t) => ({ n: t.n, key: t.key, name: t.name, category: t.cat, marketing: Boolean(t.marketing) })) }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/typing") {
          const body2 = await request.json();
          const conversationId = String(body2 && body2.conversationId || "");
          const userId = String(body2 && body2.userId || "");
          const typing = body2 && body2.typing ? 1 : 0;
          if (!conversationId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          if (!typing) {
            const row = await env.DB.prepare(
              "SELECT typing, at FROM typing_state WHERE conversation_id = ? AND user_id = ?"
            ).bind(conversationId, userId).first();
            if (row && row.typing === 1 && Date.now() - row.at < 1300) {
              return json({ ok: true, ignored: true }, 200, origin);
            }
          }
          await env.DB.prepare(
            "INSERT INTO typing_state (conversation_id, user_id, typing, at) VALUES (?, ?, ?, ?) ON CONFLICT(conversation_id, user_id) DO UPDATE SET typing = excluded.typing, at = excluded.at"
          ).bind(conversationId, userId, typing, Date.now()).run();
          return json({ ok: true }, 200, origin);
        }
        if (request.method === "GET" && url.pathname === "/admin/typing") {
          const conversationId = url.searchParams.get("conversationId") || "";
          const since = Date.now() - 7e3;
          const { results } = await env.DB.prepare(
            "SELECT user_id FROM typing_state WHERE conversation_id = ? AND typing = 1 AND at > ?"
          ).bind(conversationId, since).all();
          return json({ userIds: (results || []).map((r) => r.user_id) }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/reel-comment-like") {
          const body2 = await request.json();
          const commentId = String(body2 && body2.commentId || "");
          const userId = String(body2 && body2.userId || "");
          if (!commentId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          if (body2.like === false) {
            await env.DB.prepare("DELETE FROM reel_comment_likes WHERE comment_id = ? AND user_id = ?").bind(commentId, userId).run();
          } else {
            await env.DB.prepare(
              "INSERT INTO reel_comment_likes (comment_id, user_id, created_at) VALUES (?, ?, ?) ON CONFLICT(comment_id, user_id) DO NOTHING"
            ).bind(commentId, userId, Date.now()).run();
          }
          const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM reel_comment_likes WHERE comment_id = ?").bind(commentId).first();
          return json({ liked: body2.like !== false, count: Number(row && row.n || 0) }, 200, origin);
        }
        if (request.method === "GET" && url.pathname === "/admin/reel-comment-likes") {
          const ids = (url.searchParams.get("ids") || "").split(",").filter(Boolean).slice(0, 200);
          const viewerId = url.searchParams.get("userId") || "";
          if (ids.length === 0)
            return json({ counts: {}, liked: [] }, 200, origin);
          const placeholders = ids.map(() => "?").join(",");
          const { results } = await env.DB.prepare(
            `SELECT comment_id, COUNT(*) AS n FROM reel_comment_likes WHERE comment_id IN (${placeholders}) GROUP BY comment_id`
          ).bind(...ids).all();
          const counts = {};
          for (const row of results || [])
            counts[row.comment_id] = Number(row.n);
          let liked = [];
          if (viewerId) {
            const mine = await env.DB.prepare(
              `SELECT comment_id FROM reel_comment_likes WHERE user_id = ? AND comment_id IN (${placeholders})`
            ).bind(viewerId, ...ids).all();
            liked = (mine.results || []).map((r) => r.comment_id);
          }
          return json({ counts, liked }, 200, origin);
        }
        const chatMember = /* @__PURE__ */ __name(async (conversationId, userId) => env.DB.prepare("SELECT 1 AS ok FROM conversation_participants WHERE conversation_id = ? AND user_id = ?").bind(conversationId, userId).first(), "chatMember");
        if (request.method === "GET" && url.pathname === "/admin/chat-extras") {
          const conversationId = url.searchParams.get("conversationId") || "";
          const userId = url.searchParams.get("userId") || "";
          if (!conversationId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          if (!await chatMember(conversationId, userId))
            return json({ error: "Not a member" }, 403, origin);
          const { results: msgs } = await env.DB.prepare(
            "SELECT id, sender_id, body, deleted_at FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 300"
          ).bind(conversationId).all();
          const ids = (msgs || []).map((m) => m.id);
          const bodyById = {};
          const senderById = {};
          (msgs || []).forEach((m) => {
            bodyById[m.id] = m.body;
            senderById[m.id] = m.sender_id;
          });
          const reactions = {};
          const mine = {};
          const replies = {};
          const edits = {};
          const deleted = [];
          if (ids.length) {
            const batches = [];
            for (let i = 0; i < ids.length; i += 40)
              batches.push(ids.slice(i, i + 40));
            const rRows = [];
            const mRows = [];
            const repRows = [];
            const editRows = [];
            for (const batch of batches) {
              const ph = batch.map(() => "?").join(",");
              const [r, m, rep, edit] = await Promise.all([
                env.DB.prepare(`SELECT message_id, emoji, COUNT(*) AS n FROM message_reactions WHERE message_id IN (${ph}) GROUP BY message_id, emoji`).bind(...batch).all(),
                env.DB.prepare(`SELECT message_id, emoji FROM message_reactions WHERE user_id = ? AND message_id IN (${ph})`).bind(userId, ...batch).all(),
                env.DB.prepare(`SELECT message_id, parent_id FROM message_replies WHERE message_id IN (${ph})`).bind(...batch).all(),
                env.DB.prepare(`SELECT message_id, edited_at FROM message_edits WHERE message_id IN (${ph})`).bind(...batch).all()
              ]);
              rRows.push(...r.results || []);
              mRows.push(...m.results || []);
              repRows.push(...rep.results || []);
              editRows.push(...edit.results || []);
            }
            const { results: delRows } = await env.DB.prepare("SELECT message_id FROM message_deletions WHERE user_id = ?").bind(userId).all();
            (rRows || []).forEach((r) => {
              reactions[r.message_id] = reactions[r.message_id] || {};
              reactions[r.message_id][r.emoji] = Number(r.n);
            });
            (mRows || []).forEach((r) => {
              mine[r.message_id] = r.emoji;
            });
            (repRows || []).forEach((r) => {
              replies[r.message_id] = {
                id: r.parent_id,
                body: bodyById[r.parent_id] == null ? "" : String(bodyById[r.parent_id]).slice(0, 180),
                senderId: senderById[r.parent_id] || null
              };
            });
            (editRows || []).forEach((r) => {
              edits[r.message_id] = Number(r.edited_at);
            });
            (delRows || []).forEach((r) => {
              deleted.push(r.message_id);
            });
          }
          const prefRow = await env.DB.prepare(
            "SELECT pinned, archived FROM conversation_prefs WHERE conversation_id = ? AND user_id = ?"
          ).bind(conversationId, userId).first();
          const part = await env.DB.prepare(
            "SELECT is_muted FROM conversation_participants WHERE conversation_id = ? AND user_id = ?"
          ).bind(conversationId, userId).first();
          return json({
            reactions,
            mine,
            replies,
            edits,
            deleted,
            prefs: {
              pinned: !!(prefRow && prefRow.pinned),
              archived: !!(prefRow && prefRow.archived),
              muted: !!(part && part.is_muted)
            }
          }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/chat-react") {
          const body2 = await request.json();
          const messageId = String(body2 && body2.messageId || "");
          const userId = String(body2 && body2.userId || "");
          const emoji = String(body2 && body2.emoji || "");
          if (!messageId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          const msg = await env.DB.prepare("SELECT conversation_id FROM messages WHERE id = ?").bind(messageId).first();
          if (!msg)
            return json({ error: "Message not found" }, 404, origin);
          if (!await chatMember(msg.conversation_id, userId))
            return json({ error: "Not a member" }, 403, origin);
          if (!emoji) {
            await env.DB.prepare("DELETE FROM message_reactions WHERE message_id = ? AND user_id = ?").bind(messageId, userId).run();
          } else {
            await env.DB.prepare(
              "INSERT INTO message_reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(message_id, user_id) DO UPDATE SET emoji = excluded.emoji, created_at = excluded.created_at"
            ).bind(messageId, userId, emoji.slice(0, 8), Date.now()).run();
          }
          const { results } = await env.DB.prepare(
            "SELECT emoji, COUNT(*) AS n FROM message_reactions WHERE message_id = ? GROUP BY emoji"
          ).bind(messageId).all();
          const counts = {};
          (results || []).forEach((r) => {
            counts[r.emoji] = Number(r.n);
          });
          return json({ messageId, emoji: emoji || null, counts }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/chat-edit") {
          const body2 = await request.json();
          const messageId = String(body2 && body2.messageId || "");
          const userId = String(body2 && body2.userId || "");
          const text = String(body2 && body2.body || "").trim();
          if (!messageId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          if (!text || text.length > 4e3)
            return json({ error: "Invalid message" }, 400, origin);
          const msg = await env.DB.prepare("SELECT conversation_id, sender_id, body FROM messages WHERE id = ?").bind(messageId).first();
          if (!msg)
            return json({ error: "Message not found" }, 404, origin);
          if (msg.sender_id !== userId)
            return json({ error: "You can only edit your own messages" }, 403, origin);
          if (!await chatMember(msg.conversation_id, userId))
            return json({ error: "Not a member" }, 403, origin);
          const now = Date.now();
          await env.DB.prepare("UPDATE messages SET body = ? WHERE id = ?").bind(text, messageId).run();
          await env.DB.prepare(
            "INSERT INTO message_edits (message_id, edited_at, original_body) VALUES (?, ?, ?) ON CONFLICT(message_id) DO UPDATE SET edited_at = excluded.edited_at"
          ).bind(messageId, now, msg.body).run();
          return json({ ok: true, messageId, body: text, editedAt: now }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/chat-delete") {
          const body2 = await request.json();
          const messageId = String(body2 && body2.messageId || "");
          const userId = String(body2 && body2.userId || "");
          if (!messageId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          const msg = await env.DB.prepare("SELECT conversation_id, sender_id FROM messages WHERE id = ?").bind(messageId).first();
          if (!msg)
            return json({ error: "Message not found" }, 404, origin);
          if (!await chatMember(msg.conversation_id, userId))
            return json({ error: "Not a member" }, 403, origin);
          if (msg.sender_id !== userId) {
            return json({ error: "You can only unsend your own messages" }, 403, origin);
          }
          await env.DB.batch([
            env.DB.prepare("DELETE FROM message_reactions WHERE message_id = ?").bind(messageId),
            env.DB.prepare("DELETE FROM message_replies WHERE message_id = ? OR parent_id = ?").bind(messageId, messageId),
            env.DB.prepare("DELETE FROM message_edits WHERE message_id = ?").bind(messageId),
            env.DB.prepare("DELETE FROM message_deletions WHERE message_id = ?").bind(messageId),
            env.DB.prepare("DELETE FROM messages WHERE id = ? AND sender_id = ?").bind(messageId, userId),
          ]);
          return json({ ok: true, deleted: true, forEveryone: !!(body2 && body2.forEveryone) }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/chat-reply") {
          const body2 = await request.json();
          const messageId = String(body2 && body2.messageId || "");
          const parentId = String(body2 && body2.parentId || "");
          const userId = String(body2 && body2.userId || "");
          if (!messageId || !parentId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          const [child, parent] = await Promise.all([
            env.DB.prepare("SELECT conversation_id, sender_id FROM messages WHERE id = ?").bind(messageId).first(),
            env.DB.prepare("SELECT conversation_id FROM messages WHERE id = ?").bind(parentId).first()
          ]);
          if (!child || !parent || child.conversation_id !== parent.conversation_id)
            return json({ error: "Invalid reply" }, 400, origin);
          if (child.sender_id !== userId || !await chatMember(child.conversation_id, userId))
            return json({ error: "Not a member" }, 403, origin);
          await env.DB.prepare(
            "INSERT INTO message_replies (message_id, parent_id, created_at) VALUES (?, ?, ?) ON CONFLICT(message_id) DO UPDATE SET parent_id = excluded.parent_id"
          ).bind(messageId, parentId, Date.now()).run();
          return json({ ok: true }, 200, origin);
        }
        if (request.method === "GET" && url.pathname === "/admin/chat-prefs-list") {
          const userId = url.searchParams.get("userId") || "";
          if (!userId)
            return json({ error: "Missing user" }, 400, origin);
          const { results } = await env.DB.prepare(
            `SELECT p.conversation_id, p.pinned, p.archived, COALESCE(cp.is_muted, 0) AS muted
               FROM conversation_prefs p
               LEFT JOIN conversation_participants cp
                 ON cp.conversation_id = p.conversation_id AND cp.user_id = p.user_id
              WHERE p.user_id = ?`
          ).bind(userId).all();
          const items = (results || []).map((r) => ({
            conversationId: r.conversation_id,
            pinned: !!r.pinned,
            archived: !!r.archived,
            muted: !!r.muted
          }));
          const { results: parts } = await env.DB.prepare(
            "SELECT conversation_id FROM conversation_participants WHERE user_id = ? AND COALESCE(is_muted, 0) = 1"
          ).bind(userId).all();
          const byId = {};
          items.forEach((i) => {
            byId[i.conversationId] = i;
          });
          (parts || []).forEach((p2) => {
            if (!byId[p2.conversation_id]) {
              byId[p2.conversation_id] = { conversationId: p2.conversation_id, pinned: false, archived: false, muted: true };
              items.push(byId[p2.conversation_id]);
            }
          });
          return json({ items }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/chat-prefs") {
          const body2 = await request.json();
          const conversationId = String(body2 && body2.conversationId || "");
          const userId = String(body2 && body2.userId || "");
          if (!conversationId || !userId)
            return json({ error: "Missing fields" }, 400, origin);
          if (!await chatMember(conversationId, userId))
            return json({ error: "Not a member" }, 403, origin);
          const has = /* @__PURE__ */ __name((k) => body2 && Object.prototype.hasOwnProperty.call(body2, k), "has");
          const pinned = has("pinned") ? body2.pinned ? 1 : 0 : null;
          const archived = has("archived") ? body2.archived ? 1 : 0 : null;
          await env.DB.prepare(
            `INSERT INTO conversation_prefs (conversation_id, user_id, pinned, archived, updated_at)
             VALUES (?, ?, COALESCE(?, 0), COALESCE(?, 0), ?)
             ON CONFLICT(conversation_id, user_id) DO UPDATE SET
               pinned = COALESCE(?, conversation_prefs.pinned),
               archived = COALESCE(?, conversation_prefs.archived),
               updated_at = excluded.updated_at`
          ).bind(conversationId, userId, pinned, archived, Date.now(), pinned, archived).run();
          if (has("muted")) {
            await env.DB.prepare(
              "UPDATE conversation_participants SET is_muted = ? WHERE conversation_id = ? AND user_id = ?"
            ).bind(body2.muted ? 1 : 0, conversationId, userId).run();
          }
          const pref = await env.DB.prepare(
            "SELECT pinned, archived FROM conversation_prefs WHERE conversation_id = ? AND user_id = ?"
          ).bind(conversationId, userId).first();
          const part = await env.DB.prepare(
            "SELECT is_muted FROM conversation_participants WHERE conversation_id = ? AND user_id = ?"
          ).bind(conversationId, userId).first();
          return json({
            pinned: !!(pref && pref.pinned),
            archived: !!(pref && pref.archived),
            muted: !!(part && part.is_muted)
          }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/text-post") {
          const body2 = await request.json();
          const userId = String(body2 && body2.userId || "");
          const caption = String(body2 && body2.caption || "").trim();
          if (!userId || !caption)
            return json({ error: "Caption required" }, 400, origin);
          const cleanHex = (v, fallback) => /^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v).toLowerCase() : fallback;
          const textBg = body2 && body2.textBg ? cleanHex(body2.textBg, null) : null;
          const textColor = body2 && body2.textColor ? cleanHex(body2.textColor, null) : null;
          const now = Date.now();
          const id = newId(now);
          await env.DB.prepare(
            "INSERT INTO posts (id, user_id, caption, like_count, comment_count, is_archived, created_at, updated_at, text_bg, text_color) VALUES (?, ?, ?, 0, 0, 0, ?, ?, ?, ?)"
          ).bind(id, userId, caption, now, now, textBg, textColor).run();
          return json({ post: { id, caption, media: [], textBg, textColor, createdAt: new Date(now).toISOString() } }, 201, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/notify") {
          return json(await notifyAll(env, await request.json()), 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/run-verify") {
          return json({ ok: true, processed: await notifyVerified(env) }, 200, origin);
        }
        if (request.method === "GET" && url.pathname === "/admin/email-failures") {
          return await adminEmailHistory(env, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/send-template") {
          const body2 = await request.json();
          const template = findTemplate(String(body2?.template || ""));
          if (!template || typeof body2?.userId !== "string" || !body2.userId) {
            return json({ error: "Choose a template and recipient" }, 400, origin);
          }
          const person = await env.DB.prepare(
            "SELECT id, username, email, full_name FROM users WHERE id = ? AND status = 'active'"
          ).bind(body2.userId).first();
          if (!person) return json({ error: "Recipient is no longer active" }, 404, origin);
          let reason = "Missing or invalid email address";
          if (isValidEmail(person.email)) {
            try {
              const outcome = await sendTemplate(env, template.key, person.email, {
                name: person.full_name, username: person.username, email: person.email
              });
              if (outcome.sent) return json({ sent: true }, 200, origin);
              if (outcome.reason === "unsubscribed") return json({ sent: false, skipped: true }, 200, origin);
              reason = "Recipient is not eligible for this template";
            } catch {
              reason = "Email could not be sent";
            }
          }
          const failure = await recordAdminEmailFailure(env, person, template.key, reason);
          return json({ sent: false, failure }, 200, origin);
        }
        if (request.method === "POST" && url.pathname === "/admin/send") {
          const body2 = await request.json();
          return json(await sendBroadcast(env, body2), 200, origin);
        }
        return json({ error: "Not found" }, 404, origin);
      }
      if (request.method === "GET" && url.pathname === "/notification") {
        const id = url.searchParams.get("id") || "";
        const row = await env.DB.prepare(
          "SELECT id, title, body, type, created_at FROM notification_details WHERE id = ? LIMIT 1"
        ).bind(id).first();
        if (!row)
          return json({ error: "Not found" }, 404, origin);
        return json({ notification: row }, 200, origin);
      }
      if (request.method !== "POST")
        return json({ error: "Method not allowed" }, 405, origin);
      let body = null;
      try {
        body = await request.json();
      } catch (e) {
        return json({ error: "Invalid JSON" }, 400, origin);
      }
      if (url.pathname === "/send" || url.pathname === "/notify") {
        if (!isAdmin(request, env)) return json({ error: "Unauthorized" }, 401, origin);
        const template = String(body && body.template || "");
        if (!findTemplate(template)) return json({ error: "Unknown template" }, 400, origin);
        if (url.pathname === "/notify") {
          const userId = String(body && body.userId || "");
          if (!userId) return json({ error: "userId is required" }, 400, origin);
          return json(await sendTemplateToUser(env, template, userId, body && body.data), 200, origin);
        }
        const to = String(body && body.to || "").trim();
        if (!isValidEmail(to)) return json({ error: "Invalid email" }, 400, origin);
        return json(await sendTemplate(env, template, to, body && body.data), 200, origin);
      }
      if (url.pathname === "/send-reset") {
        const email = (body && body.email ? String(body.email) : "").trim().toLowerCase();
        if (!isValidEmail(email))
          return json({ error: "Invalid email" }, 400, origin);
        return json(await sendReset(env, email), 200, origin);
      }
      if (url.pathname === "/send-verify") {
        const email = (body && body.email ? String(body.email) : "").trim().toLowerCase();
        if (!isValidEmail(email))
          return json({ error: "Invalid email" }, 400, origin);
        return json(await sendVerifyEmail(env, email), 200, origin);
      }
      if (url.pathname === "/verify-email") {
        try {
          const result = await consumeVerifyToken(env, String(body && body.token || ""));
          if (result && result.email) {
            const message = renderEmail("email_confirmed", { name: result.name, username: result.username, email: result.email });
            ctx.waitUntil(Promise.resolve().then(() => env.EMAIL.send({
              to: result.email, from: FROM, subject: message.subject, html: message.html, text: message.text
            })).catch(() => console.error("email_confirmation_delivery_failed")));
          }
          return json({ ok: true, username: result.username || null }, 200, origin);
        } catch (error) {
          return json({ ok: false, error: error.message }, 400, origin);
        }
      }
      if (url.pathname === "/test") {
        const email = (body && body.email ? String(body.email) : "").trim();
        if (!isValidEmail(email))
          return json({ error: "Invalid email" }, 400, origin);
        const mail2 = renderEmail("announcement", { name: "there", title: "ALIX email test", body: "Email sending works from alix@alphaandomegacollege.org. This is a test message from the ALIX email service.", link: APP_ORIGIN, ctaLabel: "Open ALIX" });
        const res = await env.EMAIL.send({ to: email, from: FROM, ...mail2 });
        return json({ ok: true, messageId: res.messageId }, 200, origin);
      }
      return json({ error: "Not found" }, 404, origin);
    } catch (error) {
      return json(
        { ok: false, error: String(error && error.message ? error.message : error) },
        500,
        origin
      );
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(notifyVerified(env));
  }
};
export {
  src_default as default
};
