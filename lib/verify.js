import { createHmac, timingSafeEqual } from 'node:crypto';

// Standard Webhooks: HMAC-SHA256 over "<id>.<timestamp>.<raw body>", keyed by the base64 part of whsec_.
export function verifySignature(secret, { id, timestamp, signature }, body, now = Date.now()) {
  const ts = Number(timestamp);
  if (!id || !signature || !Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = Buffer.from(
    `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${body}`).digest('base64')}`,
  );
  // Two space-separated signatures arrive while a secret is being rotated.
  return signature.split(' ').some((given) => {
    const buf = Buffer.from(given);
    return buf.length === expected.length && timingSafeEqual(buf, expected);
  });
}
