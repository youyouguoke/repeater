export const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'music.youtube.com',
];

const DIRECT_MEDIA_EXTENSIONS = [
  '.mp4',
  '.webm',
  '.mov',
  '.m4v',
  '.ogv',
];

/**
 * Classify a pasted video link.
 * - 'youtube': a YouTube URL (cannot be fetched cross-origin in the browser)
 * - 'direct': a direct link to a video file we can fetch locally
 * - 'invalid': anything we cannot use
 */
export function parseVideoLink(raw) {
  const value = (raw || '').trim();
  if (!value) return { type: 'invalid', url: value };

  let url;
  try {
    url = new URL(value);
  } catch {
    return { type: 'invalid', url: value };
  }

  if (!/^https?:$/.test(url.protocol)) {
    return { type: 'invalid', url: value };
  }

  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be' || YOUTUBE_HOSTS.includes(host)) {
    return { type: 'youtube', url: url.href };
  }

  const pathname = url.pathname.toLowerCase();
  const looksLikeFile = DIRECT_MEDIA_EXTENSIONS.some((ext) => pathname.endsWith(ext));
  if (looksLikeFile) {
    return { type: 'direct', url: url.href, filename: pathname.split('/').pop() || 'video.mp4' };
  }

  return { type: 'invalid', url: url.href };
}

/**
 * Fetch a direct video URL fully in the browser (no server involved) and
 * wrap it as a File so the existing VideoPlayer can play it locally.
 */
export async function fetchVideoAsFile(url, filename = 'video.mp4') {
  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) {
    throw new Error(`Could not download video (HTTP ${response.status})`);
  }
  const blob = await response.blob();
  if (!blob.type.startsWith('video/')) {
    throw new Error('The link does not point to a video file.');
  }
  return new File([blob], filename, { type: blob.type });
}

export function formatTime(time) {
  if (!time && time !== 0) return '00:00.0';
  const mins = Math.floor(time / 60);
  const secs = Math.floor(time % 60);
  const ms = Math.floor((time % 1) * 10);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
}

const PAGE_TITLE =
  'Language Learning with Video — Intensive Listening Practice | Online Repeater';
const PAGE_DESCRIPTION =
  'Learn English through intensive listening: loop sentences of any English video, adjust speed and repeats, and practice with bilingual subtitles, shadowing and dictation.';
const PAGE_CANONICAL = 'https://repeater.online/language-learning';

function upsertMeta(attributeKey, attributeValue, content) {
  let tag = document.querySelector(`meta[${attributeKey}="${attributeValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attributeKey, attributeValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
  return tag;
}

/**
 * Apply page-level SEO (title, description, canonical) for the
 * /language-learning route and restore the previous values on cleanup.
 */
export function applyLanguageLearningSeo() {
  const previousTitle = document.title;

  document.title = PAGE_TITLE;
  const descriptionTag = upsertMeta('name', 'description', PAGE_DESCRIPTION);

  let canonical = document.querySelector('link[rel="canonical"]');
  const createdCanonical = !canonical;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', PAGE_CANONICAL);

  return () => {
    document.title = previousTitle;
    descriptionTag.remove();
    if (createdCanonical) {
      canonical.remove();
    }
  };
}
