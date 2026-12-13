// Site-wide configuration shared by the app.
//
// analyticsTags lists the third-party analytics scripts loaded on the
// production build only (see components/AnalyticsTags.jsx). Preview builds
// never load them. The ids live in the site's own settings (the Worker's
// /api/_site/settings route, backed by the D1 bound as DB), so an id change
// needs no code change.

const SETTINGS_ENDPOINT = '/api/_site/settings';

export const siteConfig = {
  name: 'Online Repeater',
  url: 'https://repeater.online',
};

// Reads analyticsTags from the site's settings route. Resolves null when the
// route is unconfigured, unavailable or malformed: analytics must never break
// the page.
export async function fetchAnalyticsTags() {
  try {
    const response = await fetch(SETTINGS_ENDPOINT);
    if (!response.ok) return null;
    const data = await response.json();
    const tags = data && data.analyticsTags;
    return tags && typeof tags === 'object' && !Array.isArray(tags) ? tags : null;
  } catch {
    return null;
  }
}

export default siteConfig;
