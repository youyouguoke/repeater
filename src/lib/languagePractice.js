/*
 * Helpers for the /language-learning practice tools:
 * speech-recognition scoring, sentence lists, practice modes, cloze,
 * vocabulary, per-sentence notes, text/CSV export and localStorage persistence.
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

/*
 * Sentence practice model for /language-learning.
 *
 * Parsed subtitles become a numbered list with start/end times, a loop range
 * that contains only that sentence, and previous/next indexes. Chinese may be
 * empty and can be filled by hand. Clicking a word highlights it and attaches
 * a short definition. Modes: subtitles, vocabulary, shadowing, cloze,
 * dictation, notes. Cloze stays hidden until the answer is correct. Vocabulary
 * collects only clicked words. Notes are stored per sentence in localStorage
 * and read back on the next load. Shadowing keeps per-word correct/incorrect
 * and accuracy. This file does not touch the shared player, navigation, ads
 * or other routes, and it does not copy third-party lesson lines or brands.
 */

export const PRACTICE_MODES = Object.freeze([
  'subtitles',
  'vocabulary',
  'shadowing',
  'cloze',
  'dictation',
  'notes',
]);

export const PRACTICE_MODE_LABELS = Object.freeze({
  subtitles: '字幕',
  vocabulary: '词汇',
  shadowing: '跟读',
  cloze: '挖空',
  dictation: '听写',
  notes: '笔记',
});

const PRACTICE_MODE_ALIASES = {
  subtitles: 'subtitles',
  vocabulary: 'vocabulary',
  shadowing: 'shadowing',
  cloze: 'cloze',
  dictation: 'dictation',
  notes: 'notes',
  '字幕': 'subtitles',
  '词汇': 'vocabulary',
  '跟读': 'shadowing',
  '挖空': 'cloze',
  '听写': 'dictation',
  '笔记': 'notes',
};

export const NOTES_STORAGE_KEY = 'repeater.sentence-notes.v1';
export const NOTES_STORAGE_VERSION = 1;
export const CLOZE_PLACEHOLDER = '____';

const CLOZE_STRIDE = 3;
const CLOZE_SKIP = new Set([
  'a', 'an', 'the', 'to', 'of', 'and', 'or', 'in', 'on', 'at', 'for',
  'is', 'am', 'are', 'was', 'were', 'be', 'as', 'by', 'if', 'so', 'it',
]);

const APOSTROPHE = String.fromCharCode(39);
const CURLY_APOSTROPHE = String.fromCharCode(8217);

function contractionWord(left, right) {
  return left + APOSTROPHE + right;
}

const CONTRACTIONS = {
  [contractionWord('i', 'm')]: ['我是', 'I am'],
  [contractionWord('you', 're')]: ['你是', 'you are'],
  [contractionWord('we', 're')]: ['我们是', 'we are'],
  [contractionWord('they', 're')]: ['他们是', 'they are'],
  [contractionWord('it', 's')]: ['它是', 'it is'],
  [contractionWord('that', 's')]: ['那是', 'that is'],
  [contractionWord('what', 's')]: ['是什么', 'what is'],
  [contractionWord('there', 's')]: ['有', 'there is'],
  [contractionWord('don', 't')]: ['不要', 'do not'],
  [contractionWord('doesn', 't')]: ['并不', 'does not'],
  [contractionWord('didn', 't')]: ['没有', 'did not'],
  [contractionWord('can', 't')]: ['不能', 'cannot'],
  [contractionWord('won', 't')]: ['不会', 'will not'],
  [contractionWord('isn', 't')]: ['不是', 'is not'],
  [contractionWord('aren', 't')]: ['不是', 'are not'],
  [contractionWord('wasn', 't')]: ['不是', 'was not'],
  [contractionWord('weren', 't')]: ['不是', 'were not'],
  [contractionWord('i', 'll')]: ['我将', 'I will'],
  [contractionWord('let', 's')]: ['让我们', 'let us'],
  [contractionWord('i', 've')]: ['我已经', 'I have'],
  [contractionWord('i', 'd')]: ['我会', 'I would'],
};

const GLOSSARY = {
  a: ['一个', 'a'],
  an: ['一个', 'an'],
  the: ['这/那', 'the'],
  and: ['和', 'and'],
  or: ['或者', 'or'],
  but: ['但是', 'but'],
  if: ['如果', 'if'],
  so: ['所以', 'so'],
  because: ['因为', 'because'],
  not: ['不', 'not'],
  no: ['不', 'no'],
  yes: ['是的', 'yes'],
  to: ['向', 'to'],
  of: ['的', 'of'],
  in: ['在里面', 'in'],
  on: ['在上面', 'on'],
  at: ['在', 'at'],
  for: ['为了', 'for'],
  with: ['和…一起', 'with'],
  from: ['从', 'from'],
  by: ['由', 'by'],
  about: ['关于', 'about'],
  as: ['作为', 'as'],
  into: ['进入', 'into'],
  over: ['越过', 'over'],
  under: ['在下面', 'under'],
  after: ['在之后', 'after'],
  before: ['在之前', 'before'],
  between: ['在之间', 'between'],
  without: ['没有', 'without'],
  during: ['在期间', 'during'],
  while: ['当…时', 'while'],
  until: ['直到', 'until'],
  since: ['自从', 'since'],
  than: ['比', 'than'],
  then: ['然后', 'then'],
  also: ['也', 'also'],
  too: ['也', 'too'],
  very: ['非常', 'very'],
  just: ['只是', 'just'],
  only: ['只', 'only'],
  more: ['更多', 'more'],
  some: ['一些', 'some'],
  any: ['任何', 'any'],
  all: ['全部', 'all'],
  many: ['许多', 'many'],
  much: ['很多', 'much'],
  again: ['再一次', 'again'],
  please: ['请', 'please'],
  thanks: ['谢谢', 'thanks'],
  thank: ['感谢', 'thank'],
  sorry: ['对不起', 'sorry'],
  hello: ['你好', 'hello'],
  hi: ['你好', 'hi'],
  goodbye: ['再见', 'goodbye'],
  i: ['我', 'I'],
  you: ['你', 'you'],
  he: ['他', 'he'],
  she: ['她', 'she'],
  it: ['它', 'it'],
  we: ['我们', 'we'],
  they: ['他们', 'they'],
  me: ['我', 'me'],
  my: ['我的', 'my'],
  your: ['你的', 'your'],
  his: ['他的', 'his'],
  her: ['她的', 'her'],
  our: ['我们的', 'our'],
  their: ['他们的', 'their'],
  this: ['这个', 'this'],
  that: ['那个', 'that'],
  these: ['这些', 'these'],
  those: ['那些', 'those'],
  here: ['这里', 'here'],
  there: ['那里', 'there'],
  what: ['什么', 'what'],
  who: ['谁', 'who'],
  when: ['什么时候', 'when'],
  where: ['哪里', 'where'],
  why: ['为什么', 'why'],
  how: ['怎样', 'how'],
  which: ['哪个', 'which'],
  is: ['是', 'is'],
  am: ['是', 'am'],
  are: ['是', 'are'],
  was: ['是（过去）', 'was'],
  were: ['是（过去）', 'were'],
  be: ['是', 'be'],
  been: ['曾经是', 'been'],
  have: ['有', 'have'],
  has: ['有', 'has'],
  had: ['有（过去）', 'had'],
  do: ['做', 'do'],
  does: ['做', 'does'],
  did: ['做了', 'did'],
  will: ['将', 'will'],
  would: ['会', 'would'],
  can: ['能够', 'can'],
  could: ['可以', 'could'],
  should: ['应该', 'should'],
  may: ['可以', 'may'],
  might: ['也许', 'might'],
  must: ['必须', 'must'],
  want: ['想要', 'want'],
  need: ['需要', 'need'],
  like: ['喜欢', 'like'],
  love: ['爱', 'love'],
  know: ['知道', 'know'],
  think: ['认为', 'think'],
  see: ['看见', 'see'],
  look: ['看', 'look'],
  hear: ['听见', 'hear'],
  say: ['说', 'say'],
  said: ['说了', 'said'],
  tell: ['告诉', 'tell'],
  talk: ['交谈', 'talk'],
  speak: ['说', 'speak'],
  listen: ['听', 'listen'],
  read: ['读', 'read'],
  write: ['写', 'write'],
  go: ['去', 'go'],
  come: ['来', 'come'],
  make: ['制作', 'make'],
  get: ['得到', 'get'],
  take: ['拿', 'take'],
  give: ['给', 'give'],
  find: ['找到', 'find'],
  use: ['使用', 'use'],
  work: ['工作', 'work'],
  play: ['玩', 'play'],
  help: ['帮助', 'help'],
  try: ['尝试', 'try'],
  start: ['开始', 'start'],
  stop: ['停止', 'stop'],
  open: ['打开', 'open'],
  close: ['关闭', 'close'],
  good: ['好的', 'good'],
  bad: ['坏的', 'bad'],
  new: ['新的', 'new'],
  old: ['旧的', 'old'],
  big: ['大的', 'big'],
  small: ['小的', 'small'],
  long: ['长的', 'long'],
  short: ['短的', 'short'],
  hard: ['困难的', 'hard'],
  harder: ['更难的', 'harder'],
  expected: ['预期的', 'expected'],
  honestly: ['老实说', 'honestly'],
  right: ['正确的', 'right'],
  left: ['左边', 'left'],
  time: ['时间', 'time'],
  day: ['天', 'day'],
  word: ['单词', 'word'],
  sentence: ['句子', 'sentence'],
  video: ['视频', 'video'],
  people: ['人们', 'people'],
  world: ['世界', 'world'],
  now: ['现在', 'now'],
  today: ['今天', 'today'],
  tomorrow: ['明天', 'tomorrow'],
  yesterday: ['昨天', 'yesterday'],
  always: ['总是', 'always'],
  never: ['从不', 'never'],
  often: ['经常', 'often'],
  still: ['仍然', 'still'],
  already: ['已经', 'already'],
  really: ['真正地', 'really'],
  well: ['好地', 'well'],
  up: ['向上', 'up'],
  down: ['向下', 'down'],
  out: ['出去', 'out'],
  back: ['回来', 'back'],
  one: ['一', 'one'],
  two: ['二', 'two'],
  three: ['三', 'three'],
  first: ['第一', 'first'],
  next: ['下一个', 'next'],
  last: ['最后', 'last'],
  same: ['相同的', 'same'],
  quick: ['快的', 'quick'],
  brown: ['棕色的', 'brown'],
  fox: ['狐狸', 'fox'],
  jumps: ['跳', 'jumps'],
  lazy: ['懒的', 'lazy'],
  cat: ['猫', 'cat'],
  dog: ['狗', 'dog'],
  test: ['测试', 'test'],
  english: ['英语', 'English'],
  chinese: ['中文', 'Chinese'],
  click: ['点击', 'click'],
  practice: ['练习', 'practice'],
  learn: ['学习', 'learn'],
  loop: ['循环', 'loop'],
  im: ['我是', 'I am'],
  dont: ['不要', 'do not'],
  cant: ['不能', 'cannot'],
  wont: ['不会', 'will not'],
  youre: ['你是', 'you are'],
  theyre: ['他们是', 'they are'],
  isnt: ['不是', 'is not'],
  arent: ['不是', 'are not'],
  didnt: ['没有', 'did not'],
  doesnt: ['并不', 'does not'],
  wasnt: ['不是', 'was not'],
  werent: ['不是', 'were not'],
  thats: ['那是', 'that is'],
  whats: ['是什么', 'what is'],
  theres: ['有', 'there is'],
  lets: ['让我们', 'let us'],
  ive: ['我已经', 'I have'],
  its: ['它的', 'its'],
  ill: ['生病的', 'ill'],
  id: ['身份', 'id'],
};

function finiteNumber(value, fallback) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function sentenceEnd(sentence, start) {
  if (!sentence || typeof sentence !== 'object') return start;
  const end = finiteNumber(sentence.end, null);
  if (end != null) return Math.max(start, end);
  const dur = finiteNumber(sentence.dur, finiteNumber(sentence.duration, null));
  if (dur != null) return Math.max(start, start + Math.max(0, dur));
  return start;
}

function normalizeTranslation(value) {
  return typeof value === 'string' ? value : '';
}

function isBuiltSentence(sentence) {
  return Boolean(
    sentence
    && typeof sentence === 'object'
    && Number.isInteger(sentence.number)
    && sentence.loop
    && Number.isFinite(sentence.loop.start)
    && Number.isFinite(sentence.loop.end)
  );
}

function ensureBuilt(sentences) {
  if (Array.isArray(sentences) && (sentences.length === 0 || sentences.every(isBuiltSentence))) {
    return sentences;
  }
  return buildSentenceList(sentences);
}

function resolveStorage(storage) {
  return storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
}

function emptyNotes() {
  return { version: NOTES_STORAGE_VERSION, notes: {} };
}

function contractionKey(word) {
  return String(word ?? '')
    .toLowerCase()
    .split(CURLY_APOSTROPHE)
    .join(APOSTROPHE)
    .replace(/[^a-z0-9']/g, '');
}

function normalizeRawSentence(sentence, index, total) {
  const isObject = Boolean(sentence && typeof sentence === 'object' && !Array.isArray(sentence));
  const text = typeof sentence === 'string' ? sentence : (isObject ? sentence.text ?? '' : '');
  const start = Math.max(0, finiteNumber(isObject ? sentence.start : 0, 0));
  const end = sentenceEnd(isObject ? sentence : null, start);
  const id = isObject && sentence.id != null && sentence.id !== '' ? String(sentence.id) : `s${index + 1}`;
  return {
    ...(isObject ? sentence : {}),
    id,
    number: index + 1,
    index,
    start,
    end,
    text: String(text),
    translation: isObject ? normalizeTranslation(sentence.translation) : '',
    previousIndex: index > 0 ? index - 1 : null,
    nextIndex: index < total - 1 ? index + 1 : null,
  };
}

/**
 * Loop interval for one sentence only: its own start and end, not a span
 * that includes the previous or next sentence.
 * Accepts a sentence object or (start, end) numbers.
 */
export function sentenceLoopBounds(sentenceOrStart, maybeEnd) {
  if (typeof sentenceOrStart === 'number' || typeof sentenceOrStart === 'string') {
    const start = Math.max(0, finiteNumber(sentenceOrStart, 0));
    const end = Math.max(start, finiteNumber(maybeEnd, start));
    return { start, end };
  }
  const start = Math.max(0, finiteNumber(sentenceOrStart?.start, 0));
  const end = Math.max(start, sentenceEnd(sentenceOrStart, start));
  return { start, end };
}

/**
 * Build the sentence list from parsed subtitles (or a fetch result with
 * a sentences array). Each item has a 1-based number, start/end, a loop
 * range containing only that sentence, and previous/next indexes.
 */
export function buildSentenceList(parsed) {
  const raw = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.sentences)
      ? parsed.sentences
      : [];
  return raw.map((sentence, index) => {
    const normalized = normalizeRawSentence(sentence, index, raw.length);
    return {
      ...normalized,
      loop: sentenceLoopBounds(normalized),
    };
  });
}

export function getSentenceAt(sentences, index) {
  if (!Array.isArray(sentences) || !Number.isInteger(index) || index < 0 || index >= sentences.length) {
    return null;
  }
  return sentences[index];
}

export function previousSentenceIndex(sentences, index) {
  const list = Array.isArray(sentences) ? sentences : [];
  if (list.length === 0 || !Number.isInteger(index) || index <= 0 || index >= list.length) return null;
  return index - 1;
}

export function nextSentenceIndex(sentences, index) {
  const list = Array.isArray(sentences) ? sentences : [];
  if (list.length === 0 || !Number.isInteger(index) || index < 0 || index >= list.length - 1) return null;
  return index + 1;
}

/** Loop range plus previous/next index for the sentence at index. */
export function loopRangeForSentence(sentences, index) {
  const list = ensureBuilt(sentences);
  const sentence = getSentenceAt(list, index);
  if (!sentence) return null;
  const loop = sentence.loop || sentenceLoopBounds(sentence);
  return {
    index: sentence.index ?? index,
    number: sentence.number ?? index + 1,
    start: loop.start,
    end: loop.end,
    previousIndex: sentence.previousIndex ?? previousSentenceIndex(list, index),
    nextIndex: sentence.nextIndex ?? nextSentenceIndex(list, index),
  };
}

export function sentenceNavigation(sentences, index) {
  const list = ensureBuilt(sentences);
  const sentence = getSentenceAt(list, index);
  if (!sentence) {
    return {
      index: null,
      number: null,
      start: null,
      end: null,
      previousIndex: null,
      nextIndex: null,
      loop: null,
      sentence: null,
    };
  }
  return {
    index: sentence.index,
    number: sentence.number,
    start: sentence.start,
    end: sentence.end,
    previousIndex: sentence.previousIndex,
    nextIndex: sentence.nextIndex,
    loop: { start: sentence.loop.start, end: sentence.loop.end },
    sentence,
  };
}

/** Chinese may be an empty string. Hand-fill by index or sentence id. */
export function setSentenceTranslation(sentences, indexOrId, translation) {
  const list = Array.isArray(sentences) ? sentences : [];
  const text = translation == null ? '' : String(translation);
  const byIndex = Number.isInteger(indexOrId) && indexOrId >= 0 && indexOrId < list.length;
  return list.map((sentence, index) => {
    const idMatch = !byIndex && sentence?.id != null && String(sentence.id) === String(indexOrId);
    if ((byIndex && index === indexOrId) || idMatch) {
      return { ...sentence, translation: text };
    }
    return sentence;
  });
}

export function sentenceTranslation(sentence) {
  return normalizeTranslation(sentence?.translation);
}

export function normalizePracticeMode(mode) {
  if (typeof mode !== 'string') return null;
  const trimmed = mode.trim();
  return PRACTICE_MODE_ALIASES[trimmed.toLowerCase()] || PRACTICE_MODE_ALIASES[trimmed] || null;
}

export function isPracticeMode(mode) {
  return normalizePracticeMode(mode) !== null;
}

/** Switch among the six practice modes. Unknown values fall back. */
export function switchPracticeMode(mode, fallback = 'subtitles') {
  return normalizePracticeMode(mode) || normalizePracticeMode(fallback) || 'subtitles';
}

export function getPracticeModeLabel(mode) {
  const id = normalizePracticeMode(mode);
  return id ? PRACTICE_MODE_LABELS[id] : '';
}

export function practiceModeList() {
  return PRACTICE_MODES.map((id) => ({ id, label: PRACTICE_MODE_LABELS[id] }));
}

export function adjacentPracticeMode(mode, direction) {
  const current = switchPracticeMode(mode, 'subtitles');
  const index = PRACTICE_MODES.indexOf(current);
  const back = direction === 'previous' || direction === 'prev' || direction === -1;
  const nextIndex = index + (back ? -1 : 1);
  if (nextIndex < 0 || nextIndex >= PRACTICE_MODES.length) return current;
  return PRACTICE_MODES[nextIndex];
}

export function splitSentenceWords(text) {
  const source = String(text ?? '');
  const parts = [];
  let current = '';
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (char.trim() === '') {
      if (current) {
        parts.push(current);
        current = '';
      }
    } else {
      current += char;
    }
  }
  if (current) parts.push(current);
  return parts.map((word, index) => ({
    index,
    word,
    normalized: normalizeWord(word),
  }));
}

/**
 * Short definition for a clicked word. Known words use the built-in gloss.
 * Unknown words are not given a guessed meaning.
 */
export function shortDefinition(word, override) {
  const raw = word == null ? '' : String(word);
  const normalized = normalizeWord(raw);
  const contraction = CONTRACTIONS[contractionKey(raw)];
  const known = contraction || (normalized ? GLOSSARY[normalized] : null);
  const gloss = known ? known[0] : '';
  const english = known ? known[1] : '';
  let text = gloss || (raw ? '暂无内置释义' : '');
  let knownFlag = Boolean(gloss);
  if (typeof override === 'string') {
    text = override;
    knownFlag = override.trim() !== '';
  } else if (override && typeof override === 'object') {
    const custom = typeof override.text === 'string'
      ? override.text
      : (typeof override.gloss === 'string' ? override.gloss : '');
    if (custom) {
      text = custom;
      knownFlag = true;
    }
  }
  const customEnglish = override && typeof override === 'object' && typeof override.english === 'string'
    ? override.english
    : english;
  return {
    word: raw,
    normalized,
    text,
    gloss,
    short: text,
    english: customEnglish,
    known: knownFlag,
  };
}

/** Mark one word highlighted and attach its short definition. */
export function highlightSentenceWord(text, wordIndex, definitionOverride) {
  const tokens = splitSentenceWords(text);
  const selectedIndex = Number.isInteger(wordIndex) && wordIndex >= 0 && wordIndex < tokens.length
    ? wordIndex
    : null;
  const words = tokens.map((entry) => {
    const highlighted = entry.index === selectedIndex;
    const definition = highlighted ? shortDefinition(entry.word, definitionOverride) : null;
    return {
      index: entry.index,
      word: entry.word,
      normalized: entry.normalized,
      highlighted,
      definition,
      gloss: definition ? definition.text : '',
    };
  });
  const selected = selectedIndex === null ? null : words[selectedIndex];
  return {
    wordIndex: selected ? selected.index : null,
    word: selected ? selected.word : null,
    highlighted: Boolean(selected),
    definition: selected ? selected.definition : null,
    gloss: selected ? selected.gloss : '',
    words,
  };
}

export function applyWordHighlight(sentence, wordIndex, definitionOverride) {
  const text = typeof sentence === 'string' ? sentence : sentence?.text;
  const highlight = highlightSentenceWord(text, wordIndex, definitionOverride);
  const base = sentence && typeof sentence === 'object' && !Array.isArray(sentence) ? sentence : {};
  return {
    ...base,
    text: text == null ? '' : String(text),
    words: highlight.words,
    highlightedWord: highlight.highlighted
      ? {
          index: highlight.wordIndex,
          word: highlight.word,
          highlighted: true,
          definition: highlight.definition,
          gloss: highlight.gloss,
        }
      : null,
  };
}

function asClickedWord(selection) {
  if (!selection || typeof selection !== 'object') return null;
  if (selection.highlighted === true && selection.word) return selection;
  if (selection.highlightedWord && selection.highlightedWord.word) {
    return {
      highlighted: true,
      word: selection.highlightedWord.word,
      normalized: selection.highlightedWord.normalized,
      definition: selection.highlightedWord.definition,
    };
  }
  return null;
}

/** Add a word only when it was clicked (highlighted). Duplicates are skipped. */
export function collectVocabularyWord(vocabulary, selection) {
  const list = Array.isArray(vocabulary) ? vocabulary.map((item) => ({ ...item })) : [];
  const picked = asClickedWord(selection);
  if (!picked) return list;
  const normalized = picked.definition?.normalized || picked.normalized || normalizeWord(picked.word);
  if (!normalized) return list;
  if (list.some((item) => item.normalized === normalized)) return list;
  list.push({
    word: picked.word,
    normalized,
    highlighted: true,
    definition: picked.definition || shortDefinition(picked.word),
  });
  return list;
}

function applyClozeVisibility(text, blanks) {
  const tokens = splitSentenceWords(text);
  const byIndex = new Map((blanks || []).map((blank) => [blank.index, blank]));
  return tokens.map((entry) => {
    const blank = byIndex.get(entry.index);
    if (!blank) {
      return {
        index: entry.index,
        word: entry.word,
        blank: false,
        hidden: false,
        revealed: true,
        display: entry.word,
      };
    }
    const revealed = blank.revealed === true;
    return {
      index: entry.index,
      word: revealed ? entry.word : '',
      blank: true,
      hidden: !revealed,
      revealed,
      display: revealed ? entry.word : '',
    };
  });
}

/**
 * Hide some content words. Display fields stay empty until a correct fill.
 * blanks[].answer is for checking only and must not be rendered while hidden.
 */
export function buildCloze(text, options) {
  const source = String(text ?? '');
  const tokens = splitSentenceWords(source);
  const strideOption = options && Number.isInteger(options.stride) ? options.stride : CLOZE_STRIDE;
  const stride = strideOption > 0 ? strideOption : CLOZE_STRIDE;
  const eligible = tokens.filter((entry) => entry.normalized.length >= 2 && !CLOZE_SKIP.has(entry.normalized));
  const chosen = [];
  eligible.forEach((entry, contentIndex) => {
    if ((contentIndex + 1) % stride === 0) chosen.push(entry);
  });
  if (chosen.length === 0 && eligible.length > 0) {
    chosen.push(eligible[eligible.length - 1]);
  } else if (chosen.length === 0) {
    const fallback = [...tokens].reverse().find((entry) => entry.normalized);
    if (fallback) chosen.push(fallback);
  }
  const blanks = chosen.map((entry) => ({
    index: entry.index,
    answer: entry.word,
    normalized: entry.normalized,
    hidden: true,
    revealed: false,
    attempt: '',
  }));
  return {
    text: source,
    blanks,
    words: applyClozeVisibility(source, blanks),
  };
}

/** Wrong answers stay hidden. A normalized match reveals that blank only. */
export function fillClozeBlank(cloze, wordIndex, attempt) {
  if (!cloze || typeof cloze !== 'object') return buildCloze('');
  const source = typeof cloze.text === 'string' ? cloze.text : '';
  const attemptText = attempt == null ? '' : String(attempt);
  const attemptNormalized = normalizeWord(attemptText);
  const blanks = (Array.isArray(cloze.blanks) ? cloze.blanks : []).map((blank) => {
    if (!blank || blank.index !== wordIndex) return { ...blank };
    if (blank.revealed) return { ...blank };
    const correct = attemptNormalized !== '' && attemptNormalized === blank.normalized;
    return {
      ...blank,
      hidden: !correct,
      revealed: correct,
      attempt: attemptText,
    };
  });
  return {
    text: source,
    blanks,
    words: applyClozeVisibility(source, blanks),
  };
}

export function isClozeHidden(cloze, wordIndex) {
  const blank = (cloze?.blanks || []).find((item) => item.index === wordIndex);
  if (!blank) return false;
  return blank.hidden === true && blank.revealed !== true;
}

export function clozeDisplayText(cloze) {
  const tokens = cloze?.words || [];
  if (tokens.length === 0) return '';
  return tokens
    .map((word) => (word.hidden ? CLOZE_PLACEHOLDER : (word.display || word.word || '')))
    .join(' ');
}

/**
 * Per-sentence notes. Nothing is cached in memory: a later loadSentenceNotes
 * call is the refresh read-back. Key is separate from practice and dictation
 * storage so those saves cannot wipe notes.
 */
export function loadSentenceNotes(storage) {
  const store = resolveStorage(storage);
  if (!store) return emptyNotes();
  try {
    const raw = store.getItem(NOTES_STORAGE_KEY);
    if (!raw) return emptyNotes();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== NOTES_STORAGE_VERSION) {
      return emptyNotes();
    }
    if (!parsed.notes || typeof parsed.notes !== 'object' || Array.isArray(parsed.notes)) {
      return emptyNotes();
    }
    const notes = {};
    Object.keys(parsed.notes).forEach((key) => {
      const value = parsed.notes[key];
      if (typeof value === 'string') {
        notes[key] = value;
      } else if (value && typeof value === 'object' && typeof value.text === 'string') {
        notes[key] = value.text;
      }
    });
    return { version: NOTES_STORAGE_VERSION, notes };
  } catch {
    return emptyNotes();
  }
}

export function loadSentenceNote(sentenceKey, storage) {
  if (sentenceKey == null || sentenceKey === '') return '';
  const value = loadSentenceNotes(storage).notes[String(sentenceKey)];
  return typeof value === 'string' ? value : '';
}

export function saveSentenceNote(sentenceKey, note, storage) {
  const store = resolveStorage(storage);
  if (!store || sentenceKey == null || sentenceKey === '') return false;
  const notes = { ...loadSentenceNotes(store).notes };
  const key = String(sentenceKey);
  const text = note == null ? '' : String(note);
  if (text) notes[key] = text;
  else delete notes[key];
  try {
    store.setItem(NOTES_STORAGE_KEY, JSON.stringify({
      version: NOTES_STORAGE_VERSION,
      notes,
    }));
    return true;
  } catch {
    return false;
  }
}

/** Write a note and immediately read it back from storage. */
export function rememberSentenceNote(sentenceKey, note, storage) {
  const saved = saveSentenceNote(sentenceKey, note, storage);
  return {
    saved,
    note: loadSentenceNote(sentenceKey, storage),
  };
}

export function attachSavedNotes(sentences, storage) {
  const saved = loadSentenceNotes(storage).notes;
  return (Array.isArray(sentences) ? sentences : []).map((sentence, index) => {
    if (!sentence || typeof sentence !== 'object') return sentence;
    const id = sentence.id != null ? String(sentence.id) : String(index);
    return {
      ...sentence,
      note: typeof saved[id] === 'string' ? saved[id] : '',
    };
  });
}

/**
 * Shadowing state: per-word correct/incorrect plus accuracy.
 * accuracy is the 0-1 ratio; accuracyPercent is 0-100.
 */
export function createShadowingState(originalText, spokenText) {
  const score = scoreSpeech(originalText, spokenText);
  const words = score.words.map((entry) => ({
    word: entry.word,
    correct: entry.matched === true,
    incorrect: entry.matched !== true,
    matched: entry.matched === true,
  }));
  return {
    originalText: String(originalText ?? ''),
    spokenText: String(spokenText ?? ''),
    words,
    accuracy: score.accuracy,
    accuracyPercent: score.accuracyPercent,
    matched: score.matched,
    total: score.total,
  };
}

function blankPracticeState() {
  return {
    mode: 'subtitles',
    sentences: [],
    currentIndex: 0,
    highlighted: null,
    vocabulary: [],
    clozeBySentence: {},
    shadowing: null,
    note: '',
    noteSaved: false,
  };
}

export function createPracticeState(parsedSentences, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const sentences = buildSentenceList(parsedSentences);
  const requested = opts.currentIndex;
  const currentIndex = Number.isInteger(requested) && requested >= 0 && requested < sentences.length
    ? requested
    : 0;
  const mode = switchPracticeMode(opts.mode, 'subtitles');
  return setPracticeMode({
    ...blankPracticeState(),
    mode,
    sentences,
    currentIndex,
  }, mode);
}

/** Switching mode changes the practice surface, not just a label. */
export function setPracticeMode(state, mode, storage) {
  const base = state && typeof state === 'object' && Array.isArray(state.sentences)
    ? state
    : blankPracticeState();
  const nextMode = switchPracticeMode(mode, base.mode);
  const clozeBySentence = base.clozeBySentence && typeof base.clozeBySentence === 'object'
    ? { ...base.clozeBySentence }
    : {};
  const sentence = getSentenceAt(base.sentences, base.currentIndex);
  if (nextMode === 'cloze' && sentence && !clozeBySentence[sentence.id]) {
    clozeBySentence[sentence.id] = buildCloze(sentence.text);
  }
  const note = nextMode === 'notes' && sentence
    ? loadSentenceNote(sentence.id, storage)
    : (typeof base.note === 'string' ? base.note : '');
  return {
    mode: nextMode,
    sentences: base.sentences,
    currentIndex: Number.isInteger(base.currentIndex) ? base.currentIndex : 0,
    highlighted: base.highlighted ?? null,
    vocabulary: Array.isArray(base.vocabulary) ? base.vocabulary : [],
    clozeBySentence,
    shadowing: base.shadowing ?? null,
    note,
    noteSaved: base.noteSaved === true,
  };
}

export function practiceView(state, storage) {
  const sentences = Array.isArray(state?.sentences) ? state.sentences : [];
  const currentIndex = Number.isInteger(state?.currentIndex) ? state.currentIndex : 0;
  const sentence = getSentenceAt(sentences, currentIndex);
  const mode = switchPracticeMode(state?.mode, 'subtitles');
  const base = {
    mode,
    label: getPracticeModeLabel(mode),
    index: sentence ? sentence.index : null,
    number: sentence ? sentence.number : null,
    loop: sentence ? sentenceLoopBounds(sentence) : null,
    previousIndex: sentence ? sentence.previousIndex : null,
    nextIndex: sentence ? sentence.nextIndex : null,
  };
  if (mode === 'vocabulary') {
    return {
      ...base,
      items: Array.isArray(state?.vocabulary) ? state.vocabulary : [],
    };
  }
  if (mode === 'shadowing') {
    return {
      ...base,
      text: sentence ? sentence.text : '',
      shadowing: state?.shadowing || null,
    };
  }
  if (mode === 'cloze') {
    const stored = sentence && state?.clozeBySentence ? state.clozeBySentence[sentence.id] : null;
    return {
      ...base,
      cloze: stored || buildCloze(sentence ? sentence.text : ''),
      showText: false,
    };
  }
  if (mode === 'dictation') {
    return {
      ...base,
      textHidden: true,
      text: '',
    };
  }
  if (mode === 'notes') {
    return {
      ...base,
      text: sentence ? sentence.text : '',
      note: sentence ? loadSentenceNote(sentence.id, storage) : '',
    };
  }
  return {
    ...base,
    text: sentence ? sentence.text : '',
    translation: sentenceTranslation(sentence),
    showText: true,
    showTranslation: true,
  };
}

export function currentSentence(state) {
  return getSentenceAt(state?.sentences, state?.currentIndex);
}

export function clickPracticeWord(state, wordIndex, definitionOverride) {
  if (!state || !Array.isArray(state.sentences)) return state;
  const sentence = currentSentence(state);
  if (!sentence) return state;
  const highlighted = highlightSentenceWord(sentence.text, wordIndex, definitionOverride);
  return {
    ...state,
    highlighted,
    vocabulary: collectVocabularyWord(state.vocabulary, highlighted),
  };
}

export function submitPracticeCloze(state, wordIndex, attempt) {
  const prepared = state?.mode === 'cloze' ? state : setPracticeMode(state, 'cloze');
  const sentence = currentSentence(prepared);
  if (!sentence) return prepared;
  const current = prepared.clozeBySentence[sentence.id] || buildCloze(sentence.text);
  return {
    ...prepared,
    mode: 'cloze',
    clozeBySentence: {
      ...prepared.clozeBySentence,
      [sentence.id]: fillClozeBlank(current, wordIndex, attempt),
    },
  };
}

export function fillPracticeTranslation(state, translation, index) {
  if (!state || !Array.isArray(state.sentences)) return state;
  const target = index == null ? state.currentIndex : index;
  return {
    ...state,
    sentences: setSentenceTranslation(state.sentences, target, translation),
  };
}

export function recordPracticeShadowing(state, spokenText) {
  const base = state && typeof state === 'object' ? state : createPracticeState([]);
  const sentence = currentSentence(base);
  return {
    ...base,
    shadowing: createShadowingState(sentence?.text ?? '', spokenText),
  };
}

export function goToSentence(state, index, storage) {
  if (!state || !Array.isArray(state.sentences)) return state;
  if (!getSentenceAt(state.sentences, index)) return state;
  const moved = {
    ...state,
    currentIndex: index,
    highlighted: null,
    shadowing: null,
  };
  if (moved.mode === 'cloze' || moved.mode === 'notes') {
    return setPracticeMode(moved, moved.mode, storage);
  }
  return moved;
}

export function goToPreviousSentence(state, storage) {
  const index = previousSentenceIndex(state?.sentences, state?.currentIndex);
  if (index === null) return state;
  return goToSentence(state, index, storage);
}

export function goToNextSentence(state, storage) {
  const index = nextSentenceIndex(state?.sentences, state?.currentIndex);
  if (index === null) return state;
  return goToSentence(state, index, storage);
}

export function activeSentenceLoop(state) {
  if (!state) return null;
  return loopRangeForSentence(state.sentences, state.currentIndex);
}

export function savePracticeNote(state, note, storage) {
  const sentence = currentSentence(state);
  if (!sentence) return state;
  const remembered = rememberSentenceNote(sentence.id, note, storage);
  const expected = note == null ? '' : String(note);
  return {
    ...state,
    note: remembered.note,
    noteSaved: remembered.saved && remembered.note === expected,
  };
}

/*
 * Sentence-pause, translation-mask, and sentence-key helpers for
 * /language-learning. Cue times are the subtitle sentence start/end values
 * produced by the subtitle parser. The page and YouTube sentence player
 * share these decisions so playback, masks, and keys stay in one place.
 */

export const CUE_END_TOLERANCE_SECONDS = 0.08;
const CUE_START_LEAD_SECONDS = 0.25;

const SENTENCE_SHORTCUT_ACTIONS = {
  p: 'previous',
  arrowleft: 'previous',
  s: 'replay',
  n: 'next',
  arrowright: 'next',
};

export function sentenceMaskKey(sentence, index) {
  if (sentence && sentence.id != null && sentence.id !== '') return String(sentence.id);
  return String(index);
}

export function isTranslationRevealed(maskState, sentenceKey) {
  if (!maskState || sentenceKey == null || sentenceKey === '') return false;
  return maskState[String(sentenceKey)] === true;
}

export function toggleTranslationReveal(maskState, sentenceKey) {
  const next = maskState && typeof maskState === 'object' ? { ...maskState } : {};
  if (sentenceKey == null || sentenceKey === '') return next;
  const key = String(sentenceKey);
  if (next[key] === true) delete next[key];
  else next[key] = true;
  return next;
}

/**
 * True when playback has reached the end of the current subtitle cue.
 * Invalid or tiny cues never pause, so a missing caption cannot freeze the player.
 */
export function shouldPauseAtCueEnd(currentTime, cueEnd, options) {
  const opts = options && typeof options === 'object' ? options : {};
  if (opts.enabled === false || opts.alreadyHeld === true) return false;
  const tolerance = Number.isFinite(opts.tolerance) ? opts.tolerance : CUE_END_TOLERANCE_SECONDS;
  const time = Number(currentTime);
  const end = Number(cueEnd);
  if (!Number.isFinite(time) || !Number.isFinite(end)) return false;
  const start = Number.isFinite(Number(opts.cueStart)) ? Number(opts.cueStart) : 0;
  if (end - Math.max(0, start) < 0.2) return false;
  return time >= end - tolerance;
}

/**
 * Decide whether the playhead should stop at this cue.
 * Playback must be observed inside the cue before a pause, so a seek away
 * from a previous cue end cannot immediately pause the next sentence.
 */
export function evaluateCuePause(snapshot) {
  const opts = snapshot && typeof snapshot === 'object' ? snapshot : {};
  if (opts.enabled === false) {
    return { action: 'continue', seenInsideCue: false, alreadyHeld: false };
  }
  const start = Number(opts.cueStart);
  const end = Number(opts.cueEnd);
  const time = Number(opts.currentTime);
  const tolerance = Number.isFinite(opts.tolerance) ? opts.tolerance : CUE_END_TOLERANCE_SECONDS;
  let seenInsideCue = opts.seenInsideCue === true;
  let alreadyHeld = opts.alreadyHeld === true;
  if (
    Number.isFinite(time)
    && Number.isFinite(start)
    && Number.isFinite(end)
    && time >= start - CUE_START_LEAD_SECONDS
    && time < end - tolerance
  ) {
    seenInsideCue = true;
    alreadyHeld = false;
  }
  if (seenInsideCue && shouldPauseAtCueEnd(time, end, {
    enabled: true,
    alreadyHeld,
    cueStart: start,
    tolerance,
  })) {
    return { action: 'pause', seenInsideCue: false, alreadyHeld: true };
  }
  return { action: 'continue', seenInsideCue, alreadyHeld };
}

export function indexAfterSentencePause(sentences, index) {
  const next = nextSentenceIndex(sentences, index);
  if (next !== null) return next;
  const list = Array.isArray(sentences) ? sentences : [];
  if (Number.isInteger(index) && index >= 0 && index < list.length) return index;
  return null;
}

/** Play after a cue-end hold enters the next subtitle instead of toggling in place. */
export function playbackActionAfterCueHold(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const nextIndex = indexAfterSentencePause(opts.sentences, opts.index);
  if (opts.isPlaying || !opts.held || !opts.pauseEnabled || nextIndex === null) {
    return { type: 'toggle', index: null };
  }
  return { type: 'enter-next-cue', index: nextIndex };
}

export function sentenceShortcutAction(key) {
  if (typeof key !== 'string') return null;
  return SENTENCE_SHORTCUT_ACTIONS[key.toLowerCase()] || null;
}

export function sentenceShortcutLegend() {
  return 'P or ← previous sentence, S replay current sentence, N or → next sentence';
}

export function isTextEntryTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = typeof target.tagName === 'string' ? target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable === true;
}
