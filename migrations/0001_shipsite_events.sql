-- shipsite_events: the site's own event record (D1 binding DB).
-- Apply to preview and production:
--   npx wrangler d1 migrations apply DB --remote
--   npx wrangler d1 migrations apply DB --local   (local dev only)

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at
  ON shipsite_events (occurred_at);
