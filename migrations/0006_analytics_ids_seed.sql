-- Seed the owner's analyticsTags (ga4, clarity, cloudflare, gtm, plausible) into
-- site_settings (created by migrations/0002_site_settings.sql, analytics column
-- from 0003), read by the Worker's GET /api/_site/settings route from the D1
-- database bound as DB (wrangler.jsonc d1_databases).
-- Apply with `wrangler d1 migrations apply repeater-events --remote` (and
-- `--env preview` for the preview database).
-- Idempotent: INSERT OR REPLACE stores the exact supplied values every time.

INSERT OR REPLACE INTO site_settings (key, value) VALUES (
  'analyticsTags',
  '{"ga4":"G-9QL6RZ2NJD","clarity":"zr7l5mnha8","cloudflare":"96fc737e454d43ca96d404cd5b096224","gtm":"GTM-M3W8J8H6","plausible":{"src":"https://plausible.shipsolo.io/js/script.js","domain":"repeater.online"}}'
);
