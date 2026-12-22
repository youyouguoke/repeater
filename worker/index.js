// Cloudflare Worker: serves the SPA assets and the site's event endpoint.
// The events table shipsite_events lives in the D1 database bound as DB
// (wrangler.jsonc d1_databases, migrated by migrations/0001_shipsite_events.sql).
// The route must never throw on a missing binding (503 instead), and every
// other request falls through to the static assets with SPA fallback.

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/
// Names only the Worker's own payment code may write.
const RESERVED = new Set(['purchase', 'refund', 'checkout_started', 'checkout_completed'])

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
  "script-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://static.cloudflareinsights.com https://plausible.shipsolo.io https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
  "connect-src 'self' https://plausible.shipsolo.io https://www.google-analytics.com https://region1.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://cloudflareinsights.com https://*.cloudflareinsights.com https://bauval.org https://araplhn.org",
  "img-src 'self' data: https://www.google-analytics.com https://region1.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://cloudflareinsights.com https://*.cloudflareinsights.com https://plausible.shipsolo.io https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
  "frame-src 'self' https://bauval.org https://araplhn.org https://cdn.cloudvideosa.com",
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

async function handleEvents(request, env) {
  if (request.method !== 'POST') {
    return json(405, { error: 'method_not_allowed' })
  }

  // No D1 bound: degrade gracefully instead of throwing.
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

  const path = typeof body.path === 'string' ? body.path.slice(0, 512) : '/'
  const sid = typeof body.sid === 'string' ? body.sid.slice(0, 64) : ''
  // Keep only a few short, plain values; drop everything else.
  const props = {}
  if (body.props && typeof body.props === 'object' && !Array.isArray(body.props)) {
    for (const [key, value] of Object.entries(body.props).slice(0, 16)) {
      if (!/^[a-z][a-z0-9_]{0,39}$/.test(key)) continue
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        props[key] = typeof value === 'string' ? value.slice(0, 200) : value
      }
    }
  }

  const occurredAt = new Date().toISOString()
  try {
    await env.DB.prepare(
      'INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(hexId('evt_'), name, path, JSON.stringify(props), occurredAt, sid)
      .run()
  } catch {
    // Never surface a storage failure to the visitor's page.
    return json(503, { error: 'events_unavailable' })
  }

  return new Response(null, { status: 204 })
}

// SPA document response used by client routes: asset body, original headers
// (language and tracking) preserved, analytics CSP applied. Null-body
// statuses must not be given a body — that throws and becomes error 1101.
async function serveAssetDocument(request, env) {
  const response = await env.ASSETS.fetch(request)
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

// /audio-repeater-for-music-practice is a client route. Serve the same SPA
// asset document as other client routes, and never throw.
async function serveMusicPracticeDocument(request, env) {
  try {
    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return json(503, { error: 'assets_unavailable' })
    }
    try {
      return await serveAssetDocument(request, env)
    } catch {
      const indexUrl = new URL(request.url)
      indexUrl.pathname = '/'
      return await serveAssetDocument(new Request(indexUrl, request), env)
    }
  } catch {
    return json(503, { error: 'assets_unavailable' })
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname === '/api/_site/events') {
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
    // Everything else: the static SPA assets, with the analytics CSP.
    const response = await env.ASSETS.fetch(request)
    const headers = new Headers(response.headers)
    headers.set('Content-Security-Policy', CSP)
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  },
}
