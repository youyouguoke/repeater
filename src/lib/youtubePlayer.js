import { extractVideoId } from './subtitles';

export const YOUTUBE_IFRAME_API_URL = 'https://www.youtube.com/iframe_api';

let apiPromise = null;

/**
 * Accept either a full YouTube URL or a bare 11-character video id.
 * Returns null for anything else so callers can show a useful fallback.
 */
export function getYouTubeVideoId(input) {
  const value = typeof input === 'string' ? input.trim() : '';
  if (!value) return null;
  if (/^[\w-]{11}$/.test(value)) return value;
  return extractVideoId(value);
}

/**
 * Load YouTube's official IFrame API once per page and share the resulting
 * Promise. The temporary global callback is restored as soon as loading
 * settles, and a failed load can be retried later.
 */
export function loadYouTubeIframeApi() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('The YouTube player requires a browser.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    let settled = false;
    let script = document.querySelector(`script[src="${YOUTUBE_IFRAME_API_URL}"]`);

    const restoreCallback = () => {
      if (window.onYouTubeIframeAPIReady === handleReady) {
        if (previousReady) {
          window.onYouTubeIframeAPIReady = previousReady;
        } else {
          delete window.onYouTubeIframeAPIReady;
        }
      }
    };

    const fail = () => {
      if (settled) return;
      settled = true;
      restoreCallback();
      script?.removeEventListener('load', handleLoad);
      script?.removeEventListener('error', fail);
      apiPromise = null;
      reject(new Error("Could not load YouTube's player. Check your connection and try again."));
    };

    const succeed = () => {
      if (settled) return;
      if (!window.YT?.Player) {
        fail();
        return;
      }
      settled = true;
      restoreCallback();
      script?.removeEventListener('load', handleLoad);
      script?.removeEventListener('error', fail);
      resolve(window.YT);
    };

    function handleReady() {
      try {
        previousReady?.();
      } finally {
        succeed();
      }
    }

    function handleLoad() {
      // The API normally invokes onYouTubeIframeAPIReady itself. This also
      // covers an API script that was already cached and initialized.
      if (window.YT?.Player) succeed();
    }

    window.onYouTubeIframeAPIReady = handleReady;

    if (!script) {
      script = document.createElement('script');
      script.src = YOUTUBE_IFRAME_API_URL;
      script.async = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', fail);
  });

  return apiPromise;
}

export function getYouTubePlayerErrorMessage(errorCode) {
  switch (errorCode) {
    case 2:
      return 'YouTube could not understand that video id. Check the link and try again.';
    case 5:
      return 'The YouTube video could not play in the HTML5 player. Try another browser or upload a local file.';
    case 100:
      return 'This YouTube video is unavailable, private, or has been removed.';
    case 101:
    case 150:
      return 'The video owner has disabled embedding. Open the video on YouTube or upload a local file instead.';
    default:
      return 'YouTube could not play this video. Try another video or upload a local file instead.';
  }
}
