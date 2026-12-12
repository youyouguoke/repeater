-- shipsite_events: the site's own event table for POST /api/_site/events.
-- NOTE: no D1 database is currently bound (wrangler.jsonc has no d1_databases);
-- the Worker answers 503 events_unavailable until one exists. Keep this file
-- and apply it with `wrangler d1 migrations apply <database>` once a database
-- is created and bound as DB.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);
