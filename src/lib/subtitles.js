/**
 * YouTube subtitle fetching and sentence splitting.
 *
 * All functions are lazy: importing this module performs no network calls.
 * Every fetch happens only when `fetchYouTubeSentences` is invoked.
 *
 * Results are plain objects so callers never need try/catch for the
 * "captions unavailable" case:
 *   { ok: true,  sentences: [{ id, start, end, text, translation? }] }
 *   { ok: false, code, reason }
 */

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];

/**
 * Extract the 11-character video id from a YouTube URL.
 * Returns null when the URL is not a recognizable YouTube link.
 */
export function extractVideoId(raw) {
  const value = (raw || '').trim();
  if (!value) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.includes(host)) return null;

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  }

  const fromParam = url.searchParams.get('v');
  if (fromParam && /^[\w-]{11}$/.test(fromParam)) return fromParam;

  const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
  if (match) return match[1];

  return null;
}

/** Decode HTML entities and strip caption markup/tags. */
function cleanCueText(text) {
  return (text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const SENTENCE_END = /[.!?]+["')\]]*$/;

/**
 * Merge consecutive cues into sentences. A cue boundary ends a sentence
 * when the accumulated text ends with sentence punctuation, when the next
 * cue starts with a capital letter after a long gap, or when the sentence
 * grows past ~90 characters.
 */
export function mergeCuesIntoSentences(cues) {
  const sentences = [];
  let current = null;

  const flush = () => {
    if (current && current.text) {
      sentences.push(current);
    }
    current = null;
  };

  for (const cue of cues) {
    const text = cleanCueText(cue.text);
    if (!text) continue;
    const translation = cleanCueText(cue.translation);

    if (current && current.open) {
      current.text = `${current.text} ${text}`.trim();
      current.end = cue.end;
      if (translation) {
        current.translation = current.translation
          ? `${current.translation} ${translation}`
          : translation;
      }
      current.open = !SENTENCE_END.test(text) && current.text.length < 90;
      if (!current.open) flush();
    } else {
      flush();
      current = {
        id: `s${sentences.length + 1}`,
        start: cue.start,
        end: cue.end,
        text,
        open: !SENTENCE_END.test(text) && text.length < 90,
      };
      if (translation) current.translation = translation;
      if (!current.open) flush();
    }
  }
  flush();

  return sentences.map(({ open, ...rest }) => ({
    ...rest, translation: rest.translation || undefined }));
}

/** Parse the timedtext XML format ( <text start=".." dur="..">..</text> ). */
export function parseTimedTextXml(xml) {
  const cues = [];
  const textRegex = /<text\s+([^>]*)>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = textRegex.exec(xml)) !== null) {
    const attrs = match[1];
    const startMatch = attrs.match(/start="([\d.]+)"/);
    const durMatch = attrs.match(/dur="([\d.]+)"/);
    if (!startMatch) continue;
    const start = parseFloat(startMatch[1]);
    const dur = durMatch ? parseFloat(durMatch[1]) : 0;
    cues.push({ start, end: start + dur, text: match[2] });
  }
  return cues;
}

/**
 * Try the public youtube-transcript endpoint (CORS-friendly).
 * Returns a cue array or null when it fails / has no captions.
 */
async function tryYoutubeTranscriptApi(videoId, lang) {
  try {
    const response = await fetch('https://youtube-transcript-api.vercel.app/api/transcript', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: videoId, lang }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    const raw = Array.isArray(data) ? data : data.captions || data.transcript;
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return raw
      .map((item) => ({
        start: Number(item.start ?? item.offset ?? 0),
        end: Number(item.start ?? item.offset ?? 0) + Number(item.duration ?? item.dur ?? 2),
        text: item.text || '',
      }))
      .filter((cue) => cue.text);
  } catch {
    return null;
  }
}

/**
 * Fallback: fetch the watch page, locate the captionTracks list, then pull
 * the timedtext XML directly. Usually blocked by CORS from the browser, but
 * attempted before giving up.
 */
async function tryTimedtext(videoId, lang) {
  try {
    const pageResponse = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      credentials: 'omit',
    });
    if (!pageResponse.ok) return null;
    const html = await pageResponse.text();

    const tracksMatch = html.match(/"captionTracks":(\[.*?\])/);
    if (!tracksMatch) return null;
    let tracks;
    try {
      tracks = JSON.parse(tracksMatch[1].replace(/\\u0026/g, '&'));
    } catch {
      return null;
    }
    const track = tracks.find((t) => (t.languageCode || '').startsWith(lang)) || tracks[0];
    if (!track || !track.baseUrl) return null;

    const xmlResponse = await fetch(track.baseUrl);
    if (!xmlResponse.ok) return null;
    return parseTimedTextXml(await xmlResponse.text());
  } catch {
    return null;
  }
}

/**
 * Fetch YouTube captions and split them into sentences.
 *
 * @param {string} youtubeUrl
 * @param {{ lang?: string }} [options]  preferred language code (default 'en')
 * @returns {Promise<{ok: true, sentences: Array<{id: string, start: number, end: number, text: string, translation?: string}>}|
 *                   {ok: false, code: string, reason: string}>}
 */
export async function fetchYouTubeSentences(youtubeUrl, options = {}) {
  const lang = options.lang || 'en';
  const videoId = extractVideoId(youtubeUrl);
  if (!videoId) {
    return {
      ok: false,
      code: 'invalid_url',
      reason: 'That does not look like a YouTube video link.',
    };
  }

  let cues = await tryYoutubeTranscriptApi(videoId, lang);
  if (!cues || cues.length === 0) {
    cues = await tryTimedtext(videoId, lang);
  }

  if (!cues || cues.length === 0) {
    return {
      ok: false,
      code: 'captions_unavailable',
      reason:
        'No English captions are available for this video (or YouTube blocked the request in the browser). Set the loop points manually with A/B instead.',
    };
  }

  const sentences = mergeCuesIntoSentences(cues);
  if (sentences.length === 0) {
    return {
      ok: false,
      code: 'captions_unavailable',
      reason: 'The captions for this video could not be read. Set the loop points manually with A/B instead.',
    };
  }

  return { ok: true, sentences };
}
