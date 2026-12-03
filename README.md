# HookRelay demo

A small Next.js app that shows [HookRelay](https://github.com/hook-relay-team/HookRelay) working from both sides:

- **Send:** a form that calls `POST /api/v1/events` (the API key stays on the server).
- **Receive:** `POST /api/webhooks` verifies the signature, and the page lists every request HookRelay made.

## Run

Needs Node.js 22+.

```bash
npm install
cp .env.example .env.local   # fill in the values, see below
npm run dev                  # http://localhost:3000
```

Restart `npm run dev` after editing `.env.local`. `npm test` checks the signature verifier.

## Connect it to HookRelay

1. In HookRelay, create a project.
2. **API keys:** create one and set `HOOKRELAY_API_KEY`.
3. **Endpoints:** add one pointing at this app (see below). Leave its event types empty to receive everything.
4. Copy the endpoint's signing secret into `HOOKRELAY_WEBHOOK_SECRET`.
5. Set `HOOKRELAY_API_URL`, restart, and send an event from the page.

### With HookRelay running locally

Set `ALLOW_PRIVATE_TARGETS=true` in HookRelay's `backend/.env`, run its API **and worker**, and use
`http://127.0.0.1:3000/api/webhooks` as the endpoint URL.

### With the deployed HookRelay

It cannot reach your machine, so open a tunnel:

```bash
ngrok http 127.0.0.1:3000
```

Use `https://<your-ngrok-host>/api/webhooks` as the endpoint URL, and
`HOOKRELAY_API_URL=https://hookrelay-oaql.onrender.com`. Keep browsing the page on
`http://localhost:3000`: sending and the received list are refused through the tunnel, so strangers
cannot use your API key or read your events.

## Show a retry

Add `?fail=1` to the endpoint URL. The receiver answers 500 and HookRelay retries after about
5 seconds, then 5 minutes. Remove it to let the next attempt succeed.

## Limits

Received events are kept in memory (last 50) and disappear on restart. This is meant to run on your
machine, not on serverless hosting.
