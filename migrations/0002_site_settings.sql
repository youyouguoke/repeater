-- site_settings: the site's own settings, read by GET /api/_site/settings.
-- The D1 database is bound as DB (wrangler.jsonc d1_databases).
-- Apply with `wrangler d1 migrations apply repeater-events --remote` (and
-- `--env preview` for the preview database).
-- Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO site_settings (key, value) VALUES (
  'analyticsTags',
  '{"ga4":"G-9QL6RZ2NJD","clarity":"zr7l5mnha8","cloudflare":"96fc737e454d43ca96d404cd5b096224","gtm":"GTM-M3W8J8H6","plausible":{"src":"https://plausible.shipsolo.io/js/script.js","domain":"repeater.online"}}'
);
