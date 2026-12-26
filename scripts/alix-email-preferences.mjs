// Apply to a checked-out copy of the alix-email Worker and stage it separately.
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
if (!input || !output || input === output) throw new Error('Pass distinct source and output paths');
let source = readFileSync(input, 'utf8');
function replace(before, after) {
  if (source.split(before).length !== 2) throw new Error('Unexpected email Worker layout: ' + before.slice(0, 45));
  source = source.replace(before, () => after);
}

replace('  if (opts.marketing) links.push(["Unsubscribe", opts.unsubscribeUrl || SITE + "/settings/notifications"]);',
  '  links.push(["Unsubscribe from optional emails", SITE + "/unsubscribe"]);');
replace('  if (opts.marketing) lines.push(`Unsubscribe: ${opts.unsubscribeUrl || SITE + "/settings/notifications"}`);',
  '  lines.push(`Unsubscribe from optional emails: ${SITE}/unsubscribe`);');
source = source.replaceAll('SITE + "/settings/notifications"', 'SITE + "/unsubscribe"');
replace('surface: "#F3F7FB"', 'surface: "#EDF6F3"');
replace('padding:0 12px 36px 12px', 'padding:28px 12px 36px 12px');
replace('border:1px solid ${C.border};border-radius:16px;overflow:hidden', 'border:1px solid ${C.border};border-top:5px solid ${C.green};border-radius:20px;overflow:hidden');
replace('width="100%" class="body" style="background-color:${C.white}"',
  'width="100%" class="body" style="background-color:${C.surface}"');

replace('async function sendBroadcast(env, body) {', `async function maySendOptionalEmail(env, to) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS email_unsubscribes (user_id TEXT PRIMARY KEY, created_at INTEGER NOT NULL)").run();
  const optedOut = await env.DB.prepare(
    "SELECT 1 FROM email_unsubscribes e JOIN users u ON u.id = e.user_id WHERE lower(u.email) = lower(?) LIMIT 1"
  ).bind(to).first();
  return !optedOut;
}
async function sendBroadcast(env, body) {`);
replace('  let failed = 0;\n  for (const person of recipients) {\n    try {\n      const mail2 = renderEmail("announcement",',
  '  let failed = 0;\n  let skipped = 0;\n  for (const person of recipients) {\n    try {\n      if (!(await maySendOptionalEmail(env, person.email))) { skipped += 1; continue; }\n      const mail2 = renderEmail("announcement",');
replace('  return { ok: true, sent, failed, total: recipients.length };',
  '  return { ok: true, sent, failed, skipped, total: recipients.length };');
replace('  const mail2 = renderEmail(template, data || {});',
  '  const mail2 = renderEmail(template, data || {});\n  if ((mail2.marketing || mail2.template === "announcement") && !(await maySendOptionalEmail(env, to))) return { ok: true, sent: false, reason: "unsubscribed" };');
writeFileSync(output, source);
