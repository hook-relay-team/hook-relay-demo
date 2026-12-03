import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { verifySignature } from './verify.js';

const key = Buffer.from('0123456789abcdef01234567');
const secret = `whsec_${key.toString('base64')}`;
const now = 1_800_000_000_000;
const body = '{"id":"e1","data":{"amount":1}}';
const headers = {
  id: 'msg_1',
  timestamp: String(now / 1000),
  signature: `v1,${createHmac('sha256', key).update(`msg_1.${now / 1000}.${body}`).digest('base64')}`,
};

test('accepts a genuine signature, alone or beside a rotated one', () => {
  assert.equal(verifySignature(secret, headers, body, now), true);
  const rotating = { ...headers, signature: `v1,AAAA ${headers.signature}` };
  assert.equal(verifySignature(secret, rotating, body, now), true);
});

test('rejects tampering, a wrong secret, stale timestamps and missing headers', () => {
  assert.equal(verifySignature(secret, headers, body.replace('1}', '2}'), now), false);
  assert.equal(verifySignature('whsec_d3Jvbmc=', headers, body, now), false);
  assert.equal(verifySignature(secret, headers, body, now + 301_000), false);
  assert.equal(verifySignature(secret, { ...headers, signature: null }, body, now), false);
  assert.equal(verifySignature(secret, { ...headers, id: 'msg_2' }, body, now), false);
});
