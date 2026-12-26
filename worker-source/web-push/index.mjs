import { buildPushPayload } from '@block65/webcrypto-web-push';

export function pushKeys(env) {
  const { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey, VAPID_SUBJECT: subject } = env;
  if (!/^B[A-Za-z0-9_-]{86}$/.test(publicKey || '') ||
      !/^[A-Za-z0-9_-]{43}$/.test(privateKey || '') ||
      !/^(mailto:|https:\/\/).+/.test(subject || '')) return null;
  return { publicKey, privateKey, subject };
}

// Only browser-operated push services are valid outbound destinations.
export function pushEndpoint(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash) return null;
    const host = url.hostname;
    if ((host.endsWith('.push.apple.com') ||
        host === 'updates.push.services.mozilla.com' ||
        host === 'push.services.mozilla.com') && url.pathname.length > 1) return url.href;
    if (host === 'fcm.googleapis.com' && /^\/(?:fcm\/send|wp)\/.+/.test(url.pathname)) return url.href;
  } catch {}
  return null;
}

export async function sendWebPush(env, targets, event, conversationId = null) {
  const keys = pushKeys(env);
  if (!keys || !targets.length) return;
  try {
    for (let i = 0; i < targets.length; i += 10) {
      const ids = targets.slice(i, i + 10);
      const rows = await env.DB.prepare(`
        SELECT s.endpoint,s.p256dh,s.auth,s.session_id,s.updated_at
          FROM web_push_subscriptions s
          JOIN sessions ses ON ses.id=s.session_id AND ses.user_id=s.user_id
          JOIN users u ON u.id=s.user_id AND u.status='active'
         WHERE s.user_id IN (${ids.map(() => '?').join(',')})
           AND ses.revoked_at IS NULL AND ses.expires_at > ?
           AND (? IS NULL OR EXISTS (
              SELECT 1 FROM conversation_participants cp
              LEFT JOIN notification_preferences np ON np.user_id=cp.user_id
              WHERE cp.conversation_id=? AND cp.user_id=s.user_id
                AND cp.is_muted=0 AND COALESCE(np.notify_messages,1)=1))
         ORDER BY s.updated_at DESC
      `).bind(...ids, Date.now(), conversationId, conversationId).all();
      for (let j = 0; j < rows.results.length; j += 8) {
        await Promise.all(rows.results.slice(j, j + 8).map(async (row) => {
          const endpoint = pushEndpoint(row.endpoint);
          if (!endpoint) return;
          try {
            const request = await buildPushPayload({
              data: JSON.stringify(event),
              options: { ttl: event.kind === 'incoming_call' ? 35 : 900 },
            }, { endpoint, expirationTime: null, keys: { p256dh: row.p256dh, auth: row.auth } }, keys);
            const response = await fetch(endpoint, { ...request, redirect: 'manual', signal: AbortSignal.timeout(5000) });
            if (response.status === 404 || response.status === 410) {
              await env.DB.prepare('DELETE FROM web_push_subscriptions WHERE endpoint=? AND session_id=? AND updated_at=?')
                .bind(row.endpoint, row.session_id, row.updated_at).run();
            } else if (!response.ok) {
              console.warn('web_push_provider_status', response.status);
            }
          } catch {
            console.warn('web_push_delivery_failed');
          }
        }));
      }
    }
  } catch {
    console.warn('web_push_lookup_failed');
  }
}
