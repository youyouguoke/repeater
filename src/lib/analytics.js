// Analytics helper for the site's own Worker event endpoint.
// Every report is best-effort: a failed or slow request must never break or
// slow the page, so all sends are fire-and-forget and all errors swallowed.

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

const ENDPOINT = '/api/_site/events';

function currentPath() {
  try {
    return window.location.pathname;
  } catch {
    return '/';
  }
}

function send(body) {
  try {
    const payload = JSON.stringify(body);
    fetch(ENDPOINT, {
      method: 'POST',
      body: payload,
      keepalive: true,
      headers: { 'content-type': 'application/json' },
    })
      .then((r) => r.body && r.body.cancel && r.body.cancel())
      .catch(() => {});
  } catch {
    // Never let tracking break the page.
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
    const at = new Date().toISOString();
    const p = path || currentPath();
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.__shipsiteEvents.push({ name, path: p, at });
    send({ name, path: p, props, at });
  } catch {
    // ignore
  }
}

/** Report a page view for the given path. */
export function trackPageview(path) {
  try {
    const at = new Date().toISOString();
    const p = path || currentPath();
    window.__shipsiteEvents = window.__shipsiteEvents || [];
    window.__shipsiteEvents.push({ name: 'page_view', path: p, at });
    send({ name: 'page_view', path: p, props: {}, at });
  } catch {
    // ignore
  }
}

/** Alias kept for callers that treat the first page view as the funnel's visit. */
export function trackVisit(path) {
  trackPageview(path);
}

export default { trackEvent, trackPageview, trackVisit, EVENTS, FUNNEL_EVENTS, FUNNEL_ACTIONS, FUNNEL_RESULTS };
