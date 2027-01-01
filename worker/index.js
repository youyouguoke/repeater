// Cloudflare Worker: serves the SPA assets and the site's event endpoint.
// The events table shipsite_events lives in the D1 database bound as DB
// (wrangler.jsonc d1_databases, migrated by migrations/0001_shipsite_events.sql).
// The route must never throw on a missing binding (503 instead), and every
// other request falls through to the static assets with SPA fallback.

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/
// Names only the Worker's own payment code may write.
const RESERVED = new Set([
  'purchase',
  'refund',
  'paid_task',
  'checkout_started',
  'checkout_completed',
  'checkout_expired',
  'payment_failed',
  'checkout_error',
])

// The owner's analyticsTags, seeded by migrations/0005_analytics_settings_ga4_gtm.sql.
// Served as the fallback when the site_settings row is absent.
const DEFAULT_ANALYTICS_TAGS = {
  ga4: 'G-9QL6RZ2NJD',
  clarity: 'zr7l5mnha8',
  cloudflare: '96fc737e454d43ca96d404cd5b096224',
  gtm: 'GTM-M3W8J8H6',
  plausible: { src: 'https://plausible.shipsolo.io/js/script.js', domain: 'repeater.online' },
}

function hexId(prefix) {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return prefix + hex
}

// Content-Security-Policy for the served pages: the SPA's own scripts plus the
// owner's analytics vendors (Plausible, Microsoft Clarity, Google Tag Manager,
// Cloudflare Web Analytics) and their reporting hosts.
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://www.googletagmanager.com https://*.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.clarity.ms https://static.cloudflareinsights.com https://plausible.shipsolo.io https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
  "connect-src 'self' https://plausible.shipsolo.io https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://stats.g.doubleclick.net https://www.googletagmanager.com https://*.googletagmanager.com https://region1.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://cloudflareinsights.com https://*.cloudflareinsights.com https://bauval.org https://araplhn.org",
  "img-src 'self' data: https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://region1.google-analytics.com https://stats.g.doubleclick.net https://www.clarity.ms https://*.clarity.ms https://cloudflareinsights.com https://*.cloudflareinsights.com https://plausible.shipsolo.io https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
  "frame-src 'self' https://www.googletagmanager.com https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
  "style-src 'self' 'unsafe-inline'",
].join('; ')

async function handleSettings(request, env) {
  if (request.method !== 'GET') {
    return json(405, { error: 'method_not_allowed' })
  }
  // No D1 bound: degrade gracefully instead of throwing.
  if (!env || !env.DB) {
    return json(503, { error: 'settings_unavailable' })
  }
  try {
    const row = await env.DB.prepare('SELECT value FROM site_settings WHERE key = ?')
      .bind('analyticsTags')
      .first()
    // Fall back to the seeded defaults when the row is absent or unreadable,
    // so the live page always loads the owner's tags.
    if (!row || typeof row.value !== 'string') {
      return json(200, { analyticsTags: DEFAULT_ANALYTICS_TAGS })
    }
    try {
      return json(200, { analyticsTags: JSON.parse(row.value) })
    } catch {
      return json(200, { analyticsTags: DEFAULT_ANALYTICS_TAGS })
    }
  } catch {
    return json(503, { error: 'settings_unavailable' })
  }
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'Content-Security-Policy': CSP,
    },
  })
}

const RATE_LIMIT = 600
const RATE_WINDOW_MS = 60000
const rateBuckets = new Map()
const UTM_KEYS = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'])
const DROP_KEYS = new Set([
  'email', 'e_mail', 'ip', 'ip_address', 'user_id', 'userid', 'uid', 'user',
  'cookie', 'token', 'password', 'query', 'url', 'href', 'raw_url', 'user_agent',
  'attempt_id', 'sid', 'phone', 'address', 'name',
])
const LABEL_RE = /^[a-z0-9][a-z0-9_.-]{0,39}$/
const VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/

function isEventsPath(request) {
  const url = new URL(request.url)
  const path = url.pathname.replace(/\/+$/, '') || '/'
  // URL decodes %5F, so /api/%5Fsite/events and /api/_site/events are the same route.
  if (path === '/api/_site/events') return true
  return request.url.indexOf('/api/%5Fsite/events') !== -1
}

function isProbeRequest(request) {
  const probe = request.headers.get('x-shipsite-probe')
  if (probe === '1' || probe === 'true') return true
  if (request.headers.get('x-shipsite-qa-visit')) return true
  const ua = request.headers.get('user-agent') || ''
  return /HeadlessChrome|Playwright|Puppeteer|PhantomJS|Selenium/i.test(ua)
}

function overRateLimit(request) {
  const key = request.headers.get('x-shipsite-qa-visit')
    || request.headers.get('cf-connecting-ip')
    || 'visitor'
  const now = Date.now()
  let bucket = rateBuckets.get(key)
  if (!bucket || now - bucket.start >= RATE_WINDOW_MS) {
    bucket = { start: now, n: 0 }
    rateBuckets.set(key, bucket)
  }
  bucket.n += 1
  if (rateBuckets.size > 5000) {
    for (const [id, value] of rateBuckets) {
      if (now - value.start >= RATE_WINDOW_MS) rateBuckets.delete(id)
    }
  }
  return bucket.n > RATE_LIMIT
}

function cleanPath(value) {
  let path = typeof value === 'string' ? value : '/'
  const hash = path.indexOf('#')
  if (hash !== -1) path = path.slice(0, hash)
  const query = path.indexOf('?')
  if (query !== -1) path = path.slice(0, query)
  path = path.slice(0, 512)
  return path || '/'
}

function cleanSid(value) {
  if (typeof value !== 'string') return ''
  const sid = value.trim().toLowerCase()
  return /^[a-f0-9]{16}$/.test(sid) ? sid : ''
}

function isHost(value) {
  return /^[a-z0-9.-]+$/.test(value)
    && value.length <= 253
    && value.includes('.')
    && !value.includes('..')
    && !value.startsWith('.')
    && !value.endsWith('.')
}

function unsafeString(value) {
  return value.includes('://') || value.includes('?') || value.includes('&') || value.includes('@')
}

function sanitizeProps(input) {
  const props = {}
  if (!input || typeof input !== 'object' || Array.isArray(input)) return props
  // Keep a validated version even when it sits outside the short prop slice.
  if (typeof input.site_version_id === 'string' && VERSION_RE.test(input.site_version_id)) {
    props.site_version_id = input.site_version_id
  }
  const entrance = input.entrance === true
  if (entrance) props.entrance = true
  const requestHost = ''
  for (const [key, value] of Object.entries(input).slice(0, 16)) {
    if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue
    if (DROP_KEYS.has(key)) continue
    if (key === 'site_version_id' || key === 'entrance') continue
    if (key === 'probe') {
      if (value === 1 || value === true || value === '1') props.probe = 1
      continue
    }
    if (key === 'consent' || key === 'dnt' || key === 'gpc') {
      if (value === true || value === false || value === 0 || value === 1) props[key] = value
      continue
    }
    if (UTM_KEYS.has(key)) {
      if (!entrance || typeof value !== 'string') continue
      const label = value.trim().toLowerCase()
      if (LABEL_RE.test(label)) props[key] = label
      continue
    }
    if (key === 'referrer') {
      if (!entrance || typeof value !== 'string') continue
      const host = value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split('?')[0]
      if (!isHost(host)) continue
      props.referrer = host
      continue
    }
    if (typeof value === 'boolean') {
      props[key] = value
      continue
    }
    if (typeof value === 'number') {
      if (Number.isFinite(value)) props[key] = value
      continue
    }
    if (typeof value === 'string') {
      if (unsafeString(value)) continue
      props[key] = value.slice(0, 200)
    }
  }
  return props
}

async function handleEvents(request, env) {
  if (request.method !== 'POST') {
    return json(405, { error: 'method_not_allowed' })
  }

  // No D1 bound: do not acknowledge a write. Provisioning stays with the owner.
  if (!env || !env.DB) {
    return json(503, { error: 'events_unavailable' })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return json(400, { error: 'bad_json' })
  }

  const name = typeof body?.name === 'string' ? body.name : ''
  if (!NAME_RE.test(name)) {
    return json(400, { error: 'bad_name' })
  }
  // A browser can send anything, but it may never claim a payment.
  if (RESERVED.has(name)) {
    return json(400, { error: 'reserved_name' })
  }

  if (overRateLimit(request)) {
    return json(429, { error: 'rate_limited' })
  }

  const path = cleanPath(body.path)
  // Aggregate mode keeps no visit id. A session id is only the 16-hex kit value.
  const sid = cleanSid(body.sid)
  // Do not treat this POST's Referer as the visit referrer. The page sends
  // props.entrance and props.referrer; preserve a validated site_version_id.
  const props = sanitizeProps(body.props)
  if (isProbeRequest(request)) props.probe = 1

  const occurredAt = new Date().toISOString()
  try {
    await env.DB.prepare(
      'INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(hexId('evt_'), name, path, JSON.stringify(props), occurredAt, sid)
      .run()
  } catch {
    // Never surface a storage failure to the visitor's page, and never ack a lost write.
    return json(503, { error: 'events_unavailable' })
  }

  return new Response(null, { status: 204 })
}

// SPA document response used by client routes: asset body, original headers
// (language and tracking) preserved, analytics CSP applied. Null-body
// statuses must not be given a body — that throws and becomes error 1101.
// html_handling redirects /index.html to /, /about/index.html to /about/,
// and /about.html to /about. That redirect cannot be turned off (Pages has
// no html_handling = "none"). Fetch the clean URL, never the .html file,
// and never hand that 307 back to the browser.
function cleanAssetPathname(pathname) {
  const path = pathname || '/'
  if (path === '/index.html') return '/'
  if (path.endsWith('/index.html')) return path.slice(0, -'index.html'.length)
  if (path.endsWith('.html')) {
    const stripped = path.slice(0, -'.html'.length)
    return stripped || '/'
  }
  return path
}

function assetFetchRequest(request, pathname) {
  const url = new URL(request.url)
  url.pathname = cleanAssetPathname(pathname)
  if (request.method !== 'GET' && request.method !== 'HEAD') return request
  const init = { method: request.method, redirect: 'manual' }
  try {
    return new Request(url.toString(), {
      method: init.method,
      headers: new Headers(request.headers),
      redirect: 'manual',
    })
  } catch {
    return new Request(url.toString(), init)
  }
}

function discardAssetBody(response) {
  try {
    if (response && response.body && response.body.cancel) response.body.cancel()
  } catch {
    // ignore
  }
}

async function fetchCleanAsset(request, env, pathname) {
  const requested = cleanAssetPathname(pathname)
  let response = await env.ASSETS.fetch(assetFetchRequest(request, requested))
  if (response.status === 404 && requested !== '/' && !/\.[a-z0-9]+$/i.test(requested)) {
    discardAssetBody(response)
    return env.ASSETS.fetch(assetFetchRequest(request, '/'))
  }
  if (response.status < 300 || response.status >= 400) return response
  const location = response.headers.get('Location')
  if (!location) return response
  let target
  try {
    target = new URL(location, request.url)
  } catch {
    return response
  }
  if (target.origin !== new URL(request.url).origin) return response
  const targetPath = cleanAssetPathname(target.pathname)
  discardAssetBody(response)
  if (!targetPath || targetPath === requested) {
    if (requested !== '/') return env.ASSETS.fetch(assetFetchRequest(request, '/'))
    return env.ASSETS.fetch(assetFetchRequest(request, '/'))
  }
  return env.ASSETS.fetch(assetFetchRequest(request, targetPath))
}

async function serveAssetDocument(request, env) {
  const pathname = cleanAssetPathname(new URL(request.url).pathname)
  const response = await fetchCleanAsset(request, env, pathname)
  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', CSP)
  const status = response.status
  const nullBody = status === 101 || status === 204 || status === 205 || status === 304
  return new Response(nullBody ? null : response.body, {
    status,
    statusText: response.statusText,
    headers,
  })
}

// /audio-repeater-for-music-practice is a client route with no static file.
// Serve the SPA shell by fetching its clean URL from env.ASSETS. Never fetch
// the .html file, and never the incoming path: that resolves to the .html
// file, which redirects to / (HTTP 307). Returning that redirect makes the
// browser ask again, and the failure path answers assets_unavailable.
async function serveMusicPracticeDocument(request, env) {
  try {
    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return json(503, { error: 'assets_unavailable' })
    }
    // Fix rationale for the live 503 assets_unavailable: the shell URL was
    // passed as a URL object into new Request(...), which throws in workerd;
    // the catch mapped that throw to 503 {error:'assets_unavailable'}. The
    // working routes (assetFetchRequest) build the Request from a string,
    // url.toString(), so mirror them here. Fetching the clean '/' URL never
    // 307s (html_handling only redirects .html pathnames), so no redirect is
    // followed and no loop is possible.
    const shellUrl = new URL('/', request.url).toString()
    const shellRequest = new Request(shellUrl, {
      method: request.method === 'HEAD' ? 'HEAD' : 'GET',
      redirect: 'manual',
    })
    const response = await env.ASSETS.fetch(shellRequest)
    const headers = new Headers(response.headers)
    headers.set('Content-Security-Policy', CSP)
    const status = response.status
    const nullBody = status === 101 || status === 204 || status === 205 || status === 304
    return new Response(nullBody ? null : response.body, {
      status,
      statusText: response.statusText,
      headers,
    })
  } catch {
    return json(503, { error: 'assets_unavailable' })
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    // POST /api/_site/events, including the encoded /api/%5Fsite/events form.
    if (isEventsPath(request)) {
      try {
        return await handleEvents(request, env)
      } catch {
        return json(503, { error: 'events_unavailable' })
      }
    }
    if (url.pathname === '/api/_site/settings') {
      try {
        return await handleSettings(request, env)
      } catch {
        return json(503, { error: 'settings_unavailable' })
      }
    }
    // The old /youtuberepeater page was merged into /youtube: redirect it
    // permanently before static assets are served, keeping any query string.
    if (url.pathname === '/youtuberepeater' || url.pathname === '/youtuberepeater.html') {
      return new Response(null, {
        status: 301,
        headers: { Location: '/youtube' + url.search },
      })
    }
    // Client route (no .html). Fall through to the SPA asset document, and
    // do not let an asset exception become Cloudflare error 1101.
    if (url.pathname === '/audio-repeater-for-music-practice' || url.pathname === '/audio-repeater-for-music-practice/') {
      return await serveMusicPracticeDocument(request, env)
    }
    // Everything else: static assets at their clean URL, with the analytics CSP.
    // Never fetch an .html file; that 307s back to this worker.
    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return json(503, { error: 'assets_unavailable' })
    }
    return await serveAssetDocument(request, env)
  },
}
