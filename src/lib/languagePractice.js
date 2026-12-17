/*
 * Helpers for the /language-learning practice tools:
 * speech-recognition scoring, text/CSV export and localStorage persistence.
 * All functions are pure (except the download/storage ones) so they are easy
 * to reuse from the page component and to unit-test.
 */

/** Lowercase and strip punctuation/apostrophes so comparisons are word-based. */
export function normalizeWord(word) {
  return (word || '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\u00c0-\u024f-]/g, '');
}

/** Split a sentence into comparable tokens, dropping empties. */
export function tokenize(text) {
  return (text || '')
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);
}

/**
 * Compare speech-recognition output against the original sentence.
 * Uses an LCS word diff so extra or missed words don't cascade.
 * Returns { accuracy, accuracyPercent, matched, total, words } where words is
 * an array of { word, matched } for the ORIGINAL sentence in order.
 * accuracy remains a 0-1 ratio for compatibility; accuracyPercent is 0-100
 * (100 when both sides are empty, and 0 when there is no reference text).
 */
export function scoreSpeech(originalText, spokenText) {
  const original = tokenize(originalText);
  const spoken = tokenize(spokenText);

  if (original.length === 0 && spoken.length === 0) {
    return { accuracy: 1, accuracyPercent: 100, matched: 0, total: 0, words: [] };
  }
  if (original.length === 0) {
    return { accuracy: 0, accuracyPercent: 0, matched: 0, total: 0, words: [] };
  }
  if (spoken.length === 0) {
    return {
      accuracy: 0,
      accuracyPercent: 0,
      matched: 0,
      total: original.length,
      words: original.map((word) => ({ word, matched: false })),
    };
  }

  const n = original.length;
  const m = spoken.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      dp[i][j] =
        original[i - 1] === spoken[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  const matchedFlags = new Array(n).fill(false);
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (original[i - 1] === spoken[j - 1]) {
      matchedFlags[i - 1] = true;
      i -= 1;
      j -= 1;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i -= 1;
    } else {
      j -= 1;
    }
  }

  const matched = matchedFlags.filter(Boolean).length;
  const accuracy = matched / n;
  return {
    accuracy,
    accuracyPercent: accuracy * 100,
    matched,
    total: n,
    words: original.map((word, index) => ({ word, matched: matchedFlags[index] })),
  };
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Plain-text export of the sentence list: one line per sentence. */
export function sentencesToText(sentences) {
  return (sentences || [])
    .map((sentence, index) => `${index + 1}. ${typeof sentence === 'string' ? sentence : sentence?.text ?? ''}`)
    .join('\n');
}

/** CSV export of the sentence list with index and text columns. */
export function sentencesToCsv(sentences) {
  const rows = ['index,text'];
  (sentences || []).forEach((sentence, index) => {
    const text = typeof sentence === 'string' ? sentence : sentence?.text ?? '';
    rows.push(`${index + 1},${csvEscape(text)}`);
  });
  return rows.join('\n');
}

/** Plain-text export of dictation content (falls back to empty string). */
export function dictationToText(dictationText) {
  return String(dictationText ?? '');
}

/** CSV export of dictation lines: one row per non-empty line. */
export function dictationToCsv(dictationText) {
  const lines = String(dictationText ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const rows = ['line,text'];
  lines.forEach((line, index) => {
    rows.push(`${index + 1},${csvEscape(line)}`);
  });
  return rows.join('\n');
}

/**
 * Trigger a client-side download of the given string content.
 * Guarded for non-browser environments (returns false instead of throwing).
 */
export function downloadTextFile(content, filename, mimeType = 'text/plain') {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return false;
  }
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export const STORAGE_VERSION = 1;
export const PRACTICE_STORAGE_KEY = 'repeater.language-practice.v1';

const DEFAULT_STATE = { sentences: [], dictation: '', currentIndex: 0, version: STORAGE_VERSION };

/**
 * Load practice state from localStorage. Returns the default state when
 * storage is unavailable, missing, corrupt or has an unexpected version.
 */
export function loadPracticeState(storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return { ...DEFAULT_STATE, sentences: [] };
  try {
    const raw = store.getItem(PRACTICE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, sentences: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION) {
      return { ...DEFAULT_STATE, sentences: [] };
    }
    const sentences = Array.isArray(parsed.sentences)
      ? parsed.sentences.filter((item) => typeof item === 'string' || (item && typeof item === 'object'))
      : [];
    const currentIndex = Number.isInteger(parsed.currentIndex) && parsed.currentIndex >= 0
      ? parsed.currentIndex
      : 0;
    return {
      sentences,
      dictation: typeof parsed.dictation === 'string' ? parsed.dictation : '',
      currentIndex,
      version: STORAGE_VERSION,
    };
  } catch {
    return { ...DEFAULT_STATE, sentences: [] };
  }
}

/** Save practice state to localStorage; returns true on success. */
export function savePracticeState(state, storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return false;
  try {
    const payload = {
      sentences: Array.isArray(state?.sentences) ? state.sentences : [],
      dictation: typeof state?.dictation === 'string' ? state.dictation : '',
      currentIndex: Number.isInteger(state?.currentIndex) && state.currentIndex >= 0 ? state.currentIndex : 0,
      version: STORAGE_VERSION,
    };
    store.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** Remove the saved practice state; returns true on success. */
export function clearPracticeState(storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return false;
  try {
    store.removeItem(PRACTICE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
