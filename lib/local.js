// Only /api/webhooks (POST) is meant to be reached through a tunnel. Everything that reads events
// or spends the API key is refused unless the browser addressed this machine directly.
export function localOnly(request) {
  const host = request.headers.get('host') ?? '';
  if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return null;
  return Response.json({ error: 'Only available on localhost' }, { status: 403 });
}
