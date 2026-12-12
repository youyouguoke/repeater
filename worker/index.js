// Site Worker: serves the built SPA assets (binding ASSETS, see wrangler.jsonc)
// and records the site's own events in D1 (binding DB, table shipsite_events).

// Names only the Worker's own payment code may write (with an "evs_" id).
// A browser that sends one of these is refused: a payment the page reported
// is no payment.
const WORKER_ONLY_EVENTS = new Set([
  "purchase",
  "refund",
  "checkout_started",
  "checkout_completed",
]);

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

// "evt_" + 16 lowercase hex characters.
function eventId() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return "evt_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Simple in-memory rate limit per visitor (the Workers isolate's memory, best
// effort): QA's x-shipsite-qa-visit header names its visitor when present.
const buckets = new Map();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 120;

function rateLimited(key) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 });
    if (buckets.size > 5000) buckets.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

function shortString(value, max) {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

async function handleEvents(request, env) {
  if (request.method !== "POST") {
    return json(405, { error: "method_not_allowed" });
  }

  const visitor =
    request.headers.get("x-shipsite-qa-visit") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown";
  if (rateLimited(visitor)) {
    return json(429, { error: "rate_limited" });
  }

  let body;
  try {
    const text = await request.text();
    if (text.length > 16 * 1024) return json(413, { error: "too_large" });
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "invalid_json" });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json(400, { error: "invalid_body" });
  }

  const { name, path, props, sid } = body;

  if (typeof name !== "string" || !NAME_RE.test(name)) {
    return json(400, { error: "invalid_name" });
  }
  if (WORKER_ONLY_EVENTS.has(name)) {
    return json(400, { error: "worker_only_event" });
  }
  if (!shortString(path, 2048)) {
    return json(400, { error: "invalid_path" });
  }
  if (props !== undefined && props !== null) {
    if (typeof props !== "object" || Array.isArray(props)) {
      return json(400, { error: "invalid_props" });
    }
  }
  if (sid !== undefined && sid !== null && !shortString(sid, 64)) {
    return json(400, { error: "invalid_sid" });
  }

  if (!env.DB) {
    return json(503, { error: "events_unavailable" });
  }

  const id = eventId();
  const occurredAt = new Date().toISOString();
  const propsText =
    props === undefined || props === null ? null : JSON.stringify(props);
  const sidText = typeof sid === "string" && sid.length > 0 ? sid : null;

  await env.DB.prepare(
    "INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(id, name, path, propsText, occurredAt, sidText)
    .run();

  // Best-effort cleanup: delete rows older than 90 days.
  try {
    await env.DB.prepare(
      "DELETE FROM shipsite_events WHERE occurred_at < ?",
    )
      .bind(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString())
      .run();
  } catch {
    // never fail the visitor's event on cleanup
  }

  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/_site/events") {
      return handleEvents(request, env);
    }

    // Everything else: the built SPA from the assets binding.
    return env.ASSETS.fetch(request);
  },
};
