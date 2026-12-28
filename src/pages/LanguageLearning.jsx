import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Languages,
  Link2,
  Upload,
  Play,
  Pause,
  Mic,
  PencilLine,
  ArrowUp,
  ListChecks,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import VideoPlayer from '../components/VideoPlayer';
import VideoTimeline from '../components/VideoTimeline';
import VideoControlDeck from '../components/VideoControlDeck';
import YouTubeSentencePlayer from '../components/YouTubeSentencePlayer';
import { trackEvent, trackPageview, EVENTS } from '../lib/analytics';
import { parseVideoLink, fetchVideoAsFile, formatTime } from '../lib/languageLearning';
import { languageLearningPage } from '../lib/site-config';
import { fetchYouTubeSentences, extractVideoId } from '../lib/subtitles';
import {
  scoreSpeech,
  sentencesToText,
  sentencesToCsv,
  dictationToText,
  dictationToCsv,
  downloadTextFile,
  loadPracticeState,
  savePracticeState,
  buildSentenceList,
  highlightSentenceWord,
  setSentenceTranslation,
  switchPracticeMode,
  buildCloze,
  fillClozeBlank,
  collectVocabularyWord,
  loadSentenceNotes,
  saveSentenceNote,
  CLOZE_PLACEHOLDER,
  sentenceLoopBounds,
  sentenceMaskKey,
  toggleTranslationReveal,
  isTranslationRevealed,
  sentenceShortcutAction,
  sentenceShortcutLegend,
  isTextEntryTarget,
  playbackActionAfterCueHold,
  evaluateCuePause,
} from '../lib/languagePractice';
import {
  scoreDictation,
  recordSentenceScore,
  loadDictationProgress,
  saveDictationProgress,
  getSentenceProgress,
  dictationResultsToText,
  dictationResultsToCsv,
} from '../lib/dictation';
import '../styles/language-learning.css';

// FAQ content is also rendered as FAQPage JSON-LD so search engines can
// extract the question/answer pairs.
const FAQ_ITEMS = [
  {
    q: 'How do I loop a single sentence from a YouTube video?',
    a: 'Paste the YouTube link into the tool above and press Load. The page fetches the English captions and builds a sentence list with timestamps. Click any sentence and the player jumps to it and loops that sentence automatically; you can fine-tune the A and B loop points at any time.',
  },
  {
    q: 'How does shadowing practice work?',
    a: 'Shadowing means speaking along with the audio almost simultaneously. Loop one sentence, listen to it a few times, then speak over the loop, copying the rhythm, stress and intonation. The built-in microphone check listens to your attempt and scores how many words of the original sentence it recognized.',
  },
  {
    q: 'Can I practice offline or with local video files?',
    a: 'Yes. Upload an MP4, WebM or MOV file and everything — looping, subtitles, shadowing and dictation — runs locally in your browser, so it keeps working without a network once the page is loaded. Your file never leaves your device.',
  },
  {
    q: 'Which browsers support the speech recognition scoring?',
    a: 'The microphone-based shadowing check uses the Web Speech API, currently available in Chrome and Edge. In other browsers you can still loop sentences, show subtitles and do typing-based dictation practice; only the spoken scoring is unavailable.',
  },
];

const PRACTICE_MODE_STORAGE_KEY = 'repeater.practice-mode.v1';

const PRACTICE_MODE_BUTTONS = [
  { id: 'subtitles', label: '字幕', english: 'Subtitles' },
  { id: 'vocabulary', label: '词汇', english: 'Vocabulary' },
  { id: 'shadowing', label: '跟读', english: 'Shadowing' },
  { id: 'cloze', label: '挖空', english: 'Cloze' },
  { id: 'dictation', label: '听写', english: 'Dictation' },
  { id: 'notes', label: '笔记', english: 'Notes' },
];

function readStoredPracticeMode() {
  try {
    if (typeof localStorage === 'undefined') return 'subtitles';
    return switchPracticeMode(localStorage.getItem(PRACTICE_MODE_STORAGE_KEY) || 'subtitles');
  } catch {
    return 'subtitles';
  }
}

function TranslationLine({ sentenceKey, revealed, text, onToggle, className = '', pinned = false }) {
  return (
    <button
      type="button"
      className={`ll-translation-toggle ${className}`.trim()}
      data-translation-line={sentenceKey}
      data-translation-masked={revealed ? 'false' : 'true'}
      data-pinned-subtitle={pinned ? 'translation' : undefined}
      lang="zh"
      aria-pressed={revealed}
      aria-label={revealed ? 'Hide translation' : 'Show translation'}
      onClick={(event) => {
        event.stopPropagation();
        onToggle(sentenceKey);
      }}
    >
      {revealed ? (text || '中文对照留空，可在句下手填') : '点击显示翻译'}
    </button>
  );
}

function LanguageLearning() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [linkInput, setLinkInput] = useState('');
  const [linkStatus, setLinkStatus] = useState(null); // { tone, text }
  const [loadingLink, setLoadingLink] = useState(false);
  const [youtubeSource, setYoutubeSource] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [manualText, setManualText] = useState('');
  const [manualStart, setManualStart] = useState('0');
  const [manualEnd, setManualEnd] = useState('2');
  const [practiced, setPracticed] = useState(() => new Set());
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopCount, setLoopCount] = useState(Infinity);
  const [speed, setSpeed] = useState(0.75);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [regionStart, setRegionStart] = useState(0);
  const [regionEnd, setRegionEnd] = useState(0);
  const [subtitleMode, setSubtitleMode] = useState('bilingual'); // 'off' | 'english' | 'bilingual'
  const [subtitleLines, setSubtitleLines] = useState('');
  const [dictation, setDictation] = useState(() => loadPracticeState().dictation);
  const [showDictation, setShowDictation] = useState(false);
  // Sentence list, progress and practice state, restored from localStorage.
  const [sentences, setSentences] = useState(() => loadPracticeState().sentences);
  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = loadPracticeState();
    return saved.currentIndex < saved.sentences.length ? saved.currentIndex : 0;
  });
  const [hiddenSentences, setHiddenSentences] = useState({});
  const [recording, setRecording] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [scoreResult, setScoreResult] = useState(null);
  const [practiceError, setPracticeError] = useState('');
  // Word click under the player: highlight one token and expand its short gloss.
  const [selectedWord, setSelectedWord] = useState(null);
  const [practiceMode, setPracticeMode] = useState(readStoredPracticeMode);
  const [vocabulary, setVocabulary] = useState([]);
  const [clozeBySentence, setClozeBySentence] = useState({});
  const [clozeInputs, setClozeInputs] = useState({});
  const [sentenceNotes, setSentenceNotes] = useState(() => loadSentenceNotes().notes);
  const [sentencePauseEnabled, setSentencePauseEnabled] = useState(false);
  const [heldAtCueEnd, setHeldAtCueEnd] = useState(false);
  const [translationRevealed, setTranslationRevealed] = useState({});
  const [playGeneration, setPlayGeneration] = useState(0);
  // Guided 5-minute session: current step (0 listen → 1 shadow → 2 check →
  // 3 next), per-sentence dictation drafts/results, and the persisted
  // dictation scores from src/lib/dictation.js.
  const [guidedStep, setGuidedStep] = useState(0);
  const [dictationBySentence, setDictationBySentence] = useState({});
  const [dictationProgress, setDictationProgress] = useState(() => loadDictationProgress());
  const recognitionRef = useRef(null);
  const practiceModesRef = useRef(null);
  const practicePanelSwipeRef = useRef({ x: 0, y: 0 });

  const videoRef = useRef(null);
  const youtubePlayerRef = useRef(null);
  const sentenceRefs = useRef([]);
  const fileInputRef = useRef(null);
  const dictationInputRef = useRef(null);
  const heldAtCueEndRef = useRef(false);
  const sentencePauseEnabledRef = useRef(false);
  const fileRef = useRef(null);
  const sentencesRef = useRef(sentences);
  const currentIndexRef = useRef(currentIndex);
  const isPlayingRef = useRef(false);
  const localCuePauseRef = useRef({ seenInsideCue: false, alreadyHeld: false, cueKey: '' });
  const toggleLoopPlayImplRef = useRef(() => {
    setIsPlaying((prev) => !prev);
  });
  fileRef.current = file;
  sentencesRef.current = sentences;
  currentIndexRef.current = currentIndex;
  isPlayingRef.current = isPlaying;
  sentencePauseEnabledRef.current = sentencePauseEnabled;

  // Route SEO from src/lib/site-config.js (title/description kept consistent
  // with the page copy) plus FAQPage structured data from FAQ_ITEMS.
  useEffect(() => {
    trackPageview('/language-learning');
    const previousTitle = document.title;
    document.title = languageLearningPage.title;
    let descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag ? descriptionTag.getAttribute('content') : null;
    if (!descriptionTag) {
      descriptionTag = document.createElement('meta');
      descriptionTag.setAttribute('name', 'description');
      document.head.appendChild(descriptionTag);
    }
    descriptionTag.setAttribute('content', languageLearningPage.description);
    const faqLd = document.createElement('script');
    faqLd.type = 'application/ld+json';
    faqLd.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    });
    document.head.appendChild(faqLd);
    return () => {
      document.title = previousTitle;
      if (previousDescription === null) descriptionTag.remove();
      else descriptionTag.setAttribute('content', previousDescription);
      faqLd.remove();
    };
  }, []);

  // Persist the sentence list, dictation text and current progress across reloads.
  useEffect(() => {
    savePracticeState({ sentences, dictation, currentIndex });
  }, [sentences, dictation, currentIndex]);

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PRACTICE_MODE_STORAGE_KEY, practiceMode);
      }
    } catch {
      // Preference storage is optional; the in-memory mode still works.
    }
  }, [practiceMode]);

  useEffect(() => {
    const scroller = practiceModesRef.current;
    if (!scroller || typeof scroller.scrollBy !== 'function') return;
    const selected = scroller.querySelector('[aria-selected="true"]');
    if (!selected || typeof selected.getBoundingClientRect !== 'function') return;
    const scrollerRect = scroller.getBoundingClientRect();
    const selectedRect = selected.getBoundingClientRect();
    if (selectedRect.left < scrollerRect.left - 1) {
      scroller.scrollBy({ left: selectedRect.left - scrollerRect.left - 8, behavior: 'smooth' });
    } else if (selectedRect.right > scrollerRect.right + 1) {
      scroller.scrollBy({ left: selectedRect.right - scrollerRect.right + 8, behavior: 'smooth' });
    }
  }, [practiceMode]);

  // Active sentence and its in-memory dictation draft/result. Keys mirror the
  // dictation library's scheme: the sentence id when present, else the index.
  const activeSentence = sentences[currentIndex] || null;
  const activeKey = activeSentence ? activeSentence.id ?? currentIndex : null;
  const activeDictation = activeKey !== null ? dictationBySentence[activeKey] || null : null;
  const dictationDraft = activeDictation?.draft || '';
  const dictationResult = activeDictation?.result || null;
  const sentenceProgress =
    activeSentence && activeKey !== null ? getSentenceProgress(dictationProgress, activeKey) : null;

  const setDictationEntry = useCallback((key, patch) => {
    setDictationBySentence((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));
  }, []);

  // A sentence counts as practiced once it was shadowed or dictated; the
  // persisted dictation scores keep the marks across reloads.
  const sentenceDone = useCallback(
    (index) => {
      const sentence = sentences[index];
      if (!sentence) return false;
      if (practiced.has(index)) return true;
      const entry = getSentenceProgress(dictationProgress, sentence.id ?? index);
      return entry.attempts > 0;
    },
    [sentences, practiced, dictationProgress]
  );
  const sessionDone = sentences.reduce(
    (count, _sentence, index) => count + (sentenceDone(index) ? 1 : 0),
    0
  );
  const sessionPercent = sentences.length > 0 ? Math.round((sessionDone / sentences.length) * 100) : 0;

  const resetPlayback = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setRegionStart(0);
    setRegionEnd(0);
    setDictation('');
    setGuidedStep(0);
  }, []);

  const handleFile = useCallback(
    (selectedFile) => {
      if (selectedFile) {
        setFile(selectedFile);
        setYoutubeSource('');
        resetPlayback();
        trackEvent(EVENTS.FILE_UPLOAD, { type: selectedFile.type, surface: 'language-learning' });
      }
    },
    [resetPlayback]
  );

  const handleFileInput = useCallback(
    (e) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFile(e.target.files[0]);
      }
    },
    [handleFile]
  );

  const handleLoadLink = useCallback(async () => {
    const parsed = parseVideoLink(linkInput);
    if (parsed.type === 'youtube') {
      setFile(null);
      setYoutubeSource(parsed.url);
      setIsPlaying(false);
      setRegionStart(0);
      setRegionEnd(0);
      setLoadingLink(true);
      setLinkStatus({ tone: 'info', text: 'Loading the YouTube player and fetching English captions…' });
      try {
        const result = await fetchYouTubeSentences(parsed.url);
        if (result.ok) {
          // Namespace sentence ids with the video id so dictation scores in
          // local progress never leak across different videos.
          const videoId = extractVideoId(parsed.url) || parsed.url;
          setSentences(
            buildSentenceList(
              result.sentences.map((sentence, index) => ({
                ...sentence,
                id: `${videoId}:${sentence.id || index + 1}`,
              }))
            )
          );
          setCurrentIndex(0);
          setTranslationRevealed({});
          heldAtCueEndRef.current = false;
          setHeldAtCueEnd(false);
          setGuidedStep(0);
          setPracticed(new Set());
          setHiddenSentences({});
          setSpokenText('');
          setScoreResult(null);
          setSelectedWord(null);
          setPracticeMode('subtitles');
          setVocabulary([]);
          setClozeBySentence({});
          setClozeInputs({});
          setDictationBySentence({});
          setLinkStatus({
            tone: 'ok',
            text: `Captions loaded: ${result.sentences.length} sentences found. Click a sentence below to loop it in the YouTube player — no upload needed.`,
          });
        } else {
          setLinkStatus({
            tone: 'warn',
            text: `${result.reason} You can also add a manual sentence with timestamps below.`,
          });
        }
      } finally {
        setLoadingLink(false);
      }
      return;
    }
    if (parsed.type === 'invalid') {
      setLinkStatus({
        tone: 'error',
        text: 'That does not look like a playable video link. Use a direct link to an .mp4, .webm or .mov file.',
      });
      return;
    }

    setLoadingLink(true);
    setLinkStatus({ tone: 'info', text: 'Loading video in your browser…' });
    try {
      const downloaded = await fetchVideoAsFile(parsed.url, parsed.filename);
      handleFile(downloaded);
      setLinkStatus({ tone: 'ok', text: 'Video loaded. Everything stays on your device.' });
    } catch (err) {
      setLinkStatus({
        tone: 'error',
        text: `Could not load that link (${err.message}). The video host must allow cross-origin requests — uploading the file always works.`,
      });
    } finally {
      setLoadingLink(false);
    }
  }, [linkInput, handleFile]);

  const toggleLoopPlay = useCallback(() => {
    toggleLoopPlayImplRef.current();
  }, []);

  const handleTimeUpdate = useCallback((time) => {
    setCurrentTime(time);
    if (!fileRef.current) return;
    const sentence = sentencesRef.current[currentIndexRef.current];
    if (!sentence) return;
    const cue = sentenceLoopBounds(sentence);
    const cueKey = `${cue.start}:${cue.end}`;
    const memory = localCuePauseRef.current;
    if (memory.cueKey !== cueKey) {
      memory.cueKey = cueKey;
      memory.seenInsideCue = false;
      memory.alreadyHeld = false;
    }
    if (!sentencePauseEnabledRef.current) {
      memory.seenInsideCue = false;
      memory.alreadyHeld = false;
      return;
    }
    if (!isPlayingRef.current) {
      memory.alreadyHeld = heldAtCueEndRef.current;
      return;
    }
    const decision = evaluateCuePause({
      enabled: true,
      currentTime: time,
      cueStart: cue.start,
      cueEnd: cue.end,
      seenInsideCue: memory.seenInsideCue,
      alreadyHeld: memory.alreadyHeld,
    });
    memory.seenInsideCue = decision.seenInsideCue;
    memory.alreadyHeld = decision.alreadyHeld;
    if (decision.action === 'pause') {
      heldAtCueEndRef.current = true;
      isPlayingRef.current = false;
      setHeldAtCueEnd(true);
      setIsPlaying(false);
    }
  }, []);

  const handleDurationChange = useCallback((dur) => {
    setDuration(dur);
    setRegionEnd(dur);
  }, []);

  const handleSeek = useCallback((time) => {
    videoRef.current?.seek(time);
    setCurrentTime(time);
  }, []);

  const getPlaybackTime = useCallback(() => {
    const player = file ? videoRef.current : youtubePlayerRef.current;
    return player?.getCurrentTime() ?? currentTime;
  }, [file, currentTime]);

  const handleSetStart = useCallback(() => {
    const time = getPlaybackTime();
    setRegionStart(Math.max(0, Math.min(time, Math.max(0, regionEnd - 0.5))));
    trackEvent(EVENTS.LOOP_SET_START, { surface: 'language-learning' });
  }, [getPlaybackTime, regionEnd]);

  const handleSetEnd = useCallback(() => {
    const time = getPlaybackTime();
    setRegionEnd(Math.max(time, regionStart + 0.5));
    trackEvent(EVENTS.LOOP_SET_END, { surface: 'language-learning' });
  }, [getPlaybackTime, regionStart]);

  const handleResetRegion = useCallback(() => {
    const sentence = youtubeSource ? sentences[currentIndex] : null;
    if (sentence) {
      const start = Math.max(0, sentence.start - 0.1);
      setRegionStart(start);
      setRegionEnd(Math.max(sentence.end + 0.1, start + 0.5));
    } else {
      setRegionStart(0);
      setRegionEnd(duration);
    }
  }, [duration, sentences, currentIndex, youtubeSource]);

  const handleReplaySegment = useCallback(() => {
    const sentence = sentences[currentIndex];
    heldAtCueEndRef.current = false;
    setHeldAtCueEnd(false);
    bumpPlayGeneration();
    if (sentence) {
      const start = Math.max(0, sentence.start - 0.1);
      const end = duration > 0 && file
        ? Math.min(sentence.end + 0.1, duration)
        : sentence.end + 0.1;
      setRegionStart(start);
      setRegionEnd(Math.max(end, start + 0.5));
      setIsPlaying(true);
      if (file) videoRef.current?.seek(start);
      if (youtubePlayerRef.current) {
        try {
          youtubePlayerRef.current.seekTo(start, true);
          youtubePlayerRef.current.playVideo();
        } catch {
          // The sentence player applies the same bounds after render.
        }
      }
      return;
    }
    videoRef.current?.seek(regionStart);
    if (youtubePlayerRef.current) {
      try {
        youtubePlayerRef.current.seekTo(Math.max(0, regionStart), true);
        youtubePlayerRef.current.playVideo();
      } catch {
        // Ignore a detached player.
      }
    }
    setIsPlaying(true);
  }, [sentences, currentIndex, duration, file, regionStart, bumpPlayGeneration]);

  const handleStepFrame = useCallback((direction) => {
    setIsPlaying(false);
    videoRef.current?.stepFrame(direction);
  }, []);

  const handleQuickLoop = useCallback(
    (seconds) => {
      const end = videoRef.current?.getCurrentTime() ?? currentTime;
      const start = Math.max(0, end - seconds);
      setRegionStart(start);
      setRegionEnd(end);
      videoRef.current?.seek(start);
      setIsPlaying(true);
    },
    [currentTime]
  );

  const handleVideoEnded = useCallback(() => {
    if (sentencePauseEnabledRef.current && sentencesRef.current.length > 0) {
      heldAtCueEndRef.current = true;
      setHeldAtCueEnd(true);
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, []);

  const handleCueEnd = useCallback(() => {
    if (heldAtCueEndRef.current) return;
    heldAtCueEndRef.current = true;
    setHeldAtCueEnd(true);
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, []);

  const bumpPlayGeneration = useCallback(() => {
    setPlayGeneration((value) => value + 1);
  }, []);

  const loopSentence = useCallback(
    (index) => {
      const sentence = sentences[index];
      if (!sentence) return;
      heldAtCueEndRef.current = false;
      setHeldAtCueEnd(false);
      bumpPlayGeneration();
      setCurrentIndex(index);
      setGuidedStep(0);
      setSpokenText('');
      setScoreResult(null);
      setPracticeError('');
      setSelectedWord(null);
      const start = Math.max(0, sentence.start - 0.1);
      const end = duration > 0 && file
        ? Math.min(sentence.end + 0.1, duration)
        : sentence.end + 0.1;
      setRegionStart(start);
      setRegionEnd(Math.max(end, start + 0.5));
      if (file) {
        videoRef.current?.seek(start);
        setIsPlaying(true);
      } else if (youtubeSource) {
        setIsPlaying(true);
      }
      sentenceRefs.current[index]?.scrollIntoView?.({ block: 'nearest' });
    },
    [sentences, file, duration, youtubeSource, bumpPlayGeneration]
  );

  toggleLoopPlayImplRef.current = () => {
    const action = playbackActionAfterCueHold({
      isPlaying,
      held: heldAtCueEndRef.current,
      pauseEnabled: sentencePauseEnabled,
      sentences,
      index: currentIndex,
    });
    if (action.type === 'enter-next-cue') {
      heldAtCueEndRef.current = false;
      setHeldAtCueEnd(false);
      loopSentence(action.index);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const toggleSentenceHidden = useCallback((key) => {
    setHiddenSentences((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handlePreviousSentence = useCallback(() => {
    if (currentIndex > 0) loopSentence(currentIndex - 1);
  }, [currentIndex, loopSentence]);

  const handleNextSentence = useCallback(() => {
    if (currentIndex < sentences.length - 1) loopSentence(currentIndex + 1);
  }, [currentIndex, sentences.length, loopSentence]);

  const handleSelectWord = useCallback((sentenceIndex, wordIndex) => {
    const sentence = sentences[sentenceIndex];
    if (!sentence) return;
    const highlight = highlightSentenceWord(sentence.text, wordIndex);
    if (!highlight.highlighted) return;
    setSelectedWord({
      sentenceIndex,
      wordIndex: highlight.wordIndex,
      word: highlight.word,
      definition: highlight.definition,
    });
    setVocabulary((prev) => collectVocabularyWord(prev, highlight));
  }, [sentences]);

  const handleTranslationChange = useCallback((index, value) => {
    setSentences((prev) => setSentenceTranslation(prev, index, value));
  }, []);

  const handleToggleTranslation = useCallback((sentenceKey) => {
    setTranslationRevealed((prev) => toggleTranslationReveal(prev, sentenceKey));
  }, []);

  const handleSentencePauseToggle = useCallback(() => {
    setSentencePauseEnabled((prev) => !prev);
    heldAtCueEndRef.current = false;
    setHeldAtCueEnd(false);
  }, []);

  const handlePracticeModeChange = useCallback((mode) => {
    setPracticeMode(switchPracticeMode(mode));
  }, []);

  // Narrow screens: swipe the practice panel sideways to switch mode.
  // The mode tab strip itself scrolls horizontally via language-learning.css.
  const handlePracticePanelTouchStart = useCallback((event) => {
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    practicePanelSwipeRef.current = { x: touch.clientX, y: touch.clientY };
  }, []);

  const handlePracticePanelTouchEnd = useCallback((event) => {
    const narrow = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(max-width: 767px)').matches;
    if (!narrow) return;
    const rawTarget = event.target;
    const element = rawTarget && typeof rawTarget.closest === 'function'
      ? rawTarget
      : rawTarget && rawTarget.parentElement;
    if (element && element.closest('input, textarea, select, button, a, [data-practice-modes="scroller"]')) {
      return;
    }
    const touch = event.changedTouches && event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - practicePanelSwipeRef.current.x;
    const dy = touch.clientY - practicePanelSwipeRef.current.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) <= Math.abs(dy)) return;
    const index = PRACTICE_MODE_BUTTONS.findIndex((item) => item.id === practiceMode);
    if (index < 0) return;
    const next = PRACTICE_MODE_BUTTONS[index + (dx < 0 ? 1 : -1)];
    if (!next) return;
    handlePracticeModeChange(next.id);
  }, [practiceMode, handlePracticeModeChange]);

  const handleSentenceNoteChange = useCallback((value) => {
    const sentence = sentences[currentIndex];
    if (!sentence) return;
    const sentenceKey = String(sentence.id ?? currentIndex);
    setSentenceNotes((prev) => ({ ...prev, [sentenceKey]: value }));
    saveSentenceNote(sentenceKey, value);
  }, [sentences, currentIndex]);

  const handleClozeInputChange = useCallback((sentenceKey, wordIndex, value) => {
    setClozeInputs((prev) => ({ ...prev, [`${sentenceKey}:${wordIndex}`]: value }));
  }, []);

  const handleClozeFill = useCallback((wordIndex) => {
    const sentence = sentences[currentIndex];
    if (!sentence) return;
    const sentenceKey = String(sentence.id ?? currentIndex);
    const attempt = clozeInputs[`${sentenceKey}:${wordIndex}`] || '';
    setClozeBySentence((prev) => {
      const current = prev[sentenceKey] || buildCloze(sentence.text);
      return {
        ...prev,
        [sentenceKey]: fillClozeBlank(current, wordIndex, attempt),
      };
    });
  }, [sentences, currentIndex, clozeInputs]);

  const handleCheckCloze = useCallback(() => {
    const sentence = sentences[currentIndex];
    if (!sentence) return;
    const sentenceKey = String(sentence.id ?? currentIndex);
    setClozeBySentence((prev) => {
      let current = prev[sentenceKey] || buildCloze(sentence.text);
      (current.blanks || []).forEach((blank) => {
        if (!blank || blank.revealed) return;
        const attempt = clozeInputs[`${sentenceKey}:${blank.index}`] || '';
        if (!String(attempt).trim()) return;
        current = fillClozeBlank(current, blank.index, attempt);
      });
      return { ...prev, [sentenceKey]: current };
    });
  }, [sentences, currentIndex, clozeInputs]);

  const handleAddManualSentence = useCallback(() => {
    const text = manualText.trim();
    if (!text) return;
    const parsedStart = Number(manualStart);
    const parsedEnd = Number(manualEnd);
    const start = Number.isFinite(parsedStart) ? Math.max(0, parsedStart) : 0;
    const end = Number.isFinite(parsedEnd) ? Math.max(start + 0.5, parsedEnd) : start + 2;
    const newSentence = { id: `manual-${Date.now()}`, start, end, text };
    const newIndex = sentences.length;
    setSentences((prev) => [...prev, newSentence]);
    setCurrentIndex(newIndex);
    setGuidedStep(0);
    setManualText('');
    setManualStart(String(end));
    setManualEnd(String(end + 2));
  }, [manualText, manualStart, manualEnd, sentences.length]);

  const handleStartRecording = useCallback(() => {
    const sentence = sentences[currentIndex];
    if (!sentence) {
      setPracticeError('Load captions first, then practice sentence by sentence.');
      return;
    }
    const SpeechRecognitionCtor =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognitionCtor) {
      setPracticeError('Speech recognition is not available in this browser. Try Chrome or Edge.');
      return;
    }
    setPracticeError('');
    setSpokenText('');
    setScoreResult(null);
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setSpokenText(transcript);
      setScoreResult(scoreSpeech(sentence.text, transcript));
      setPracticed((prev) => new Set(prev).add(currentIndex));
      setGuidedStep(2);
    };
    recognition.onerror = (event) => {
      setPracticeError(
        event.error === 'not-allowed'
          ? 'Microphone access was denied. Allow the microphone and try again.'
          : 'Could not hear you clearly. Try again in a quieter place.'
      );
    };
    recognition.onend = () => setRecording(false);
    recognitionRef.current = recognition;
    setGuidedStep(1);
    setRecording(true);
    recognition.start();
  }, [currentIndex, sentences]);

  const handleStopRecording = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  // Guided step actions: 1 listen → 2 shadow → 3 check → next sentence.
  const handleListenStep = useCallback(() => {
    loopSentence(currentIndex);
  }, [currentIndex, loopSentence]);

  const handleShadowStep = useCallback(() => {
    if (recording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  }, [recording, handleStartRecording, handleStopRecording]);

  const handleCheckStep = useCallback(() => {
    setGuidedStep(2);
    dictationInputRef.current?.focus();
  }, []);

  // Per-sentence dictation: score the typed text against the original line
  // and persist last/best score, attempts and history to local progress.
  const handleCheckDictation = useCallback(() => {
    const sentence = sentences[currentIndex];
    const typed = dictationDraft.trim();
    if (!sentence || !typed) return;
    const result = scoreDictation(sentence.text, typed);
    setDictationEntry(activeKey, { draft: dictationDraft, result });
    const nextProgress = recordSentenceScore(dictationProgress, activeKey, result.score, { typed });
    setDictationProgress(nextProgress);
    saveDictationProgress(nextProgress);
    setPracticed((prev) => new Set(prev).add(currentIndex));
    setGuidedStep(3);
  }, [sentences, currentIndex, dictationDraft, activeKey, dictationProgress, setDictationEntry]);

  // Export the sentence list together with the stored dictation scores.
  const handleExportDictationResults = useCallback(
    (format) => {
      downloadTextFile(
        format === 'csv'
          ? dictationResultsToCsv(sentences, dictationProgress)
          : dictationResultsToText(sentences, dictationProgress),
        `dictation-results.${format}`,
        format === 'csv' ? 'text/csv' : 'text/plain'
      );
    },
    [sentences, dictationProgress]
  );

  const handleExportSentences = useCallback(
    (format) => {
      downloadTextFile(
        format === 'csv' ? sentencesToCsv(sentences) : sentencesToText(sentences),
        `sentences.${format}`,
        format === 'csv' ? 'text/csv' : 'text/plain'
      );
    },
    [sentences]
  );

  const handleExportDictation = useCallback(
    (format) => {
      downloadTextFile(
        format === 'csv' ? dictationToCsv(dictation) : dictationToText(dictation),
        `dictation.${format}`,
        format === 'csv' ? 'text/csv' : 'text/plain'
      );
    },
    [dictation]
  );

  // Sentence keys stay out of the way while a text field is focused so they
  // can still be typed. P/← previous, S replay, N/→ next.
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (isTextEntryTarget(e.target)) return;
      const sentenceAction = sentences.length > 0 ? sentenceShortcutAction(e.key) : null;
      if (sentenceAction === 'previous') {
        e.preventDefault();
        handlePreviousSentence();
        return;
      }
      if (sentenceAction === 'next') {
        e.preventDefault();
        handleNextSentence();
        return;
      }
      if (sentenceAction === 'replay') {
        e.preventDefault();
        handleReplaySegment();
        return;
      }
      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          toggleLoopPlay();
          break;
        case 'a':
          handleSetStart();
          break;
        case 'b':
          handleSetEnd();
          break;
        case 'r':
          handleResetRegion();
          break;
        case 'd':
          e.preventDefault();
          setGuidedStep(2);
          dictationInputRef.current?.focus();
          break;
        case 'n':
          e.preventDefault();
          handleNextSentence();
          break;
        case 'p':
          e.preventDefault();
          handlePreviousSentence();
          break;
        case 'arrowleft':
          e.preventDefault();
          if (!youtubeSource) handleStepFrame(-1);
          break;
        case 'arrowright':
          e.preventDefault();
          if (!youtubeSource) handleStepFrame(1);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    toggleLoopPlay,
    handleSetStart,
    handleSetEnd,
    handleResetRegion,
    handleStepFrame,
    handleNextSentence,
    handlePreviousSentence,
    handleReplaySegment,
    youtubeSource,
    sentences.length,
  ]);

  const activeSentenceKey = activeSentence ? String(activeSentence.id ?? currentIndex) : '';
  const activeCloze = practiceMode === 'cloze' && activeSentence
    ? (clozeBySentence[activeSentenceKey] || buildCloze(activeSentence.text))
    : null;
  const activeNote = activeSentenceKey ? (sentenceNotes[activeSentenceKey] || '') : '';

  const subtitleRows = subtitleLines
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const statusToneClasses = {
    info: 'text-on-surface-variant',
    ok: 'text-primary',
    warn: 'text-tertiary',
    error: 'text-error',
  };

  return (
    <div className={`language-learning-page min-h-screen bg-surface text-on-surface${sentences.length > 0 ? ' ll-has-sentences' : ''}`} data-page="language-learning" data-sentence-auto-pause={sentencePauseEnabled ? 'on' : 'off'} data-sentence-shortcuts="previous:p,ArrowLeft;replay:s;next:n,ArrowRight">
      {/* Top Navigation */}
      <header className="bg-surface sticky top-0 z-50 border-b border-outline-variant">
        <div className="flex justify-between items-center h-16 px-gutter max-w-max-width mx-auto">
          <div className="text-label-md font-headline-md font-bold text-on-surface">Online Repeater</div>
          <nav className="hidden md:flex items-center space-x-lg">
            <button
              onClick={() => navigate('/audio')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Audio
            </button>
            <button
              onClick={() => navigate('/video')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Video
            </button>
            <button className="font-label-md text-label-md text-primary border-b-2 border-primary pb-1">
              Language Learning
            </button>
          </nav>
          <div className="flex items-center gap-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="language-learning-mobile-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex items-center gap-1.5 font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low px-md py-sm rounded-lg transition-colors md:hidden"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              Menu
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <nav
            id="language-learning-mobile-nav"
            aria-label="Mobile navigation"
            className="md:hidden border-t border-outline-variant bg-surface px-gutter py-sm"
          >
            <div className="flex flex-col max-w-max-width mx-auto">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/audio');
                }}
                className="text-left px-md py-sm rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                Audio
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/video');
                }}
                className="text-left px-md py-sm rounded-lg font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
              >
                Video
              </button>
              <button
                type="button"
                aria-current="page"
                onClick={() => setMobileMenuOpen(false)}
                className="text-left px-md py-sm rounded-lg font-label-md text-label-md text-primary bg-primary/10"
              >
                Language Learning
              </button>
            </div>
          </nav>
        )}
      </header>

      <main className="max-w-max-width mx-auto px-gutter pt-lg pb-xl">
        {/* Compact hero: one line of explanation */}
        <section className="ll-hero mb-md signature-fade rounded-xl px-md py-sm">
          <div className="flex items-center gap-2 mb-xs">
            <span className="inline-flex items-center gap-1.5 bg-primary-container/10 border border-primary-container/20 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider text-primary uppercase">
              <Languages className="w-3.5 h-3.5" />
              Browser-Based · Free
            </span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface mb-xs">
            Learn English by Intensive Listening
          </h1>
          <p className="text-label-sm text-on-surface-variant mb-xs">
            The looping tool is embedded right below — set A and B around one sentence and it repeats until you hear every word.
          </p>
          <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Paste a link to an English video or upload one, pick a single sentence, and loop it until you hear
            every word — then shadow and dictate it.
          </p>
        </section>

        {/* Section 1: Loop right on this page: paste a link or upload */}
        <section id="loop-tool" className="mb-lg">
          <h2 className="ll-tool-intro font-headline-md text-headline-sm text-on-surface mb-xs">
            Set one sentence as an A-B loop — the tool is right here
          </h2>
          <p className="ll-tool-intro max-w-2xl text-body-md text-on-surface-variant mb-md">
            Intensive listening works one sentence at a time. Paste a YouTube link or a direct video link (or upload a
            file), click a sentence in the caption list, and the player loops exactly that sentence between your A and
            B points — no download, no upload, everything stays in your browser. To loop a local audio or video file
            without captions, the <a href="/video" className="text-primary hover:underline">video repeater</a> is a good companion, and for any YouTube link the <a href="/youtube" className="text-primary hover:underline">youtube repeater</a> loops segments the same way.
          </p>

          {/* Source input: link + upload side by side, always visible */}
          <div className="ll-source-row mb-md">
            <div className="flex flex-col md:flex-row gap-sm">
              <div className="flex-1 flex items-center gap-sm bg-surface-container-lowest border border-outline-variant rounded-xl px-md py-sm focus-within:border-primary transition-colors">
                <Link2 className="w-4 h-4 text-on-surface-variant flex-shrink-0" />
                <input
                  type="url"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleLoadLink();
                  }}
                  placeholder="Paste a video link (.mp4 / .webm)"
                  aria-label="Video link"
                  className="flex-1 bg-transparent outline-none text-body-md text-on-surface placeholder:text-outline min-w-0"
                />
                <button
                  onClick={handleLoadLink}
                  disabled={!linkInput.trim() || loadingLink}
                  className="h-9 px-md bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center gap-1.5 flex-shrink-0"
                >
                  <Play className="w-4 h-4" />
                  {loadingLink ? 'Loading…' : 'Load'}
                </button>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="h-12 md:h-auto px-lg bg-surface-container-high border border-outline-variant rounded-xl font-label-md text-label-md text-on-surface hover:bg-surface-container transition-colors flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                Upload video
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                className="hidden"
                onChange={handleFileInput}
              />
            </div>
            {linkStatus && (
              <p className={`mt-xs text-label-sm font-label-sm ${statusToneClasses[linkStatus.tone]}`} role="status">
                {linkStatus.text}
              </p>
            )}
          </div>

          {/* Workspace: player + timeline + controls + subtitles */}
          <div className="ll-workspace bg-surface-container-lowest border border-outline-variant rounded-xl p-lg md:p-xl shadow-sm space-y-4">
            <div className="ll-practice-grid grid grid-cols-1 lg:grid-cols-3 gap-lg">
              {/* Player column */}
              <div className="ll-player-column lg:col-span-2 space-y-2 min-w-0">
                <div className="ll-player-stage" id="ll-player-stage">
                  <div className="ll-player-frame">
                    {youtubeSource ? (
                      <YouTubeSentencePlayer
                        source={youtubeSource}
                        loopStart={regionStart}
                        loopEnd={regionEnd}
                        loopEnabled={isPlaying}
                        playbackRate={speed}
                        pauseAtCueEnd={sentencePauseEnabled && Boolean(activeSentence)}
                        cueStart={activeSentence ? sentenceLoopBounds(activeSentence).start : 0}
                        cueEnd={activeSentence ? sentenceLoopBounds(activeSentence).end : 0}
                        cueHold={heldAtCueEnd}
                        playGeneration={playGeneration}
                        onCueEnd={handleCueEnd}
                        onReady={(player) => {
                          youtubePlayerRef.current = player;
                        }}
                      />
                    ) : (
                      <VideoPlayer
                        ref={videoRef}
                        file={file}
                        isPlaying={isPlaying}
                        speed={speed}
                        loopStart={regionStart}
                        loopEnd={regionEnd}
                        loopCount={sentencePauseEnabled ? 1 : loopCount}
                        onTimeUpdate={handleTimeUpdate}
                        onDurationChange={handleDurationChange}
                        onEnded={handleVideoEnded}
                        onReady={handleDurationChange}
                      />
                    )}
                  </div>
                  {activeSentence && (
                    <aside
                      className="ll-pinned-captions"
                      data-pinned-captions="current"
                      data-current-index={currentIndex}
                      aria-live="polite"
                      aria-label="Current sentence subtitle and translation"
                    >
                      <p className="ll-pinned-kicker">Current sentence · 当前句</p>
                      <p className="ll-pinned-original" data-pinned-subtitle="original" lang="en">
                        {activeSentence.text}
                      </p>
                      <TranslationLine
                        sentenceKey={sentenceMaskKey(activeSentence, currentIndex)}
                        revealed={isTranslationRevealed(translationRevealed, sentenceMaskKey(activeSentence, currentIndex))}
                        text={activeSentence.translation}
                        onToggle={handleToggleTranslation}
                        className="ll-pinned-translation"
                        pinned
                      />
                      {isTranslationRevealed(translationRevealed, sentenceMaskKey(activeSentence, currentIndex)) && (
                        <input
                          type="text"
                          value={activeSentence.translation || ''}
                          onChange={(e) => handleTranslationChange(currentIndex, e.target.value)}
                          placeholder="填写中文翻译"
                          aria-label={`Chinese translation for sentence ${currentIndex + 1}`}
                          className="ll-pinned-translation-input w-full h-8 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-label-sm text-on-surface outline-none focus:border-primary placeholder:text-outline"
                        />
                      )}
                    </aside>
                  )}
                </div>

                {sentences.length > 0 && (
                  <div
                    className="ll-sentence-practice bg-surface-container-low border border-outline-variant rounded-xl p-sm space-y-sm min-w-0 max-w-full"
                    data-sentence-practice="list"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-label-md text-label-md text-on-surface flex items-center gap-1.5">
                        <ListChecks className="w-4 h-4 text-primary" />
                        Sentences
                      </p>
                      <div className="ll-playback-actions flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={toggleLoopPlay}
                          aria-label={!isPlaying && heldAtCueEnd && sentencePauseEnabled ? 'Play next sentence' : (isPlaying ? 'Pause' : 'Play')}
                          aria-pressed={isPlaying}
                          data-playback-state={isPlaying ? 'playing' : 'paused'}
                          className={`ll-play-toggle h-9 px-sm rounded-lg text-label-sm inline-flex items-center gap-1 ${
                            isPlaying
                              ? 'bg-primary text-on-primary'
                              : 'border border-outline-variant text-on-surface hover:bg-surface-container-high'
                          }`}
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span className="ll-play-toggle-label">{isPlaying ? 'Pause' : 'Play'}</span>
                        </button>
                        <button
                          type="button"
                          id="sentence-auto-pause"
                          onClick={handleSentencePauseToggle}
                          aria-pressed={sentencePauseEnabled}
                          data-sentence-auto-pause={sentencePauseEnabled ? 'on' : 'off'}
                          title="Pause at the end of the current subtitle. Play again to enter the next sentence."
                          className="ll-sentence-pause-toggle"
                        >
                          每句自动暂停
                        </button>
                        <button
                          type="button"
                          onClick={handlePreviousSentence}
                          disabled={currentIndex <= 0}
                          aria-label="Previous sentence"
                          aria-keyshortcuts="p ArrowLeft"
                          className="h-9 px-sm border border-outline-variant rounded-lg text-label-sm text-on-surface hover:bg-surface-container-high disabled:opacity-40 inline-flex items-center gap-1"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          Previous
                        </button>
                        <button
                          type="button"
                          onClick={handleReplaySegment}
                          aria-label="Replay current sentence"
                          aria-keyshortcuts="s"
                          data-sentence-action="replay"
                          className="h-9 px-sm border border-outline-variant rounded-lg text-label-sm text-on-surface hover:bg-surface-container-high inline-flex items-center gap-1"
                        >
                          Replay
                        </button>
                        <button
                          type="button"
                          onClick={handleNextSentence}
                          disabled={currentIndex >= sentences.length - 1}
                          aria-label="Next sentence"
                          aria-keyshortcuts="n ArrowRight"
                          className="h-9 px-sm border border-outline-variant rounded-lg text-label-sm text-on-surface hover:bg-surface-container-high disabled:opacity-40 inline-flex items-center gap-1"
                        >
                          Next
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {sentencePauseEnabled && heldAtCueEnd && (
                        <p className="ll-cue-hold-hint" data-cue-hold="true" role="status">
                          已在本句结束处暂停。再播放进入下一句。
                        </p>
                      )}
                      <p className="text-label-sm text-on-surface-variant" data-sentence-shortcut-legend="true">
                        {sentenceShortcutLegend()}. Sentence keys type normally while a text field is focused.
                      </p>
                    </div>
                    <div className="ll-practice-modes-wrap space-y-xs min-w-0">
                      <p className="text-label-sm text-on-surface-variant">Practice mode</p>
                      <div
                        ref={practiceModesRef}
                        className="ll-practice-modes flex w-full flex-nowrap gap-2 overflow-x-auto overscroll-x-contain pb-1"
                        role="tablist"
                        aria-orientation="horizontal"
                        aria-label="Practice mode"
                        data-practice-modes="scroller"
                      >
                        {PRACTICE_MODE_BUTTONS.map((item) => {
                          const selected = practiceMode === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="tab"
                              id={`practice-mode-${item.id}`}
                              data-practice-mode={item.id}
                              aria-selected={selected}
                              aria-controls="practice-mode-panel"
                              onClick={() => handlePracticeModeChange(item.id)}
                              className={`ll-practice-mode flex-shrink-0 h-9 px-md rounded-lg border text-label-sm whitespace-nowrap ${
                                selected
                                  ? 'bg-primary text-on-primary border-primary'
                                  : 'bg-surface-container-high border-outline-variant text-on-surface hover:bg-surface-container'
                              }`}
                            >
                              {item.label}
                              <span className="ml-1 text-[10px] font-normal opacity-80">{item.english}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div
                      id="practice-mode-panel"
                      role="tabpanel"
                      aria-labelledby={`practice-mode-${practiceMode}`}
                      data-practice-mode={practiceMode}
                      className="ll-practice-panel rounded-lg border border-outline-variant bg-surface-container-lowest p-sm space-y-sm"
                      onTouchStart={handlePracticePanelTouchStart}
                      onTouchEnd={handlePracticePanelTouchEnd}
                    >
                      {practiceMode === 'subtitles' && activeSentence && (
                        <div data-practice-panel="subtitles" className="space-y-xs">
                          <p className="text-label-sm text-on-surface-variant">
                            Subtitles — read the line, click a word for a short gloss, and fill Chinese below if it is empty.
                          </p>
                          <p className="text-body-sm text-on-surface">{activeSentence.text}</p>
                          <TranslationLine
                            sentenceKey={activeSentenceKey}
                            revealed={isTranslationRevealed(translationRevealed, activeSentenceKey)}
                            text={activeSentence.translation}
                            onToggle={handleToggleTranslation}
                          />
                        </div>
                      )}
                      {practiceMode === 'vocabulary' && (
                        <div data-practice-panel="vocabulary" className="space-y-xs">
                          <p className="text-label-sm text-on-surface-variant">
                            Vocabulary — words you have clicked. {vocabulary.length} collected.
                          </p>
                          {vocabulary.length === 0 ? (
                            <p className="text-body-sm text-on-surface-variant">Click a word in the sentence list to collect it.</p>
                          ) : (
                            <ul className="space-y-xs max-h-40 overflow-y-auto" aria-label="Collected vocabulary" aria-live="polite">
                              {vocabulary.map((item) => (
                                <li key={item.normalized} className="text-body-sm text-on-surface">
                                  <span className="font-medium">{item.word}</span>
                                  <span className="text-on-surface-variant"> — {item.definition?.text || '暂无内置释义'}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                      {practiceMode === 'shadowing' && (
                        <div data-practice-panel="shadowing" className="space-y-sm">
                          <p className="text-label-sm text-on-surface-variant">
                            Shadowing — listen, then speak. Each word is marked right or wrong, with an accuracy score.
                          </p>
                          <button
                            type="button"
                            onClick={recording ? handleStopRecording : handleStartRecording}
                            className={`h-10 px-md rounded-lg text-label-sm inline-flex items-center gap-1.5 ${
                              recording
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface-container-high border border-outline-variant text-on-surface'
                            }`}
                          >
                            <Mic className="w-3.5 h-3.5" />
                            {recording ? 'Stop' : 'Record shadowing'}
                          </button>
                          {practiceError && (
                            <p className="text-label-sm text-error" role="alert">{practiceError}</p>
                          )}
                          {spokenText && <p className="text-label-sm text-on-surface">You said: "{spokenText}"</p>}
                          {scoreResult && (
                            <div className="text-label-sm">
                              <p className="text-primary font-label-md">
                                Accuracy: {Math.round(scoreResult.accuracyPercent)}% ({scoreResult.matched}/{scoreResult.total} words)
                              </p>
                              <p className="mt-xs flex flex-wrap gap-1.5" aria-label="Shadowing word results">
                                {scoreResult.words.map((wordInfo, wordIndex) => (
                                  <span
                                    key={wordIndex}
                                    className={
                                      wordInfo.matched
                                        ? 'rounded bg-primary/10 px-1.5 py-0.5 text-primary'
                                        : 'rounded bg-error/10 px-1.5 py-0.5 text-error line-through'
                                    }
                                  >
                                    {wordInfo.word}
                                  </span>
                                ))}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                      {practiceMode === 'cloze' && activeCloze && (
                        <div data-practice-panel="cloze" className="space-y-sm">
                          <p className="text-label-sm text-on-surface-variant">
                            Cloze — a hidden word appears only after you type it correctly.
                          </p>
                          <div className="flex flex-wrap items-end gap-x-1 gap-y-2" aria-label="Cloze sentence">
                            {activeCloze.words.map((word) => {
                              if (word.blank && word.hidden) {
                                return (
                                  <input
                                    key={`blank-${word.index}`}
                                    type="text"
                                    value={clozeInputs[`${activeSentenceKey}:${word.index}`] || ''}
                                    onChange={(e) => handleClozeInputChange(activeSentenceKey, word.index, e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleClozeFill(word.index);
                                      }
                                    }}
                                    aria-label={`Cloze blank ${word.index + 1}`}
                                    placeholder={CLOZE_PLACEHOLDER}
                                    autoComplete="off"
                                    autoCorrect="off"
                                    autoCapitalize="off"
                                    spellCheck={false}
                                    className="w-20 h-8 px-1 bg-transparent border-b border-primary text-body-sm text-on-surface outline-none"
                                  />
                                );
                              }
                              return (
                                <span
                                  key={`word-${word.index}`}
                                  className={`text-body-sm ${word.blank ? 'text-primary font-medium' : 'text-on-surface'}`}
                                >
                                  {word.display || ''}
                                </span>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={handleCheckCloze}
                            className="h-9 px-md bg-primary text-on-primary rounded-lg text-label-sm"
                          >
                            Check blanks
                          </button>
                        </div>
                      )}
                      {practiceMode === 'dictation' && (
                        <div data-practice-panel="dictation" className="space-y-sm">
                          <p className="text-label-sm text-on-surface-variant">
                            Dictation — the sentence stays hidden. Type what you hear, then check the score.
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={dictationDraft}
                              onChange={(e) => {
                                if (activeKey !== null) setDictationEntry(activeKey, { draft: e.target.value });
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCheckDictation();
                                }
                              }}
                              placeholder="Type the sentence you hear…"
                              aria-label="Dictation for the current sentence"
                              disabled={!activeSentence}
                              className="flex-1 min-w-0 h-10 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface outline-none focus:border-primary disabled:opacity-40"
                            />
                            <button
                              type="button"
                              onClick={handleCheckDictation}
                              disabled={!dictationDraft.trim()}
                              className="h-10 px-md bg-primary text-on-primary rounded-lg text-label-sm disabled:opacity-40"
                            >
                              Check score
                            </button>
                          </div>
                          {dictationResult && (
                            <div className="text-label-sm" data-dictation-score="mode">
                              <p className="text-primary font-label-md">
                                Dictation score: {dictationResult.score}% ({dictationResult.matched}/{dictationResult.total})
                              </p>
                              <p className="mt-xs flex flex-wrap gap-1.5" aria-label="Dictation word results">
                                {dictationResult.words.map((wordInfo, wordIndex) => (
                                  <span
                                    key={wordIndex}
                                    className={
                                      wordInfo.matched
                                        ? 'rounded bg-primary/10 px-1.5 py-0.5 text-primary'
                                        : 'rounded bg-error/10 px-1.5 py-0.5 text-error line-through'
                                    }
                                  >
                                    {wordInfo.word}
                                  </span>
                                ))}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                      {practiceMode === 'notes' && (
                        <div data-practice-panel="notes" className="space-y-xs">
                          <label className="block text-label-sm text-on-surface-variant" htmlFor="sentence-note-input">
                            Note for sentence {currentIndex + 1} — saved on this device and still here after refresh.
                          </label>
                          <textarea
                            id="sentence-note-input"
                            key={activeSentenceKey || 'note'}
                            value={activeNote}
                            onChange={(e) => handleSentenceNoteChange(e.target.value)}
                            rows={3}
                            disabled={!activeSentence}
                            placeholder="Write a note for this sentence…"
                            aria-label={`Note for sentence ${currentIndex + 1}`}
                            className="w-full text-body-sm text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-sm outline-none focus:border-primary resize-y disabled:opacity-40"
                          />
                        </div>
                      )}
                    </div>
                    <ol className="space-y-xs max-h-80 overflow-y-auto" aria-label="Sentence list">
                      {sentences.map((sentence, index) => {
                        const tokens = (sentence.text || '').split(/(\s+)/);
                        let wordIndex = -1;
                        const wordSelected =
                          selectedWord && selectedWord.sentenceIndex === index ? selectedWord : null;
                        return (
                          <li
                            key={sentence.id || index}
                            className={`rounded-lg border p-sm ${
                              index === currentIndex
                                ? 'border-primary bg-primary/10'
                                : 'border-outline-variant bg-surface-container-lowest'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => loopSentence(index)}
                              aria-current={index === currentIndex ? 'true' : undefined}
                              aria-label={`Loop sentence ${index + 1} from ${formatTime(sentence.start)} to ${formatTime(sentence.end)}`}
                              className="w-full text-left"
                            >
                              <span className="block font-mono-utility text-label-sm text-on-surface-variant">
                                {index + 1}. {formatTime(sentence.start)} – {formatTime(sentence.end)}
                              </span>
                            </button>
                            {practiceMode === 'cloze' || practiceMode === 'dictation' ? (
                              <p className="mt-xs text-label-sm text-on-surface-variant">
                                {practiceMode === 'cloze'
                                  ? 'Hidden for cloze — fill the blanks above.'
                                  : 'Hidden for dictation — type what you hear above.'}
                              </p>
                            ) : (
                              <>
                                <p className="mt-xs text-body-sm text-on-surface break-words leading-relaxed">
                                  {tokens.map((token, tokenIndex) => {
                                    if (!token.trim()) {
                                      return <span key={`sp-${tokenIndex}`}>{token}</span>;
                                    }
                                    wordIndex += 1;
                                    const thisWord = wordIndex;
                                    const highlighted =
                                      wordSelected && wordSelected.wordIndex === thisWord;
                                    return (
                                      <button
                                        key={`w-${tokenIndex}`}
                                        type="button"
                                        onClick={() => handleSelectWord(index, thisWord)}
                                        aria-pressed={highlighted}
                                        className={`rounded px-0.5 ${
                                          highlighted
                                            ? 'bg-primary text-on-primary'
                                            : 'hover:bg-primary/10'
                                        }`}
                                      >
                                        {token}
                                      </button>
                                    );
                                  })}
                                </p>
                                {wordSelected && (
                                  <p
                                    className="mt-xs text-label-sm text-primary"
                                    role="status"
                                    aria-live="polite"
                                  >
                                    {wordSelected.word}: {wordSelected.definition?.text || '暂无内置释义'}
                                  </p>
                                )}
                                <TranslationLine
                                  sentenceKey={sentenceMaskKey(sentence, index)}
                                  revealed={isTranslationRevealed(translationRevealed, sentenceMaskKey(sentence, index))}
                                  text={sentence.translation}
                                  onToggle={handleToggleTranslation}
                                  className="mt-xs"
                                />
                                {isTranslationRevealed(translationRevealed, sentenceMaskKey(sentence, index)) && (
                                  <label className="mt-xs block">
                                    <span className="sr-only">Chinese for sentence {index + 1}</span>
                                    <input
                                      type="text"
                                      value={sentence.translation || ''}
                                      onChange={(e) => handleTranslationChange(index, e.target.value)}
                                      placeholder="中文对照（没有则手填）"
                                      aria-label={`Chinese translation for sentence ${index + 1}`}
                                      className="w-full h-8 px-sm bg-transparent border-b border-outline-variant text-label-sm text-on-surface-variant outline-none focus:border-primary placeholder:text-outline"
                                    />
                                  </label>
                                )}
                              </>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}

                {youtubeSource && (
                  <div className="bg-surface-container-low border border-outline-variant rounded-xl p-sm space-y-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-on-surface-variant">
                      <span className="font-mono-utility">
                        A {formatTime(regionStart)} → B {formatTime(regionEnd)}
                      </span>
                      {sentences.length === 0 && (
                        <button
                          type="button"
                          onClick={toggleLoopPlay}
                          aria-label={isPlaying ? 'Pause' : 'Play'}
                          aria-pressed={isPlaying}
                          data-playback-state={isPlaying ? 'playing' : 'paused'}
                          className={`ll-play-toggle h-9 px-sm rounded-lg text-label-sm inline-flex items-center gap-1 ${
                            isPlaying
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-container-high border border-outline-variant text-on-surface'
                          }`}
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span className="ll-play-toggle-label">{isPlaying ? 'Pause' : 'Play'}</span>
                        </button>
                      )}
                      <label className="flex items-center gap-1.5">
                        Speed
                        <select
                          value={speed}
                          onChange={(e) => setSpeed(Number(e.target.value))}
                          className="h-8 px-sm bg-surface-container-high border border-outline-variant rounded-lg text-on-surface outline-none"
                          aria-label="YouTube playback speed"
                        >
                          <option value={0.5}>0.5×</option>
                          <option value={0.75}>0.75×</option>
                          <option value={1}>1×</option>
                          <option value={1.25}>1.25×</option>
                        </select>
                      </label>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button type="button" onClick={handleSetStart} className="h-9 border border-outline-variant rounded-lg text-label-sm hover:bg-surface-container-high">
                        Set A
                      </button>
                      <button type="button" onClick={handleSetEnd} className="h-9 border border-outline-variant rounded-lg text-label-sm hover:bg-surface-container-high">
                        Set B
                      </button>
                      <button type="button" onClick={handleReplaySegment} aria-label="Replay current sentence" aria-keyshortcuts="s" className="h-9 bg-primary text-on-primary rounded-lg text-label-sm hover:opacity-90">
                        Replay sentence
                      </button>
                      <button type="button" onClick={handleResetRegion} className="h-9 border border-outline-variant rounded-lg text-label-sm hover:bg-surface-container-high">
                        Sentence bounds
                      </button>
                    </div>
                    <p className="text-label-sm text-on-surface-variant">
                      Keys: A/B set loop points, Space plays. {sentenceShortcutLegend()}. Sentence keys type normally while a text field is focused.
                    </p>
                  </div>
                )}

                {file && (
                  <>
                    <VideoTimeline
                      duration={duration}
                      currentTime={currentTime}
                      loopStart={regionStart}
                      loopEnd={regionEnd}
                      onLoopStartChange={setRegionStart}
                      onLoopEndChange={setRegionEnd}
                      onSeek={handleSeek}
                      isPlaying={isPlaying}
                    />

                    <VideoControlDeck
                      isPlaying={isPlaying}
                      onLoopPlay={toggleLoopPlay}
                      loopCount={loopCount}
                      onLoopChange={setLoopCount}
                      speed={speed}
                      onSpeedChange={setSpeed}
                      onReplaySegment={handleReplaySegment}
                      onResetRegion={handleResetRegion}
                      onSetStart={handleSetStart}
                      onSetEnd={handleSetEnd}
                      onStepFrame={handleStepFrame}
                      onQuickLoop={handleQuickLoop}
                      regionStart={regionStart}
                      regionEnd={regionEnd}
                      currentTime={currentTime}
                      duration={duration}
                    />
                  </>
                )}
              </div>

              {/* Subtitle / shadowing / dictation column */}
              <div className="space-y-md">
                {/* Sentence list + practice mode */}
                <div className="bg-surface-container-low p-md rounded-xl border border-outline-variant">
                  <div className="flex items-center justify-between mb-sm">
                    <p className="font-label-md text-label-md text-on-surface flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-primary" />
                      Sentence List
                    </p>
                    {sentences.length > 0 && (
                      <div className="flex flex-wrap gap-md">
                        <button
                          onClick={() => handleExportSentences('txt')}
                          className="text-label-sm text-primary hover:underline"
                        >
                          Export TXT
                        </button>
                        <button
                          onClick={() => handleExportSentences('csv')}
                          className="text-label-sm text-primary hover:underline"
                        >
                          Export CSV
                        </button>
                        <button
                          onClick={() => handleExportDictationResults('txt')}
                          className="text-label-sm text-primary hover:underline"
                        >
                          Export scores TXT
                        </button>
                        <button
                          onClick={() => handleExportDictationResults('csv')}
                          className="text-label-sm text-primary hover:underline"
                        >
                          Export scores CSV
                        </button>
                      </div>
                    )}
                  </div>
                  {sentences.length === 0 ? (
                    <p className="text-label-sm text-on-surface-variant">
                      Paste a YouTube link above to fetch its English captions and build a sentence list automatically,
                      or add your own timed sentence below. YouTube sentences loop without uploading a file.
                    </p>
                  ) : (
                    <>
                      <p className="text-label-sm text-on-surface-variant mb-sm" aria-live="polite">
                        {sessionDone} of {sentences.length} practiced · Sentence {currentIndex + 1}
                      </p>
                      <ol className="space-y-xs max-h-64 overflow-y-auto">
                        {sentences.map((sentence, index) => {
                          const key = sentence.id || index;
                          const done = sentenceDone(index);
                          const scoreEntry = getSentenceProgress(dictationProgress, sentence.id ?? index);
                          const hidden = !!hiddenSentences[key];
                          return (
                            <li key={key} className="flex flex-col gap-1">
                              <div className="flex items-stretch gap-1">
                                <button
                                  ref={(node) => {
                                    sentenceRefs.current[index] = node;
                                  }}
                                  onClick={() => loopSentence(index)}
                                  aria-current={index === currentIndex ? 'true' : undefined}
                                  className={`flex-1 min-w-0 text-left p-2 rounded-lg border transition-colors ${
                                    index === currentIndex
                                      ? 'border-primary bg-primary/10'
                                      : 'border-outline-variant hover:bg-surface-container-high'
                                  }`}
                                >
                                  <span className="inline-flex items-center text-label-sm text-on-surface-variant mr-2 font-mono-utility">
                                    {done ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-primary" aria-label="Practiced" />
                                    ) : (
                                      <Circle className="w-3.5 h-3.5 mr-1 text-outline" aria-label="Not practiced" />
                                    )}
                                    {formatTime(sentence.start)}
                                    {scoreEntry.bestScore !== null && (
                                      <span className="ml-1 font-medium text-primary">{scoreEntry.bestScore}%</span>
                                    )}
                                  </span>
                                  <span className="text-body-sm text-on-surface break-words">
                                    {hidden || practiceMode === 'cloze' || practiceMode === 'dictation'
                                      ? '••••••••'
                                      : sentence.text}
                                  </span>
                                </button>
                                <button
                                  onClick={() => toggleSentenceHidden(key)}
                                  aria-label={hidden ? 'Show sentence' : 'Hide sentence'}
                                  className="px-sm text-label-sm text-on-surface-variant hover:text-on-surface border border-outline-variant rounded-lg flex-shrink-0"
                                >
                                  {hidden ? 'Show' : 'Hide'}
                                </button>
                              </div>
                              {!hidden && practiceMode !== 'cloze' && practiceMode !== 'dictation' && sentence.translation && subtitleMode === 'bilingual' && (
                                <TranslationLine
                                  sentenceKey={sentenceMaskKey(sentence, index)}
                                  revealed={isTranslationRevealed(translationRevealed, sentenceMaskKey(sentence, index))}
                                  text={sentence.translation}
                                  onToggle={handleToggleTranslation}
                                />
                              )}
                            </li>
                          );
                        })}
                      </ol>
                      {/* Guided 5-minute session: listen → shadow → check → next sentence */}
                      <div className="mt-sm border-t border-outline-variant pt-sm">
                        <div className="flex flex-wrap items-center justify-between gap-y-1 mb-xs">
                          <p className="font-label-md text-label-md text-on-surface">Guided 5-minute practice</p>
                          <span className="flex items-center gap-md text-label-sm text-on-surface-variant">
                            <span aria-live="polite">
                              Sentence {currentIndex + 1} of {sentences.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => loopSentence(0)}
                              className="text-label-sm text-primary hover:underline"
                            >
                              Restart
                            </button>
                          </span>
                        </div>
                        <p className="text-label-sm text-on-surface-variant mb-sm">
                          Repeat this sequence daily — about 30 seconds per sentence, a full pass in roughly five
                          minutes: listen to the loop, shadow it aloud, check your dictation score, then move to the
                          next sentence.
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={handleListenStep}
                            disabled={!file && !youtubeSource}
                            aria-current={guidedStep === 0 ? 'step' : undefined}
                            className={`h-10 border rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1 disabled:opacity-40 ${
                              guidedStep === 0
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-outline-variant bg-surface-container-high text-on-surface hover:bg-surface-container'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5" />
                            1. Listen
                          </button>
                          <button
                            type="button"
                            onClick={handleShadowStep}
                            aria-current={guidedStep === 1 ? 'step' : undefined}
                            className={`h-10 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
                              recording
                                ? 'bg-primary text-on-primary hover:opacity-90'
                                : guidedStep === 1
                                  ? 'border border-primary bg-primary/10 text-primary'
                                  : 'border border-outline-variant bg-surface-container-high text-on-surface hover:bg-surface-container'
                            }`}
                          >
                            <Mic className="w-3.5 h-3.5" />
                            {recording ? 'Stop' : '2. Shadow'}
                          </button>
                          <button
                            type="button"
                            onClick={handleCheckStep}
                            aria-current={guidedStep === 2 ? 'step' : undefined}
                            className={`h-10 border rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                              guidedStep === 2
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-outline-variant bg-surface-container-high text-on-surface hover:bg-surface-container'
                            }`}
                          >
                            <PencilLine className="w-3.5 h-3.5" />
                            3. Check
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <button
                            type="button"
                            onClick={handlePreviousSentence}
                            disabled={currentIndex <= 0}
                            className="h-10 bg-surface-container-high border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container transition-colors text-on-surface disabled:opacity-40 flex items-center justify-center gap-1"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                            Previous
                          </button>
                          <button
                            type="button"
                            onClick={handleNextSentence}
                            disabled={currentIndex >= sentences.length - 1}
                            aria-current={guidedStep === 3 ? 'step' : undefined}
                            className={`h-10 border rounded-lg text-xs font-medium transition-colors text-on-surface disabled:opacity-40 flex items-center justify-center gap-1 ${
                              guidedStep === 3
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-outline-variant bg-surface-container-high hover:bg-surface-container'
                            }`}
                          >
                            Next sentence
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="mt-xs text-label-sm text-on-surface-variant">
                          Keyboard: {sentenceShortcutLegend()}. Enter checks the dictation. D jumps to the dictation box. Sentence keys type normally while a text field is focused.
                        </p>
                        <div className="mt-sm">
                          <div className="flex items-center justify-between text-label-sm text-on-surface-variant mb-1">
                            <span>Session progress</span>
                            <span>
                              {sessionDone} / {sentences.length} sentences ({sessionPercent}%)
                            </span>
                          </div>
                          <div
                            className="h-2 bg-surface-container-high rounded-full overflow-hidden"
                            role="progressbar"
                            aria-label="Guided session progress"
                            aria-valuemin={0}
                            aria-valuemax={sentences.length}
                            aria-valuenow={sessionDone}
                            aria-valuetext={`${sessionDone} of ${sentences.length} sentences practiced`}
                          >
                            <div
                              className="h-full bg-primary rounded-full transition-all duration-300"
                              style={{ width: `${sessionPercent}%` }}
                            />
                          </div>
                        </div>
                        <div className="mt-sm">
                          <label
                            htmlFor="guided-dictation-input"
                            className="block text-label-sm text-on-surface-variant mb-1"
                          >
                            Dictation — type the current sentence from memory, then check the score
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              id="guided-dictation-input"
                              ref={dictationInputRef}
                              type="text"
                              value={dictationDraft}
                              onChange={(e) => setDictationEntry(activeKey, { draft: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleCheckDictation();
                                }
                              }}
                              placeholder="Type the sentence you hear…"
                              className="flex-1 min-w-0 h-10 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface outline-none focus:border-primary"
                            />
                            <button
                              type="button"
                              onClick={handleCheckDictation}
                              disabled={!dictationDraft.trim()}
                              className="h-10 px-md bg-primary text-on-primary rounded-lg text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Check score
                            </button>
                          </div>
                          {sentenceProgress && sentenceProgress.attempts > 0 && (
                            <p className="mt-xs text-label-sm text-on-surface-variant">
                              This sentence: last {sentenceProgress.lastScore ?? '–'}% · best{' '}
                              {sentenceProgress.bestScore ?? '–'}% · {sentenceProgress.attempts}{' '}
                              {sentenceProgress.attempts === 1 ? 'attempt' : 'attempts'}
                            </p>
                          )}
                          {practiceMode === 'dictation' && dictationResult && (
                            <div className="mt-xs text-label-sm">
                              <p className="text-primary font-label-md">
                                Dictation score: {dictationResult.score}% ({dictationResult.matched}/
                                {dictationResult.total} original words matched, {dictationResult.typedTotal} typed)
                              </p>
                              <p
                                className="mt-xs flex flex-wrap gap-1.5"
                                aria-label="Original sentence dictation results"
                              >
                                {dictationResult.words.map((wordInfo, wordIndex) => (
                                  <span
                                    key={wordIndex}
                                    className={
                                      wordInfo.matched
                                        ? 'rounded bg-primary/10 px-1.5 py-0.5 text-primary'
                                        : 'rounded bg-error/10 px-1.5 py-0.5 text-error line-through'
                                    }
                                  >
                                    {wordInfo.word}
                                  </span>
                                ))}
                              </p>
                              <p className="mt-xs text-on-surface-variant">
                                Green: matched · Red: missed or mistyped · Edit and press Enter to check again
                              </p>
                            </div>
                          )}
                        </div>
                        {practiceError && (
                          <p className="mt-xs text-label-sm text-error" role="alert">
                            {practiceError}
                          </p>
                        )}
                        {practiceMode === 'shadowing' && (spokenText || scoreResult) && (
                          <div className="mt-xs text-label-sm">
                            {spokenText && <p className="text-on-surface">You said: “{spokenText}”</p>}
                            {scoreResult && (
                              <div className="mt-sm">
                                <p className="text-primary font-label-md">
                                  Accuracy: {Math.round(scoreResult.accuracyPercent)}% ({scoreResult.matched}/
                                  {scoreResult.total} original words matched)
                                </p>
                                <p className="mt-xs flex flex-wrap gap-1.5" aria-label="Original sentence word results">
                                  {scoreResult.words.map((wordInfo, wordIndex) => (
                                    <span
                                      key={wordIndex}
                                      className={
                                        wordInfo.matched
                                          ? 'rounded bg-primary/10 px-1.5 py-0.5 text-primary'
                                          : 'rounded bg-error/10 px-1.5 py-0.5 text-error line-through'
                                      }
                                    >
                                      {wordInfo.word}
                                    </span>
                                  ))}
                                </p>
                                <p className="mt-xs text-on-surface-variant">
                                  Green: matched · Red: missed or not recognized
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                        {currentIndex >= sentences.length - 1 && (
                          <p className="mt-xs text-label-sm text-on-surface-variant">
                            End of the list — press Restart for another 5-minute round, or add sentences below.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                  <div className="mt-sm pt-sm border-t border-outline-variant">
                    <p className="text-label-sm text-on-surface-variant mb-xs">Add a manual sentence</p>
                    <input
                      type="text"
                      value={manualText}
                      onChange={(e) => setManualText(e.target.value)}
                      placeholder="Sentence text"
                      aria-label="Manual sentence text"
                      className="w-full h-9 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface outline-none focus:border-primary"
                    />
                    <div className="mt-xs grid grid-cols-[1fr_1fr_auto] gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={manualStart}
                        onChange={(e) => setManualStart(e.target.value)}
                        aria-label="Manual sentence start in seconds"
                        className="min-w-0 h-9 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface outline-none focus:border-primary"
                      />
                      <input
                        type="number"
                        min="0.5"
                        step="0.1"
                        value={manualEnd}
                        onChange={(e) => setManualEnd(e.target.value)}
                        aria-label="Manual sentence end in seconds"
                        className="min-w-0 h-9 px-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-body-sm text-on-surface outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={handleAddManualSentence}
                        disabled={!manualText.trim()}
                        className="h-9 px-sm bg-surface-container-high border border-outline-variant rounded-lg text-label-sm text-on-surface hover:bg-surface-container disabled:opacity-40"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-surface-container-low p-md rounded-xl border border-outline-variant">
                  <div className="flex items-center justify-between mb-sm">
                    <p className="font-label-md text-label-md text-on-surface flex items-center gap-1.5">
                      <Mic className="w-4 h-4 text-primary" />
                      Subtitles
                    </p>
                    <select
                      value={subtitleMode}
                      onChange={(e) => setSubtitleMode(e.target.value)}
                      aria-label="Subtitle mode"
                      className="h-8 px-sm bg-surface-container-high border border-outline-variant rounded-lg text-label-sm text-on-surface outline-none"
                    >
                      <option value="off">Hidden</option>
                      <option value="english">English</option>
                      <option value="bilingual">English + Translation</option>
                    </select>
                  </div>

                  {subtitleRows.length === 0 ? (
                    <>
                      <p className="text-label-sm text-on-surface-variant mb-sm">
                        Paste the English lines of your video here (one line per sentence). Optionally add a translation
                        after a “ / ” on the same line for a bilingual view.
                      </p>
                      <textarea
                        value={subtitleLines}
                        onChange={(e) => setSubtitleLines(e.target.value)}
                        rows={4}
                        placeholder={'e.g.\nCould you say that again, please? / Translation (optional)'}
                        aria-label="Subtitle lines"
                        className="w-full text-body-sm text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-sm outline-none focus:border-primary resize-y font-mono"
                      />
                    </>
                  ) : (
                    <>
                      <ul className="space-y-xs max-h-56 overflow-y-auto">
                        {subtitleRows.map((row, i) => {
                          const [english, translation] = row.split('/').map((part) => part.trim());
                          return (
                            <li key={i} className="text-body-sm leading-relaxed">
                              <p className="text-on-surface">{english}</p>
                              {subtitleMode === 'bilingual' && translation && (
                                <p className="text-on-surface-variant">{translation}</p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      <button
                        onClick={() => setSubtitleLines('')}
                        className="mt-sm text-label-sm text-primary hover:underline"
                      >
                        Edit subtitle lines
                      </button>
                    </>
                  )}
                </div>

                {/* Shadowing & dictation */}
                <div className="bg-surface-container-low p-md rounded-xl border border-outline-variant">
                  <p className="font-label-md text-label-md text-on-surface flex items-center gap-1.5 mb-xs">
                    <PencilLine className="w-4 h-4 text-primary" />
                    Shadow &amp; Dictation
                  </p>
                  <p className="text-label-sm text-on-surface-variant mb-sm">
                    Loop: {formatTime(regionStart)} → {formatTime(regionEnd)}. Listen, then speak along. Type what you
                    hear without looking at the subtitles.
                  </p>
                  <button
                    onClick={() => setShowDictation((prev) => !prev)}
                    className="w-full h-10 bg-surface-container-high border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container transition-colors text-on-surface"
                  >
                    {showDictation ? 'Hide dictation box' : 'Open dictation box'}
                  </button>
                  {showDictation && (
                    <>
                      <textarea
                        value={dictation}
                        onChange={(e) => setDictation(e.target.value)}
                        rows={5}
                        placeholder="Type the sentence you hear…"
                        aria-label="Dictation"
                        className="mt-sm w-full text-body-sm text-on-surface bg-surface-container-lowest border border-outline-variant rounded-lg p-sm outline-none focus:border-primary resize-y"
                      />
                      <div className="mt-xs flex items-center justify-between">
                        <span className="text-label-sm text-on-surface-variant">
                          {dictation.trim() ? `${dictation.trim().split(/\s+/).length} words written` : 'Nothing written yet'}
                        </span>
                        <span className="flex gap-md">
                          <button
                            onClick={() => handleExportDictation('txt')}
                            disabled={!dictation.trim()}
                            className="text-label-sm text-primary hover:underline disabled:opacity-40"
                          >
                            Export TXT
                          </button>
                          <button
                            onClick={() => handleExportDictation('csv')}
                            disabled={!dictation.trim()}
                            className="text-label-sm text-primary hover:underline disabled:opacity-40"
                          >
                            Export CSV
                          </button>
                          <button
                            onClick={() => setDictation('')}
                            className="text-label-sm text-on-surface-variant hover:text-on-surface"
                          >
                            Clear
                          </button>
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Three-step shadowing: listen → repeat → compare */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Three-step shadowing: listen, repeat, compare
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">1. Listen</p>
              <p className="text-body-md text-on-surface-variant">
                Click one sentence in the list — it loops automatically. Let it play two or three times without
                speaking, until you can follow every word and hear where the linking and weak forms sit.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">2. Repeat</p>
              <p className="text-body-md text-on-surface-variant">
                Now speak along with the loop, half a beat behind the speaker, copying the rhythm, stress and
                intonation. Drop the speed to 0.75× if the words blur; the A-B loop keeps repeating so you never lose
                your place.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">3. Compare</p>
              <p className="text-body-md text-on-surface-variant">
                Use the microphone check to record your attempt and see which words the recognition matched, or hide
                the subtitles and type the sentence from memory — the word-by-word comparison shows exactly which
                sounds to fix before you move on.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Why slowed playback must not change pitch */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Why slowed playback for shadowing must not change pitch
          </h2>
          <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl space-y-sm">
            <p className="text-body-md text-on-surface-variant">
              When you slow a sentence to 0.75× or 0.5× for shadowing, the change must stretch time without shifting
              pitch. Pitch is what carries intonation: the rise on a question, the fall at the end of a statement, the
              stressed syllable that stands out of the melody. If slowing a sentence also lowered its pitch, you would
              be copying a different melody — and then sounding wrong when you speak at normal speed.
            </p>
            <p className="text-body-md text-on-surface-variant">
              Pitch-preserving slow playback keeps every vowel and intonation contour at its original height while
              giving your mouth more time to reach it. Practice slowly at 0.75×, then return to 1× — the shape of the
              sentence you practiced is the shape you produce, only faster. The speed selector on this page works this
              way, so slowed shadowing always trains the real intonation of the speaker, not a transposed version.
            </p>
          </div>
        </section>

        {/* Section 4: Common language-learning settings */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Common language-learning settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-4xl mx-auto">
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">First pass — natural speed</p>
              <p className="text-body-md text-on-surface-variant">
                Loop the whole sentence at 1× with the A/B points at the sentence bounds (a breath before, a pitch drop
                after). Listen two or three times before touching anything else.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Decoding pass — 0.75×</p>
              <p className="text-body-md text-on-surface-variant">
                When words blur together, drop to 0.75× and keep looping. Nudge the A marker slightly earlier if the
                first syllable is clipped, and the B marker slightly later if the last word is cut off.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Fast or connected speech — 0.5×</p>
              <p className="text-body-md text-on-surface-variant">
                For heavily reduced lines — contractions, linking, weak forms — 0.5× makes each individual sound
                audible. Use it for a few loops only, then climb back up through 0.75× to 1×.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Output pass — 1× plus shadowing</p>
              <p className="text-body-md text-on-surface-variant">
                Return to 1×, hide the subtitles, shadow aloud over the loop, then type the sentence from memory in the
                dictation box. About 30 seconds per sentence like this fills a focused five-minute session.
              </p>
            </div>
          </div>
        </section>

        {/* Section: Who it's for */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Who it&apos;s for
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md max-w-4xl mx-auto">
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Intermediate learners stuck at a plateau</p>
              <p className="text-body-md text-on-surface-variant">
                If you understand easy audio but fast native speech still blurs, looping single sentences forces your ear to decode reductions, linking and weak forms.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Exam candidates (IELTS, TOEFL, listening sections)</p>
              <p className="text-body-md text-on-surface-variant">
                Loop sentences from past-paper-style audio, drill dictation practice on the parts you miss, and measure progress with the saved per-sentence scores.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Learners practicing pronunciation alone</p>
              <p className="text-body-md text-on-surface-variant">
                Shadowing with a loop replaces a speaking partner: the audio keeps perfect time, and the microphone check gives you immediate feedback on which words came out recognizable.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Teachers and self-study groups</p>
              <p className="text-body-md text-on-surface-variant">
                Build a sentence list from any video in seconds, project the loop in class, and export the sentences with dictation scores as TXT or CSV for homework review.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: What loop shadowing trains */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            What loop shadowing trains: pronunciation, intonation, dictation
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Pronunciation</p>
              <p className="text-body-md text-on-surface-variant">
                Repeating a short loop exposes reductions, linking and weak forms. Slowing the segment down lets your
                mouth copy each sound before you speed it back up.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Intonation</p>
              <p className="text-body-md text-on-surface-variant">
                Hearing the same rise and fall many times trains you to reproduce native rhythm, stress and melody — not
                just the individual words.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">Dictation</p>
              <p className="text-body-md text-on-surface-variant">
                Hide the subtitles, loop the segment and type exactly what you hear. Comparing your text with the line
                shows exactly which sounds you still mistake.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: FAQ */}
        <section id="faq" className="mb-lg max-w-3xl mx-auto">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            FAQ: looping sentences, shadowing, offline practice and more
          </h2>
          <div className="space-y-md">
            <details className="border border-outline-variant rounded-xl p-md">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none">
                Is it free?
              </summary>
              <p className="mt-sm text-body-md text-on-surface-variant">
                Yes. The looping tool on this page is completely free and works without an account. Looping, speed
                control, subtitles, shadowing and dictation are all included.
              </p>
            </details>
            <details className="border border-outline-variant rounded-xl p-md">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none">
                Do I need to install anything?
              </summary>
              <p className="mt-sm text-body-md text-on-surface-variant">
                No. Everything runs in your browser — no app, extension or download. Open this page, paste a link or
                upload a file, and start looping. If you only need simple A/B looping without subtitles or dictation,
                the <a href="/video" className="text-primary hover:underline">video repeater</a> does the same for local video files.
              </p>
            </details>
            <details className="border border-outline-variant rounded-xl p-md">
              <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none">
                Where do my files go?
              </summary>
              <p className="mt-sm text-body-md text-on-surface-variant">
                Nowhere. Uploaded videos are processed locally in your browser and are never sent to a server. When you
                close the tab, the file is gone.
              </p>
            </details>
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="border border-outline-variant rounded-xl p-md">
                <summary className="cursor-pointer font-label-md text-label-md text-on-surface list-none">
                  {item.q}
                </summary>
                <p className="mt-sm text-body-md text-on-surface-variant">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Section 6: Back to the tool */}
        <section className="mb-xl">
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-lg md:p-xl text-center">
            <h2 className="font-headline-md text-headline-sm text-on-surface mb-sm">
              Back to the tool on this page, start looping
            </h2>
            <p className="max-w-2xl mx-auto text-body-md text-on-surface-variant mb-md">
              You have seen how it works — paste a link or upload a video, set your start and end points, and loop your
              first sentence in seconds.
            </p>
            <button
              onClick={() => document.getElementById('loop-tool')?.scrollIntoView({ behavior: 'smooth' })}
              className="inline-flex items-center gap-2 px-md py-sm bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:opacity-90 transition-opacity"
            >
              <ArrowUp className="w-4 h-4" />
              Back to the tool
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant mt-xl">
        <div className="flex flex-col md:flex-row justify-between items-center py-lg px-gutter max-w-max-width mx-auto">
          <div className="flex flex-col gap-1 mb-md md:mb-0 text-center md:text-left">
            <span className="font-label-md font-bold text-on-surface">Online Repeater</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              © 2024 Online Repeater. Privacy-focused media tools.
            </span>
          </div>
          <nav className="flex gap-lg">
            <button
              onClick={() => navigate('/audio')}
              className="font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Audio
            </button>
            <button
              onClick={() => navigate('/video')}
              className="font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Video
            </button>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Privacy Policy</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Terms of Service</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default LanguageLearning;
