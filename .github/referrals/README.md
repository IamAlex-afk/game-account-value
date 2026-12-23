The site serves static pages. The optional Worker handles only
`https://gameaccountvalue.com/r/*` on an already proxied hostname.
Its deployment and route binding are separate, owner-approved operations.
No deployment workflow or production credentials are included.

Set RESOLVER_ORIGIN to the approved backend HTTPS origin (no path or trailing
slash), and BOT_USERNAME to the Mini App username without @. The backend must
already implement HEAD /r/<alias> with a fresh 302 or 404 and bypass caches
at its own ingress. The edge forwards only the path. Route this prefix only,
use fail-closed routing and bypass CDN caching for the prefix. No redirects
are persisted at the edge. Unknown aliases return 404; origin failures return
503 with no alternate destination. Removing the Worker route restores Pages
handling. Public paths and aliases are visible to hosting infrastructure.

In staging, confirm that approved, expired and revoked aliases have the expected
HTTP status and that the final Location exactly matches Telegram's issued URL.
Check the site root, one localized calculator and the sitemap separately.
