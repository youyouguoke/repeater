import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Languages, Link2, Upload, Play, Mic, PencilLine, ArrowUp, ListChecks } from 'lucide-react';
import VideoPlayer from '../components/VideoPlayer';
import VideoTimeline from '../components/VideoTimeline';
import VideoControlDeck from '../components/VideoControlDeck';
import { trackEvent, trackPageview, EVENTS } from '../lib/analytics';
import {
  parseVideoLink,
  fetchVideoAsFile,
  formatTime,
  applyLanguageLearningSeo,
} from '../lib/languageLearning';
import { fetchYouTubeSentences } from '../lib/subtitles';
import {
  scoreSpeech,
  sentencesToText,
  sentencesToCsv,
  dictationToText,
  dictationToCsv,
  downloadTextFile,
  loadPracticeState,
  savePracticeState,
} from '../lib/languagePractice';

function LanguageLearning() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [linkInput, setLinkInput] = useState('');
  const [linkStatus, setLinkStatus] = useState(null); // { tone, text }
  const [loadingLink, setLoadingLink] = useState(false);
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
  const recognitionRef = useRef(null);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    trackPageview('/language-learning');
    return applyLanguageLearningSeo();
  }, []);

  // Persist the sentence list, dictation text and current progress across reloads.
  useEffect(() => {
    savePracticeState({ sentences, dictation, currentIndex });
  }, [sentences, dictation, currentIndex]);

  const resetPlayback = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setRegionStart(0);
    setRegionEnd(0);
    setDictation('');
  }, []);

  const handleFile = useCallback(
    (selectedFile) => {
      if (selectedFile) {
        setFile(selectedFile);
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
      setLoadingLink(true);
      setLinkStatus({ tone: 'info', text: 'Fetching English captions for this YouTube video…' });
      try {
        const result = await fetchYouTubeSentences(parsed.url);
        if (result.ok) {
          setSentences(result.sentences);
          setCurrentIndex(0);
          setHiddenSentences({});
          setSpokenText('');
          setScoreResult(null);
          setLinkStatus({
            tone: 'ok',
            text: `Captions loaded: ${result.sentences.length} sentences found. Load the same video as a file to loop and practice each sentence.`,
          });
        } else {
          setLinkStatus({ tone: 'warn', text: result.reason });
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
    setIsPlaying((prev) => !prev);
  }, []);

  const handleTimeUpdate = useCallback((time) => {
    setCurrentTime(time);
  }, []);

  const handleDurationChange = useCallback((dur) => {
    setDuration(dur);
    setRegionEnd(dur);
  }, []);

  const handleSeek = useCallback((time) => {
    videoRef.current?.seek(time);
    setCurrentTime(time);
  }, []);

  const handleSetStart = useCallback(() => {
    const time = videoRef.current?.getCurrentTime() ?? currentTime;
    setRegionStart(Math.min(time, regionEnd - 0.5));
    trackEvent(EVENTS.LOOP_SET_START, { surface: 'language-learning' });
  }, [currentTime, regionEnd]);

  const handleSetEnd = useCallback(() => {
    const time = videoRef.current?.getCurrentTime() ?? currentTime;
    setRegionEnd(Math.max(time, regionStart + 0.5));
    trackEvent(EVENTS.LOOP_SET_END, { surface: 'language-learning' });
  }, [currentTime, regionStart]);

  const handleResetRegion = useCallback(() => {
    setRegionStart(0);
    setRegionEnd(duration);
  }, [duration]);

  const handleReplaySegment = useCallback(() => {
    videoRef.current?.seek(regionStart);
    setIsPlaying(true);
  }, [regionStart]);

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
    setIsPlaying(false);
  }, []);

  const loopSentence = useCallback(
    (index) => {
      const sentence = sentences[index];
      if (!sentence) return;
      setCurrentIndex(index);
      if (file) {
        const start = Math.max(0, sentence.start - 0.1);
        const end = duration > 0 ? Math.min(sentence.end + 0.1, duration) : sentence.end + 0.1;
        setRegionStart(start);
        setRegionEnd(Math.max(end, start + 0.5));
        videoRef.current?.seek(start);
        setIsPlaying(true);
      }
    },
    [sentences, file, duration]
  );

  const toggleSentenceHidden = useCallback((key) => {
    setHiddenSentences((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleNextSentence = useCallback(() => {
    if (currentIndex < sentences.length - 1) {
      loopSentence(currentIndex + 1);
    }
  }, [currentIndex, sentences.length, loopSentence]);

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
    setRecording(true);
    recognition.start();
  }, [currentIndex, sentences]);

  const handleStopRecording = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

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

  // Keyboard shortcuts (space = play/pause, a/b = set markers, r = reset)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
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
        case 'arrowleft':
          e.preventDefault();
          handleStepFrame(-1);
          break;
        case 'arrowright':
          e.preventDefault();
          handleStepFrame(1);
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleLoopPlay, handleSetStart, handleSetEnd, handleResetRegion, handleStepFrame]);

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
    <div className="min-h-screen bg-surface text-on-surface">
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
            <button className="font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low px-md py-sm rounded-lg transition-colors md:hidden">
              Menu
            </button>
            <button className="hidden md:inline font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low px-md py-sm rounded-lg transition-colors">
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-max-width mx-auto px-gutter pt-lg pb-xl">
        {/* Compact hero: one line of explanation */}
        <section className="mb-md signature-fade rounded-xl px-md py-sm">
          <div className="flex items-center gap-2 mb-xs">
            <span className="inline-flex items-center gap-1.5 bg-primary-container/10 border border-primary-container/20 px-3 py-1 rounded-full text-[11px] font-bold tracking-wider text-primary uppercase">
              <Languages className="w-3.5 h-3.5" />
              Browser-Based · Free
            </span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface mb-xs">
            Learn English by Intensive Listening
          </h1>
          <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Paste a link to an English video or upload one, pick a single sentence, and loop it until you hear
            every word — then shadow and dictate it.
          </p>
        </section>

        {/* Section 1: Loop right on this page: paste a link or upload */}
        <section id="loop-tool" className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-xs">
            Loop right on this page: paste a link or upload
          </h2>
          <p className="max-w-2xl text-body-md text-on-surface-variant mb-md">
            The looping tool is right here — paste a direct video link or upload a file, set start and end points, and
            loop the same segment. Everything runs in your browser: free, no install, and your video never leaves your
            device. For looping a local video file, you can also try the <a href="/video" className="text-primary hover:underline">video repeater</a>.
          </p>

          {/* Source input: link + upload side by side, always visible */}
          <div className="mb-md">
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
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg md:p-xl shadow-sm space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
              {/* Player column */}
              <div className="lg:col-span-2 space-y-2">
                <VideoPlayer
                  ref={videoRef}
                  file={file}
                  isPlaying={isPlaying}
                  speed={speed}
                  loopStart={regionStart}
                  loopEnd={regionEnd}
                  loopCount={loopCount}
                  onTimeUpdate={handleTimeUpdate}
                  onDurationChange={handleDurationChange}
                  onEnded={handleVideoEnded}
                  onReady={handleDurationChange}
                />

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
                      <div className="flex gap-md">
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
                      </div>
                    )}
                  </div>
                  {sentences.length === 0 ? (
                    <p className="text-label-sm text-on-surface-variant">
                      Paste a YouTube link above to fetch its English captions and build a sentence list automatically.
                      If captions are unavailable, set the loop points manually with A/B instead.
                    </p>
                  ) : (
                    <>
                      <ol className="space-y-xs max-h-64 overflow-y-auto">
                        {sentences.map((sentence, index) => {
                          const key = sentence.id || index;
                          const hidden = !!hiddenSentences[key];
                          return (
                            <li key={key} className="flex items-stretch gap-1">
                              <button
                                onClick={() => loopSentence(index)}
                                className={`flex-1 min-w-0 text-left p-2 rounded-lg border transition-colors ${
                                  index === currentIndex
                                    ? 'border-primary bg-primary/10'
                                    : 'border-outline-variant hover:bg-surface-container-high'
                                }`}
                              >
                                <span className="text-label-sm text-on-surface-variant mr-2 font-mono-utility">
                                  {formatTime(sentence.start)}
                                </span>
                                <span className="text-body-sm text-on-surface break-words">
                                  {hidden ? '••••••••' : sentence.text}
                                </span>
                                {!hidden && sentence.translation && subtitleMode === 'bilingual' && (
                                  <span className="block text-label-sm text-on-surface-variant">
                                    {sentence.translation}
                                  </span>
                                )}
                              </button>
                              <button
                                onClick={() => toggleSentenceHidden(key)}
                                aria-label={hidden ? 'Show sentence' : 'Hide sentence'}
                                className="px-sm text-label-sm text-on-surface-variant hover:text-on-surface border border-outline-variant rounded-lg flex-shrink-0"
                              >
                                {hidden ? 'Show' : 'Hide'}
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                      <div className="mt-sm border-t border-outline-variant pt-sm">
                        <p className="text-label-sm text-on-surface-variant mb-xs">
                          Practice: listen, then say the sentence aloud. Your browser's speech recognition compares your
                          words with the original.
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            onClick={() => loopSentence(currentIndex)}
                            disabled={!file || !sentences[currentIndex]}
                            className="flex-1 h-9 bg-surface-container-high border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container transition-colors text-on-surface disabled:opacity-40"
                          >
                            Listen
                          </button>
                          <button
                            onClick={recording ? handleStopRecording : handleStartRecording}
                            disabled={!sentences[currentIndex]}
                            className="flex-1 h-9 bg-primary text-on-primary rounded-lg text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-40 flex items-center justify-center gap-1.5"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            {recording ? 'Stop recording' : 'Record & compare'}
                          </button>
                          <button
                            onClick={handleNextSentence}
                            disabled={currentIndex >= sentences.length - 1}
                            className="flex-1 h-9 bg-surface-container-high border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container transition-colors text-on-surface disabled:opacity-40"
                          >
                            Next sentence
                          </button>
                        </div>
                        {practiceError && (
                          <p className="mt-xs text-label-sm text-error" role="alert">
                            {practiceError}
                          </p>
                        )}
                        {spokenText && (
                          <div className="mt-xs text-label-sm">
                            <p className="text-on-surface">You said: “{spokenText}”</p>
                            {scoreResult && (
                              <>
                                <p className="text-primary mt-xs">
                                  Word accuracy: {Math.round(scoreResult.accuracy * 100)}% ({scoreResult.matched}/
                                  {scoreResult.total} words)
                                </p>
                                <p className="mt-xs flex flex-wrap gap-x-2 gap-y-1">
                                  {scoreResult.words.map((wordInfo, wordIndex) => (
                                    <span
                                      key={wordIndex}
                                      className={wordInfo.matched ? 'text-primary' : 'text-error line-through'}
                                    >
                                      {wordInfo.word}
                                    </span>
                                  ))}
                                </p>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}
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

        {/* Section 2: Three-step shadowing */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Three-step shadowing: listen once, loop segments, read along and compare
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">1. Listen once</p>
              <p className="text-body-md text-on-surface-variant">
                Play the whole segment from start to end without stopping. Get the general meaning before you touch any
                loop points.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">2. Loop segments</p>
              <p className="text-body-md text-on-surface-variant">
                Set the start and end points around one sentence and let it repeat. Slow the playback down if the words
                blur together.
              </p>
            </div>
            <div className="p-md bg-surface border border-outline-variant rounded-xl">
              <p className="font-label-md text-label-md text-on-surface mb-xs">3. Read along and compare</p>
              <p className="text-body-md text-on-surface-variant">
                Speak along with the loop, then type what you hear in the dictation box and compare it with the English
                line to find the sounds you miss.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Choosing start and end points */}
        <section className="mb-lg">
          <h2 className="font-headline-md text-headline-sm text-on-surface mb-md text-center">
            Choosing start and end points: an example from a real video
          </h2>
          <div className="max-w-3xl mx-auto p-md bg-surface border border-outline-variant rounded-xl">
            <p className="font-label-md text-label-md text-on-surface mb-xs">
              Looping one sentence from a short interview clip
            </p>
            <p className="text-body-md text-on-surface-variant">
              Take a three-minute interview where the speaker says one sentence from 00:41.2 to 00:44.6. Load the video
              above, press “Set A” at 00:41.2 and “Set B” at 00:44.6 — or drag the A and B markers on the timeline — and
              press play. That 3.4-second sentence repeats until you can hear every word. If the loop cuts off the first
              syllable, drag the A marker a little earlier, to about 00:41.0; if it clips the last word, drag the B marker
              to about 00:44.8. Aim for boundaries at natural pauses: a breath before the sentence and a drop in pitch
              after it make the loop feel seamless.
            </p>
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
            FAQ: is it free, do I install anything, where do files go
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
