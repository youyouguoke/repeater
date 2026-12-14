import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Languages, Link2, Upload, Play, Mic, PencilLine } from 'lucide-react';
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
  const [dictation, setDictation] = useState('');
  const [showDictation, setShowDictation] = useState(false);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    trackPageview('/language-learning');
    return applyLanguageLearningSeo();
  }, []);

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
      setLinkStatus({
        tone: 'warn',
        text: 'YouTube pages cannot be played or downloaded directly in the browser. Paste a direct video file link (e.g. ending in .mp4 or .webm) or upload the video file instead.',
      });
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

        {/* Source input: link + upload side by side, always visible */}
        <section className="mb-md">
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
        </section>

        {/* Workspace: player + timeline + controls + subtitles */}
        <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg md:p-xl shadow-sm space-y-4">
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
                      <button
                        onClick={() => setDictation('')}
                        className="text-label-sm text-on-surface-variant hover:text-on-surface"
                      >
                        Clear
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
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
