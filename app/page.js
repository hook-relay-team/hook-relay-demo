'use client';

import { useEffect, useState } from 'react';

const pretty = (text) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
};

export default function Home() {
  const [eventType, setEventType] = useState('invoice.paid');
  const [payload, setPayload] = useState('{\n  "invoiceId": "inv_demo",\n  "amount": 4900\n}');
  const [result, setResult] = useState('');
  const [sending, setSending] = useState(false);
  const [inbox, setInbox] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/webhooks');
        if (res.ok) setInbox(await res.json());
      } catch {
        // server restarting: the next tick tries again
      }
    };
    load();
    const timer = setInterval(load, 2000);
    return () => clearInterval(timer);
  }, []);

  const send = async (e) => {
    e.preventDefault();
    let parsed;
    try {
      parsed = JSON.parse(payload);
    } catch {
      setResult('Payload is not valid JSON');
      return;
    }
    setSending(true);
    setResult('Sending...');
    try {
      const res = await fetch('/api/send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ eventType, payload: parsed }),
      });
      setResult(JSON.stringify(await res.json(), null, 2));
    } catch (err) {
      setResult(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <main>
      <section>
        <h1>Send an event</h1>
        <form onSubmit={send}>
          <label>
            Event type
            <input value={eventType} onChange={(e) => setEventType(e.target.value)} required />
          </label>
          <label>
            Payload (JSON object)
            <textarea rows={8} value={payload} onChange={(e) => setPayload(e.target.value)} />
          </label>
          <button disabled={sending}>Send through HookRelay</button>
        </form>
        <pre aria-live="polite">{result}</pre>
      </section>

      <section>
        <h1>Webhooks received</h1>
        {inbox && !inbox.secretConfigured && (
          <p>No signing secret set, so signatures are not checked.</p>
        )}
        {!inbox?.received.length && <p>Nothing yet.</p>}
        {inbox?.received.map((r) => (
          <article key={r.key} className={r.status === 200 ? '' : 'bad'}>
            <strong>
              {new Date(r.receivedAt).toLocaleTimeString()} | signature {r.check} | answered{' '}
              {r.status}
              {r.repeat && ' | repeat delivery'}
            </strong>
            <pre>{pretty(r.body)}</pre>
            <details>
              <summary>Headers</summary>
              <pre>{JSON.stringify(r.headers, null, 2)}</pre>
            </details>
          </article>
        ))}
      </section>
    </main>
  );
}
