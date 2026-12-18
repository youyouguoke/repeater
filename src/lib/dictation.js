/*
 * Per-sentence dictation support for /language-learning: similarity scoring,
 * localStorage progress (last/best score, attempts, timestamp and a bounded
 * per-sentence history) and export formatting.
 *
 * Pure helpers in the spirit of languagePractice.js: only the *Storage
 * functions touch localStorage and recordSentenceScore only defaults its
 * timestamp to Date.now(), so the page component stays in charge of UI,
 * routing and analytics.
 */

import { tokenize } from './languagePractice.js';

/** Storage schema version for the dictation progress key below. */
export const DICTATION_PROGRESS_VERSION = 1;

/**
 * Separate storage key so dictation scores never rewrite (and never wipe)
 * the existing `repeater.language-practice.v1` state.
 */
export const DICTATION_PROGRESS_KEY = 'repeater.dictation-progress.v1';

/** Recent attempts kept per sentence (newest first). */
export const DICTATION_HISTORY_LIMIT = 10;

const TYPED_SNIPPET_LIMIT = 500;

const EMPTY_SENTENCE_PROGRESS = {
  lastScore: null,
  bestScore: null,
  attempts: 0,
  lastPracticedAt: null,
  history: [],
};

/**
 * Word-level longest-common-subsequence alignment of two token arrays.
 * Returns the matched count plus per-word flags for both sides so callers
 * can highlight which typed words were right and which original words were
 * missed.
 */
function alignTokens(reference, typed) {
  const n = reference.length;
  const m = typed.length;
  const referenceMatched = new Array(n).fill(false);
  const typedMatched = new Array(m).fill(false);
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));

  for (let i = 1; i <= n; i += 1) {
    for (let j = 1; j <= m; j += 1) {
      dp[i][j] =
        reference[i - 1] === typed[j - 1]
          ? dp[i - 1][j - 1] + 1
          : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }

  let matched = 0;
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (reference[i - 1] === typed[j - 1]) {
      referenceMatched[i - 1] = true;
      typedMatched[j - 1] = true;
      matched += 1;
      i -= 1;
      j -= 1;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i -= 1;
    } else {
      j -= 1;
    }
  }

  return { matched, referenceMatched, typedMatched };
}

/**
 * Score one dictation attempt against the original sentence.
 * Comparison ignores case, punctuation and extra whitespace (via tokenize),
 * and the symmetric formula also penalises typed words that are not in the
 * original. Returns { score, matched, total, typedTotal, words, typedWords }
 * where score is an integer 0-100 (100 when both sides are empty), words
 * flags the ORIGINAL sentence and typedWords flags what was typed.
 */
export function scoreDictation(originalText, typedText) {
  const original = tokenize(originalText);
  const typed = tokenize(typedText);

  if (original.length === 0 && typed.length === 0) {
    return { score: 100, matched: 0, total: 0, typedTotal: 0, words: [], typedWords: [] };
  }

  const { matched, referenceMatched, typedMatched } = alignTokens(original, typed);
  const denominator = original.length + typed.length;
  const score = denominator > 0 ? Math.round((matched * 200) / denominator) : 100;

  return {
    score,
    matched,
    total: original.length,
    typedTotal: typed.length,
    words: original.map((word, index) => ({ word, matched: referenceMatched[index] })),
    typedWords: typed.map((word, index) => ({ word, matched: typedMatched[index] })),
  };
}

/** Clamp any incoming score to an integer 0-100 (null when not a number). */
function clampScore(score) {
  if (typeof score !== 'number' || !Number.isFinite(score)) return null;
  return Math.min(100, Math.max(0, Math.round(score)));
}

/** Fresh, empty progress object in the current schema version. */
export function createDictationProgress() {
  return { version: DICTATION_PROGRESS_VERSION, sentences: {} };
}

function toHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter((item) => item && typeof item === 'object')
    .slice(0, DICTATION_HISTORY_LIMIT)
    .map((item) => ({
      score: clampScore(item.score) ?? 0,
      at: Number.isFinite(item.at) ? item.at : null,
      typed: typeof item.typed === 'string' ? item.typed.slice(0, TYPED_SNIPPET_LIMIT) : '',
    }));
}

/**
 * Coerce parsed JSON (or an already valid progress object) into a clean
 * progress object; a foreign version or malformed entries are dropped so a
 * corrupt store can never break the page.
 */
export function normalizeDictationProgress(raw) {
  const progress = createDictationProgress();
  if (!raw || typeof raw !== 'object' || raw.version !== DICTATION_PROGRESS_VERSION) {
    return progress;
  }
  if (!raw.sentences || typeof raw.sentences !== 'object') {
    return progress;
  }
  Object.keys(raw.sentences).forEach((key) => {
    const entry = raw.sentences[key];
    if (!entry || typeof entry !== 'object') return;
    const history = toHistory(entry.history);
    const lastScore = clampScore(entry.lastScore) ?? (history.length > 0 ? history[0].score : null);
    const bestScore = clampScore(entry.bestScore) ?? lastScore;
    const lastPracticedAt = Number.isFinite(entry.lastPracticedAt)
      ? entry.lastPracticedAt
      : history[0]?.at ?? null;
    progress.sentences[key] = {
      lastScore,
      bestScore,
      attempts: Number.isInteger(entry.attempts) && entry.attempts > 0 ? entry.attempts : history.length,
      lastPracticedAt,
      history,
    };
  });
  return progress;
}

/**
 * Read one sentence's progress entry (empty defaults when never practiced).
 * sentenceKey is the caller's sentence identifier (id or list index); it is
 * stringified so both work.
 */
export function getSentenceProgress(progress, sentenceKey) {
  const entry = progress?.sentences?.[String(sentenceKey)];
  if (!entry || typeof entry !== 'object') {
    return { ...EMPTY_SENTENCE_PROGRESS, history: [] };
  }
  return entry;
}

/**
 * Record one dictation attempt for a sentence. Pure: returns a NEW progress
 * object (persist it with saveDictationProgress). The entry keeps the last
 * score, best score, attempt count, timestamp and a bounded history of
 * recent attempts, newest first.
 */
export function recordSentenceScore(progress, sentenceKey, score, options = {}) {
  const next = normalizeDictationProgress(progress);
  const clamped = clampScore(score);
  if (clamped === null) return next;
  const previous = getSentenceProgress(next, sentenceKey);
  const at = Number.isFinite(options.at) ? options.at : Date.now();
  const typed = typeof options.typed === 'string' ? options.typed.slice(0, TYPED_SNIPPET_LIMIT) : '';
  next.sentences[String(sentenceKey)] = {
    lastScore: clamped,
    bestScore: previous.bestScore === null ? clamped : Math.max(previous.bestScore, clamped),
    attempts: previous.attempts + 1,
    lastPracticedAt: at,
    history: [{ score: clamped, at, typed }, ...previous.history].slice(0, DICTATION_HISTORY_LIMIT),
  };
  return next;
}

/**
 * Load the dictation progress from localStorage. Returns a fresh empty
 * structure when storage is unavailable, missing, corrupt or foreign.
 */
export function loadDictationProgress(storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return createDictationProgress();
  try {
    const raw = store.getItem(DICTATION_PROGRESS_KEY);
    if (!raw) return createDictationProgress();
    return normalizeDictationProgress(JSON.parse(raw));
  } catch {
    return createDictationProgress();
  }
}

/** Save the dictation progress to localStorage; returns true on success. */
export function saveDictationProgress(progress, storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return false;
  try {
    store.setItem(DICTATION_PROGRESS_KEY, JSON.stringify(normalizeDictationProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

/** Remove the saved dictation progress; returns true on success. */
export function clearDictationProgress(storage) {
  const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return false;
  try {
    store.removeItem(DICTATION_PROGRESS_KEY);
    return true;
  } catch {
    return false;
  }
}

function sentenceText(sentence) {
  return typeof sentence === 'string' ? sentence : sentence?.text ?? '';
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Look up a sentence's progress entry, tolerating both keying schemes the
 * page may use: the sentence id when present, else the list index. When
 * entries exist under both keys, the more-practiced one wins.
 */
function findSentenceEntry(progress, sentence, index) {
  const idKey =
    sentence && sentence.id !== undefined && sentence.id !== null ? String(sentence.id) : null;
  const byId = idKey ? progress.sentences[idKey] : undefined;
  const byIndex = progress.sentences[String(index)];
  if (byId && byIndex) {
    return byId.attempts >= byIndex.attempts ? byId : byIndex;
  }
  return byId || byIndex;
}

/**
 * Copy-friendly plain-text export: the sentence list with each line's
 * dictation result (last/best score, attempts, timestamp and the latest
 * typed text) when one exists.
 */
export function dictationResultsToText(sentences, progress) {
  const list = Array.isArray(sentences) ? sentences : [];
  const normalized = normalizeDictationProgress(progress);
  const lines = [`Dictation results — ${list.length} sentences`, ''];
  list.forEach((sentence, index) => {
    const entry = findSentenceEntry(normalized, sentence, index);
    lines.push(`${index + 1}. ${sentenceText(sentence)}`);
    if (entry && entry.attempts > 0) {
      const summaryParts = [
        `Last score: ${entry.lastScore ?? '–'}`,
        `Best: ${entry.bestScore ?? '–'}`,
        `Attempts: ${entry.attempts}`,
      ];
      if (entry.lastPracticedAt) {
        summaryParts.push(new Date(entry.lastPracticedAt).toISOString());
      }
      lines.push(`   ${summaryParts.join(' · ')}`);
      const typed = entry.history.find((item) => item.typed)?.typed;
      if (typed) {
        lines.push(`   Typed: "${typed}"`);
      }
    } else {
      lines.push('   Score: –');
    }
  });
  return lines.join('\n');
}

/**
 * CSV export of the sentence list with dictation results, one row per
 * sentence: index,sentence,last_score,best_score,attempts,last_practiced_at,typed
 */
export function dictationResultsToCsv(sentences, progress) {
  const list = Array.isArray(sentences) ? sentences : [];
  const normalized = normalizeDictationProgress(progress);
  const rows = ['index,sentence,last_score,best_score,attempts,last_practiced_at,typed'];
  list.forEach((sentence, index) => {
    const entry = findSentenceEntry(normalized, sentence, index);
    const typed = entry?.history?.find((item) => item.typed)?.typed ?? '';
    rows.push(
      [
        index + 1,
        csvEscape(sentenceText(sentence)),
        entry?.lastScore ?? '',
        entry?.bestScore ?? '',
        entry?.attempts ?? 0,
        entry?.lastPracticedAt ? new Date(entry.lastPracticedAt).toISOString() : '',
        csvEscape(typed),
      ].join(',')
    );
  });
  return rows.join('\n');
}
