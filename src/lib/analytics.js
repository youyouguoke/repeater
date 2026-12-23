// Analytics helper for the site's own Worker event endpoint.
// Every report is best-effort: a failed or slow request must never break or
// slow the page, so all sends are fire-and-forget and all errors swallowed.
// This is the one helper: report each event at the moment it happens.
// Public tag ids live here so production can load them when settings are down.
// They are never written back to site_settings.

// Event names the site reports itself (lowercase snake_case).
export const EVENTS = {
  FILE_UPLOAD: 'file_upload',
  FILE_DROP: 'file_drop',
  PLAY_CLICK: 'play_click',
  PAUSE_CLICK: 'pause_click',
  NAV_CLICK: 'nav_click',
  FAQ_TOGGLE: 'faq_toggle',
  REPLAY_SEGMENT: 'replay_segment',
  LOOP_RESET: 'loop_reset',
  LOOP_SET_START: 'loop_set_start',
  LOOP_SET_END: 'loop_set_end',
  LOOP_COUNT_CHANGE: 'loop_count_change',
  SPEED_CHANGE: 'speed_change',
  VIDEO_FRAME_STEP: 'video_frame_step',
  VIDEO_QUICK_LOOP: 'video_quick_loop',
  LOOP_START: 'loop_start',
  LOOP_STOP: 'loop_stop',
  VIDEO_LOAD: 'video_load',
};

// Three-step funnel: visit -> use the tool -> get a result.
export const FUNNEL_EVENTS = {
  TOOL_USE: 'tool_use',
  TOOL_RESULT: 'tool_result',
};

export const FUNNEL_ACTIONS = {
  AUDIO_UPLOAD: 'audio_upload',
  LOOP_START: 'loop_start',
};

export const FUNNEL_RESULTS = {
  PLAYBACK_SUCCESS: 'playback_success',
};

// Supplied public ids, used on production when settings are unavailable.
export const analyticsTags = {
  ga4: 'G-9QL6RZ2NJD',
  gtm: 'GTM-M3W8J8H6',
  clarity: 'zr7l5mnha8',
  cloudflare: '96fc737e454d43ca96d404cd5b096224',
  plausible: {
    src: 'https://plausible.shipsolo.io/js/script.js',
    domain: 'repeater.online',
  },
};

const ENDPOINT = '/api/_site/events';
const LABEL_RE = /^[a-z0-9][a-z0-9_.-]{0,39}$/;
const VERSION_RE = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;

let consentDenied = false;
let landingDecided = false;

if (typeof window !== 'undefined') {
  window.addEventListener('shipsite:analytics-consent', (event) => {
    consentDenied = !!(event && event.detail === false);
  });
}

function measurementBlocked() {
  try {
    if (consentDenied) return true;
    const dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    if (dnt === '1' || dnt === 'yes') return true;
    if (navigator.globalPrivacyControl === true) return true;
  } catch {
    return false;
  }
  return false;
}

function isAutomation() {
  try {
    if (navigator.webdriver) return true;
    const ua = navigator.userAgent || '';
    if (/HeadlessChrome|Playwright|Puppeteer|PhantomJS|Selenium/i.test(ua)) return true;
  } catch {
    // ignore
  }
  return false;
}

function readSiteVersion() {
  try {
    const candidates = [window.__SHIPSITE_EVENT_VERSION, window.__shipsiteEventVersion];
    for (let i = 0; i < candidates.length; i++) {
      const value = candidates[i];
      if (typeof value === 'string' && VERSION_RE.test(value)) return value;
    }
  } catch {
    // ignore
  }
  return '';
}

function isProductionHost() {
  try {
    if (!import.meta.env || !import.meta.env.PROD) return false;
    const host = location.hostname;
    return host === 'repeater.online' || host === 'www.repeater.online';
  } catch {
    return false;
  }
}

function hasScript(fragment) {
  try {
    const scripts = document.getElementsByTagName('script');
    for (let i = 0; i < scripts.length; i++) {
      if ((scripts[i].src || '').indexOf(fragment) !== -1) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function addScript(src, attrs, defer) {
  const script = document.createElement("script");
  if (defer) script.defer = true;
  else script.async = true;
  if (attrs) {
    Object.keys(attrs).forEach((key) => script.setAttribute(key, attrs[key]));
  }
  script.src = src;
  (document.head || document.documentElement).appendChild(script);
}

function installTagDedupe() {
  if (window.__shipsiteTagDedupe) return;
  window.__shipsiteTagDedupe = true;
  window.dataLayer = window.dataLayer || [];
  const origPush = window.dataLayer.push.bind(window.dataLayer);
  const configs = new Set();
  window.dataLayer.push = function push() {
    try {
      const first = arguments[0];
      if (first && typeof first === 'object' && typeof first.length === 'number' && first[0] === 'config') {
        const id = first[1];
        if (typeof id === 'string') {
          if (configs.has(id)) return window.dataLayer.length;
          configs.add(id);
        }
      }
    } catch {
      // fall through to the real push
    }
    return origPush.apply(window.dataLayer, arguments);
  };

  const dup = (node) => {
    if (!node || node.nodeType !== 1 || String(node.tagName).toUpperCase() !== 'SCRIPT') return false;
    const src = node.src || node.getAttribute('src') || '';
    const tracked = src.indexOf('googletagmanager.com/gtag/js') !== -1
      || src.indexOf('googletagmanager.com/gtm.js') !== -1
      || src.indexOf('static.cloudflareinsights.com/beacon') !== -1
      || (src.indexOf('plausible') !== -1 && src.indexOf('/js/script.js') !== -1);
    if (!tracked) return false;
    return hasScript(src);
  };
  const append = Node.prototype.appendChild;
  Node.prototype.appendChild = function (node) {
    try {
      if (dup(node)) return node;
    } catch {
      // never block a normal node
    }
    return append.call(this, node);
  };
  const insert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (node, ref) {
    try {
      if (dup(node)) return node;
    } catch {
      // never block a normal node
    }
    return insert.call(this, node, ref);
  };
}

function loadMissingVendors() {
  if (!hasScript('googletagmanager.com/gtag/js') && analyticsTags.ga4) {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() { window.dataLayer.push(arguments); };
    }
    window.gtag('js', new Date());
    window.gtag('config', analyticsTags.ga4);
    addScript('https://www.googletagmanager.com/gtag/js?id=' + analyticsTags.ga4);
  }
  if (!hasScript('googletagmanager.com/gtm.js') && analyticsTags.gtm) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    addScript('https://www.googletagmanager.com/gtm.js?id=' + analyticsTags.gtm);
  }
  if (!hasScript('cloudflareinsights.com/beacon') && analyticsTags.cloudflare) {
    addScript('https://static.cloudflareinsights.com/beacon.min.js', {
      'data-cf-beacon': JSON.stringify({ token: analyticsTags.cloudflare }),
    }, true);
  }
  const plausibleDomain = analyticsTags.plausible && analyticsTags.plausible.domain;
  const plausibleSrc = analyticsTags.plausible && analyticsTags.plausible.src;
  if (plausibleDomain && plausibleSrc && !document.querySelector('script[data-domain="' + plausibleDomain + '"]')) {
    addScript(plausibleSrc, { 'data-domain': analyticsTags.plausible.domain }, true);
  }
}

/** Load missing public tags on the production host only. Settings are not required. */
export function loadPublicTags() {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!isProductionHost()) return;
    if (window.__shipsitePublicTagsLoaded) return;
    window.__shipsitePublicTagsLoaded = true;
    installTagDedupe();
    if (measurementBlocked()) return;
    loadMissingVendors();
  } catch {
    // Never let tags break the page.
  }
}

/** Consent control hook. Aggregate mode sends anonymous counts until this is false. */
export function allowMeasurement(allowed) {
  consentDenied = allowed === false;
  try {
    window.dispatchEvent(new CustomEvent('shipsite:analytics-consent', { detail: allowed === true }));
  } catch {
    // ignore
  }
}

function currentPath() {
  try {
    return window.location.pathname || '/';
  } catch {
    return '/';
  }
}

function navigationType() {
  try {
    const entry = performance.getEntriesByType('navigation')[0];
    return entry && entry.type ? entry.type : '';
  } catch {
    return '';
  }
}

function referrerHost() {
  try {
    if (!document.referrer) return '';
    return new URL(document.referrer).hostname || '';
  } catch {
    return '';
  }
}

// entrance is in-memory for this document only: nothing is stored for it.
function entranceProps() {
  if (landingDecided) return {};
  landingDecided = true;
  const nav = navigationType();
  if (nav === 'reload' || nav === 'back_forward') return {};
  let host = '';
  try {
    host = location.hostname;
  } catch {
    host = '';
  }
  const ref = referrerHost();
  if (ref && ref === host) return {};
  const props = { entrance: true };
  if (ref) props.referrer = ref;
  try {
    const params = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach((key) => {
      const raw = params.get(key);
      if (!raw) return;
      const value = raw.trim().toLowerCase();
      if (LABEL_RE.test(value)) props[key] = value;
    });
  } catch {
    // ignore
  }
  return props;
}

function withSignals(props) {
  const out = props && typeof props === 'object' ? { ...props } : {};
  if (isAutomation()) out.probe = 1;
  const version = readSiteVersion();
  if (version && out.site_version_id == null) out.site_version_id = version;
  return out;
}

function forwardVendors(name, props) {
  if (!isProductionHost() || name === 'page_view') return;
  const vendor = { ...props };
  delete vendor.site_version_id;
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, vendor);
  } catch {
    // ignore
  }
  try {
    if (typeof window.plausible === 'function') window.plausible(name, { props: vendor });
  } catch {
    // ignore
  }
  try {
    if (typeof window.clarity === 'function') {
      window.clarity('event', name);
      window.clarity('set', 'funnel_step', name);
    }
  } catch {
    // ignore
  }
}

function send(body) {
  try {
    const headers = { 'content-type': 'application/json' };
    if (body.props && body.props.probe === 1) headers['x-shipsite-probe'] = '1';
    fetch(ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(body),
      keepalive: true,
      headers,
    })
      .then((r) => r.body && r.body.cancel && r.body.cancel())
      .catch(() => {});
  } catch {
    // Never let tracking break the page.
  }
}

function report(name, path, props) {
  try {
    if (measurementBlocked()) return;
    const p = path || currentPath();
    const at = new Date().toISOString();
    const bodyProps = withSignals(props);
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.__shipsiteEvents.push({ name, path: p, at });
    forwardVendors(name, bodyProps);
    // Aggregate mode: accept an empty sid, never invent one.
    send({ name, path: p, props: bodyProps, sid: '' });
  } catch {
    // ignore
  }
}

/**
 * The one helper: report a named event with its path and a few short props.
 * Accepts trackEvent(name, path, props) and the older trackEvent(name, props).
 */
export function trackEvent(name, path, props = {}) {
  try {
    if (path && typeof path === 'object') {
      props = path;
      path = undefined;
    }
    report(name, path, props);
  } catch {
    // ignore
  }
}

/** Report a page view. entrance is set only on the first external or direct landing. */
export function trackPageview(path) {
  try {
    if (measurementBlocked()) return;
    report('page_view', path, entranceProps());
  } catch {
    // ignore
  }
}

/** Alias kept for callers that treat the first page view as the funnel's visit. */
export function trackVisit(path) {
  trackPageview(path);
}

try {
  loadPublicTags();
} catch {
  // ignore
}

export default {
  trackEvent,
  trackPageview,
  trackVisit,
  loadPublicTags,
  allowMeasurement,
  analyticsTags,
  EVENTS,
  FUNNEL_EVENTS,
  FUNNEL_ACTIONS,
  FUNNEL_RESULTS,
};
