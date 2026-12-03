import { localOnly } from '../../../lib/local.js';

const fail = (error, status) => Response.json({ error }, { status });

// Server-side proxy, so the API key never reaches the browser.
export async function POST(request) {
  // const blocked = localOnly(request);
  // if (blocked) return blocked;
  // Requiring JSON forces a CORS preflight, so other websites cannot post here.
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return fail('Expected application/json', 415);
  }
  const { HOOKRELAY_API_URL: url, HOOKRELAY_API_KEY: key } = process.env;
  if (!url || !key) return fail('Set HOOKRELAY_API_URL and HOOKRELAY_API_KEY in .env.local', 500);

  const input = await request.json().catch(() => null);
  const { eventType, payload } = input ?? {};
  if (!eventType || typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return fail('eventType and a JSON object payload are required', 400);
  }

  try {
    const res = await fetch(new URL('/api/v1/events', url), {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ eventType, payload }),
      signal: AbortSignal.timeout(90_000), // a sleeping free host can take a while to wake
    });
    return Response.json({ status: res.status, response: await res.json() }, { status: res.status });
  } catch (err) {
    return fail(`Could not reach HookRelay: ${err.message}`, 502);
  }
}
