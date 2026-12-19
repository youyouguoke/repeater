// Site-wide configuration shared by the app.
//
// analyticsTags lists the third-party analytics scripts loaded on the
// production build only (see components/AnalyticsTags.jsx). Preview builds
// never load them. The ids live in the site's own settings (the Worker's
// /api/_site/settings route, backed by the D1 bound as DB), so an id change
// needs no code change.

const SETTINGS_ENDPOINT = '/api/_site/settings';

// The site's analytics ids, stored once here as the site's own settings.
// Used when the Worker's settings route is unavailable (see fetchAnalyticsTags).
export const analyticsTags = {
  ga4: 'G-9QL6RZ2NJD',
  clarity: 'zr7l5mnha8',
  cloudflare: '96fc737e454d43ca96d404cd5b096224',
  gtm: 'GTM-M3W8J8H6',
  plausible: {
    src: 'https://plausible.shipsolo.io/js/script.js',
    domain: 'repeater.online',
  },
};

export const siteConfig = {
  name: 'Online Repeater',
  url: 'https://repeater.online',
  analyticsTags,
};

// Copy for the /video route (video repeater). Kept here so the page title,
// H1 and meta description stay consistent. English only, no pricing.
export const videoPage = {
  title: 'Video Repeater – Loop Video Sections & Repeat Part of a Video Online',
  h1: 'Video Repeater',
  description:
    'Loop video sections online with this free video repeater. Paste or drop a video file, set start and end time, and repeat part of a video at any speed — a browser-based video looper with no upload.',
};

// Copy for the /language-learning route (intensive listening / sentence
// looping practice). The page applies this title and description itself and
// keeps them consistent with the body copy below the tool.
export const languageLearningPage = {
  title: 'Language Learning with Video — Intensive Listening Practice | Online Repeater',
  h1: 'Learn English by Intensive Listening',
  description:
    'Practice intensive listening with any English video: paste a link, fetch subtitles, loop sentences, and train shadowing and dictation practice in your browser. Free, no upload.',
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
    return tags && typeof tags === 'object' && !Array.isArray(tags) ? tags : analyticsTags;
  } catch {
    return analyticsTags;
  }
}

export default siteConfig;
