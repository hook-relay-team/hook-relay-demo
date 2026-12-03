import { localOnly } from "../../../lib/local.js";
import { verifySignature } from "../../../lib/verify.js";

export const dynamic = "force-dynamic";

// shortcut: in-memory and per process, lost on restart; use a database to deploy this serverless.
const received = (globalThis.receivedWebhooks ??= []);

export async function POST(request) {
  if (Number(request.headers.get("content-length")) > 512 * 1024) {
    return Response.json({ error: "Too large" }, { status: 413 });
  }
  const body = await request.text(); // raw bytes: the signature covers them exactly
  const id = request.headers.get("webhook-id");
  const timestamp = request.headers.get("webhook-timestamp");
  const signature = request.headers.get("webhook-signature");
  const secret = process.env.HOOKRELAY_WEBHOOK_SECRET;

  const check =
    !secret ? "unchecked"
    : verifySignature(secret, { id, timestamp, signature }, body) ? "verified"
    : "invalid";
  // ?fail=1 on the endpoint URL makes this receiver fail, to watch HookRelay retry.
  const status =
    check === "invalid" ? 401
    : new URL(request.url).searchParams.has("fail") ? 500
    : 200;

  received.unshift({
    key: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    id,
    check,
    status,
    repeat: id !== null && received.some((r) => r.id === id),
    headers: {
      "webhook-id": id,
      "webhook-timestamp": timestamp,
      "webhook-signature": signature,
    },
    body,
  });
  received.length = Math.min(received.length, 50);

  return Response.json({ received: status === 200 }, { status });
}

export function GET(request) {
  return (
    // localOnly(request) ??
    Response.json({
      secretConfigured: Boolean(process.env.HOOKRELAY_WEBHOOK_SECRET),
      received,
    })
  );
}
