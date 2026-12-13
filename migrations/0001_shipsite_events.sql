-- shipsite_events: the site's own event table for POST /api/_site/events.
-- wrangler.jsonc binds this table's database as DB (production and preview).
-- Apply with `wrangler d1 migrations apply repeater-events --remote` (and
-- `--env preview` for the preview database) after the owner fills in the
-- real database_id values.

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);
