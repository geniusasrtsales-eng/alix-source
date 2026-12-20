import type { Env } from '../types.js';

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

function b64urlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

function bytesToB64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function hkdf(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

/** AES-128-GCM encrypts a Web Push payload per RFC 8291 (aes128gcm). */
async function encryptPayload(
  p256dh: Uint8Array,
  authSecret: Uint8Array,
  plaintext: Uint8Array
): Promise<Uint8Array> {
  const local = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as unknown as CryptoKeyPair;
  const localPublic = new Uint8Array(await (crypto.subtle.exportKey as any)('raw', local.publicKey));
  const uaPublic = (await (crypto.subtle.importKey as any)(
    'raw',
    p256dh,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  )) as CryptoKey;
  const shared = new Uint8Array(
    await (crypto.subtle.deriveBits as any)(
      { name: 'ECDH', public: uaPublic },
      local.privateKey,
      256
    )
  );

  const info = concat(new TextEncoder().encode('WebPush: info\0'), p256dh, localPublic);
  const ikm = await hkdf(shared, authSecret, info, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, new TextEncoder().encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(ikm, salt, new TextEncoder().encode('Content-Encoding: nonce\0'), 12);

  const record = concat(plaintext, new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, record)
  );

  const header = new Uint8Array(21 + localPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = localPublic.length;
  header.set(localPublic, 21);

  return concat(header, ciphertext);
}

async function vapidAuthorization(
  endpoint: string,
  publicKey: string,
  privateKey: string,
  subject: string
): Promise<string> {
  const pub = b64urlToBytes(publicKey);
  const x = bytesToB64url(pub.slice(1, 33));
  const y = bytesToB64url(pub.slice(33, 65));
  const privateScalar = b64urlToBytes(privateKey);

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d: bytesToB64url(privateScalar), x, y },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const audience = new URL(endpoint).origin;
  const header = bytesToB64url(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = bytesToB64url(
    new TextEncoder().encode(
      JSON.stringify({
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
        sub: subject,
      })
    )
  );
  const signingInput = new TextEncoder().encode(`${header}.${payload}`);
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, signingInput)
  );

  return `vapid t=${header}.${payload}.${bytesToB64url(signature)}, k=${publicKey}`;
}

export async function saveSubscription(
  env: Env,
  userId: string,
  input: PushSubscriptionInput,
  userAgent: string
): Promise<void> {
  await env.DB.prepare(
    `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id,
       p256dh = excluded.p256dh, auth = excluded.auth, revoked_at = NULL`
  )
    .bind(crypto.randomUUID(), userId, input.endpoint, input.keys.p256dh, input.keys.auth, userAgent.slice(0, 300))
    .run();
}

export async function revokeSubscription(env: Env, userId: string, endpoint: string): Promise<void> {
  await env.DB.prepare(
    'UPDATE push_subscriptions SET revoked_at = ? WHERE endpoint = ? AND user_id = ?'
  )
    .bind(new Date().toISOString(), endpoint, userId)
    .run();
}

/**
 * Sends a real Web Push notification to every registered device. Returns the
 * number of subscriptions accepted by the push service. Dead endpoints
 * (404/410) are revoked automatically.
 */
export async function sendPushToUser(
  env: Env,
  userId: string,
  payload: { title: string; body: string; url?: string; tag?: string }
): Promise<number> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return 0;

  const subscriptions = await env.DB.prepare(
    'SELECT id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ? AND revoked_at IS NULL'
  )
    .bind(userId)
    .all<{ id: string; endpoint: string; p256dh: string; auth: string }>();

  let delivered = 0;
  await Promise.all(
    subscriptions.results.map(async (subscription) => {
      try {
        const body = await encryptPayload(
          b64urlToBytes(subscription.p256dh),
          b64urlToBytes(subscription.auth),
          new TextEncoder().encode(JSON.stringify(payload))
        );
        const authorization = await vapidAuthorization(
          subscription.endpoint,
          env.VAPID_PUBLIC_KEY!,
          env.VAPID_PRIVATE_KEY!,
          env.VAPID_SUBJECT || 'mailto:no-reply@alix.social'
        );

        const response = await fetch(subscription.endpoint, {
          method: 'POST',
          headers: {
            Authorization: authorization,
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            TTL: '86400',
            Urgency: 'normal',
          },
          body,
        });

        if (response.ok) {
          delivered++;
          await env.DB.prepare('UPDATE push_subscriptions SET last_used_at = ? WHERE id = ?')
            .bind(new Date().toISOString(), subscription.id)
            .run();
        } else if (response.status === 404 || response.status === 410) {
          await env.DB.prepare('UPDATE push_subscriptions SET revoked_at = ? WHERE id = ?')
            .bind(new Date().toISOString(), subscription.id)
            .run();
        }
      } catch (err) {
        console.error('Web Push delivery failed', (err as Error).message);
      }
    })
  );

  return delivered;
}
