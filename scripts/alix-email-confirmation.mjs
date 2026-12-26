// Apply to the deployed alix-email Worker snapshot; fail closed if its layout differs.
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output || input === output) throw new Error('Pass distinct source and output paths');
let source = readFileSync(input, 'utf8');
function replace(before, after) {
  if (source.split(before).length !== 2) throw new Error('Unexpected email Worker layout: ' + before.slice(0, 70));
  source = source.replace(before, () => after);
}

replace('var TEMPLATES = T;', `
add(61, "security", "email_confirmed", "Email address confirmed", () => "Your ALIX email address is confirmed", (d) => mail(d, {
  badge: "Account security",
  category: "security",
  preheader: "Your email address is confirmed. No further action is needed.",
  inner: \`\${eyebrow("Email confirmation")}
    \${h1("Your email address is confirmed")}
    \${p(\`Hi \${esc(first(d.name) || "there")}, you confirmed the email address for your ALIX account.\`)}
    \${detailsPanel("Account details", [["Username", d.username ? "@" + d.username : ""], ["Email address", d.email || ""]])}
    \${p("Email confirmation does not grant a profile verification badge.", { muted: true })}
    \${button(SITE, "Open ALIX")}
    \${noteText("If you did not make this change, contact ALIX support.")}\`,
  text: ["Your ALIX email address is confirmed. No further action is needed.",
    "Email confirmation does not grant a profile verification badge.",
    "If you did not make this change, contact ALIX support."],
  action: "Open ALIX",
  url: SITE
}));
var TEMPLATES = T;`);
replace('async fetch(request, env) {', 'async fetch(request, env, ctx) {');
replace(`            env.EMAIL.send({ to: result.email, from: FROM, ...renderEmail("account_verified", { name: result.name, username: result.username, email: result.email }) }).catch(() => {
            });`, `            const message = renderEmail("email_confirmed", { name: result.name, username: result.username, email: result.email });
            ctx.waitUntil(Promise.resolve().then(() => env.EMAIL.send({
              to: result.email, from: FROM, subject: message.subject, html: message.html, text: message.text
            })).catch(() => console.error("email_confirmation_delivery_failed")));`);

replace('  const mail2 = renderEmail(template, data || {});', `  const mail2 = renderEmail(template, data || {});
  if (mail2.template === "account_verified") {
    const recipient = await env.DB.prepare("SELECT 1 FROM users WHERE lower(email) = lower(?) AND is_verified = 1 AND status = 'active' LIMIT 1").bind(to).first();
    if (!recipient) return { ok: false, sent: false, error: "The recipient does not have an approved profile badge." };
  }`);
replace('A blue check badge now appears', 'A verification badge now appears');
replace('The blue badge now appears', 'The verification badge now appears');

replace('surface: "#EDF6F3"', 'surface: "#F2F5F8"');
replace('padding:30px 40px 20px 40px', 'padding:24px 40px;background-color:#F8FAFC');
replace('Connect \\u2022 Share \\u2022 Grow"))}</div>', 'Account communications"))}</div>');
replace('border-top:5px solid ${C.green};border-radius:20px', 'border-top:4px solid ${C.navy};border-radius:14px');
replace('padding:32px 40px 28px 40px', 'padding:32px 40px 32px 40px');
replace('padding:22px 40px 8px 40px', 'padding:20px 40px 24px;background-color:#F8FAFC');
const footerImage = source.indexOf('      <img src="${CURVE}"');
if (footerImage < 0) throw new Error('Missing legacy footer art');
replace(`  <tr>
    <td align="center" style="padding:18px 0 0 0">
      <img src="\${CURVE}" width="600" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0" />
    </td>
  </tr>\`;`, '\x60;');
replace('var CURVE = SITE + "/email-brand-curve.png";\n', '');
replace('Email design system \\xB7 60 templates', 'Email templates');
writeFileSync(output, source);
