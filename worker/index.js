// Cloudflare Worker: serves the SPA assets and the site's event endpoint.
// The events table shipsite_events lives in the D1 database bound as DB
// (wrangler.jsonc d1_databases, migrated by migrations/0001_shipsite_events.sql).
// The route must never throw on a missing binding (503 instead), and every
// other request falls through to the static assets with SPA fallback.

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/
// Names only the Worker's own payment code may write.
const RESERVED = new Set(['purchase', 'refund', 'checkout_started', 'checkout_completed'])

function hexId(prefix) {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return prefix + hex
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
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
    // Everything else: the static SPA assets.
    return env.ASSETS.fetch(request)
  },
}
