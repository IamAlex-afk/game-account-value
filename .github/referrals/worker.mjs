// Only the operator-configured resolver knows which aliases have been reviewed.
const publicOrigin = 'https://gameaccountvalue.com';
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
};
function reply(status, extra) {
  return new Response(null, {status, headers: {...headers, ...extra}});
}

export async function resolve(request, env, upstream = fetch) {
  const incoming = new URL(request.url);
  if (incoming.origin !== publicOrigin || !/^\/r\/[a-z0-9][a-z0-9_-]{2,31}$/i.test(incoming.pathname)) {
    return reply(404);
  }
  if (!['GET', 'HEAD'].includes(request.method)) return reply(405, {Allow: 'GET, HEAD'});
  try {
    const origin = new URL(env.RESOLVER_ORIGIN);
    if (origin.protocol !== 'https:' || origin.origin === publicOrigin ||
        origin.origin !== env.RESOLVER_ORIGIN || !/^[a-z0-9_]{3,32}$/i.test(env.BOT_USERNAME ?? '')) {
      return reply(503);
    }
    // Fresh request: no browser headers, query, credentials or request body.
    const res = await upstream(origin.origin + incoming.pathname, {
      method: 'HEAD', redirect: 'manual', cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 404 || res.status === 410) return reply(404);
    if (res.status !== 302) return reply(503);
    const location = res.headers.get('Location') ?? '';
    const match = /^https:\/\/t\.me\/([A-Za-z0-9_]+)\?(?:ref=|start=_tgr_)([A-Za-z0-9_-]{1,256})$/.exec(location);
    if (!match || match[1].toLowerCase() !== env.BOT_USERNAME.toLowerCase()) return reply(503);
    return reply(302, {Location: location});
  } catch {
    return reply(503);
  }
}
export default {fetch(request, env) { return resolve(request, env); }};
