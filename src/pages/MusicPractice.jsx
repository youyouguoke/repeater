import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Headphones,
  Music,
  Upload,
  Menu,
  X,
  Languages,
  Youtube,
} from 'lucide-react';
import WaveformStage from '../components/WaveformStage';
import ControlDeck from '../components/ControlDeck';
import AnalyticsTags from '../components/AnalyticsTags';
import { trackEvent, trackPageview, EVENTS, FUNNEL_EVENTS, FUNNEL_ACTIONS, FUNNEL_RESULTS } from '../lib/analytics';

const PAGE_TITLE = 'Music Practice Looper – Free Online Audio Repeater for Musicians';
const PAGE_DESCRIPTION =
  'Use this practice looper to loop guitar solo phrases from your own file. Set start and end, repeat the phrase, and slow playback speed. Playback speed is not an independent pitch shift.';

function formatTime(seconds) {
  if (!seconds && seconds !== 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms}`;
}

function MusicPractice() {
  const [file, setFile] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopCount, setLoopCount] = useState(8);
  const [speed, setSpeed] = useState(1.0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [regionStart, setRegionStart] = useState(0);
  const [regionEnd, setRegionEnd] = useState(0);
  const [currentLoop, setCurrentLoop] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const waveformRef = useRef(null);
  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);
  const lastPauseTimeRef = useRef(0);
  const prevIsPlayingRef = useRef(isPlaying);

  useEffect(() => {
    trackPageview('/audio-repeater-for-music-practice');
    const previousTitle = document.title;
    document.title = PAGE_TITLE;
    let descriptionTag = document.querySelector('meta[name="description"]');
    const created = !descriptionTag;
    const previousDescription = descriptionTag ? descriptionTag.getAttribute('content') : null;
    if (!descriptionTag) {
      descriptionTag = document.createElement('meta');
      descriptionTag.setAttribute('name', 'description');
      document.head.appendChild(descriptionTag);
    }
    descriptionTag.setAttribute('content', PAGE_DESCRIPTION);
    return () => {
      document.title = previousTitle;
      if (created) descriptionTag.remove();
      else if (previousDescription !== null) descriptionTag.setAttribute('content', previousDescription);
    };
  }, []);

  useEffect(() => {
    if (prevIsPlayingRef.current && !isPlaying) {
      lastPauseTimeRef.current = currentTime;
    }
    prevIsPlayingRef.current = isPlaying;
  }, [isPlaying, currentTime]);

  const handleFile = useCallback((uploadedFile, source) => {
    if (!uploadedFile || !uploadedFile.type.startsWith('audio/')) return;
    setFile(uploadedFile);
    setIsPlaying(false);
    setCurrentTime(0);
    setRegionStart(0);
    setRegionEnd(0);
    trackEvent(source === 'drop' ? EVENTS.FILE_DROP : EVENTS.FILE_UPLOAD, {
      format: uploadedFile.name.split('.').pop().toLowerCase(),
      surface: 'music-practice',
    });
    trackEvent(FUNNEL_EVENTS.TOOL_USE, { action: FUNNEL_ACTIONS.AUDIO_UPLOAD });
  }, []);

  const handleFileChange = (e) => {
    const uploadedFile = e.target.files && e.target.files[0];
    if (uploadedFile) handleFile(uploadedFile);
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setDragActive(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setDragActive(false);
    const droppedFile = e.dataTransfer.files && e.dataTransfer.files[0];
    if (droppedFile) handleFile(droppedFile, 'drop');
  };

  const toggleLoopPlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      trackEvent(EVENTS.PAUSE_CLICK);
    } else {
      setIsPlaying(true);
      trackEvent(EVENTS.PLAY_CLICK);
      trackEvent(FUNNEL_EVENTS.TOOL_USE, { action: FUNNEL_ACTIONS.LOOP_START });
      const timeDiff = Math.abs(currentTime - lastPauseTimeRef.current);
      if (timeDiff > 0.1) {
        waveformRef.current?.replaySegment();
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        toggleLoopPlay();
      }
      if (key === 'a') {
        e.preventDefault();
        waveformRef.current?.setStartMarker();
      }
      if (key === 'b') {
        e.preventDefault();
        waveformRef.current?.setEndMarker();
      }
      if (key === 'r') {
        e.preventDefault();
        waveformRef.current?.resetRegion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const faqs = [
    {
      q: 'How do I loop one guitar phrase?',
      a: 'Upload your own audio, play to the start of the phrase, press Set A, then Set B at the end. Choose a repeat count and press play. The section repeats between those two points.',
    },
    {
      q: 'Does slowing the speed keep the original pitch?',
      a: 'No. This page only changes playback speed. 0.75x plays slower and the pitch changes with it. It does not offer a separate pitch control.',
    },
    {
      q: 'Is the 0:12 to 0:20 example a real recording?',
      a: 'No. There is no verified licensed guitar sample on this page, so that example is only a checkable text setting, not a measured recording.',
    },
    {
      q: 'Do you upload my practice files?',
      a: 'No. The file stays in your browser. Nothing is sent to a server, and closing the tab clears it.',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-on-background font-sans">
      {import.meta.env.PROD && <AnalyticsTags />}
      <nav className="sticky top-0 z-50 bg-surface/80 backdrop-blur-xl border-b border-outline-variant">
        <div className="max-w-container-max mx-auto px-gutter h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Headphones className="w-5 h-5 text-on-primary" />
            </div>
            <span className="font-semibold text-lg text-on-surface">Online Repeater</span>
          </a>
          <div className="hidden md:flex items-center gap-8">
            <a href="/" className="text-sm font-medium text-on-surface-variant hover:text-on-surface">Audio Repeater</a>
            <a href="/video" className="text-sm font-medium text-on-surface-variant hover:text-on-surface">Video Repeater</a>
            <a href="/youtube" className="text-sm font-medium text-on-surface-variant hover:text-on-surface">YouTube Looper</a>
            <a href="/language-learning" className="text-sm font-medium text-on-surface-variant hover:text-on-surface">Language Learning</a>
            <a href="#faq" className="text-sm font-medium text-primary">FAQ</a>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="md:hidden p-2 rounded-lg hover:bg-surface-container transition-colors"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-on-surface" /> : <Menu className="w-5 h-5 text-on-surface" />}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-outline-variant bg-surface/95 backdrop-blur-xl">
            <div className="px-gutter py-3 space-y-1">
              <a href="/" className="block px-3 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:bg-surface-container">Audio Repeater</a>
              <a href="/video" className="block px-3 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:bg-surface-container">Video Repeater</a>
              <a href="/youtube" className="block px-3 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:bg-surface-container">YouTube Looper</a>
              <a href="/language-learning" className="block px-3 py-2 rounded-lg text-sm font-medium text-on-surface-variant hover:bg-surface-container">Language Learning</a>
              <a href="#faq" className="block px-3 py-2 rounded-lg text-sm font-medium text-primary bg-surface-container">FAQ</a>
            </div>
          </div>
        )}
      </nav>

      <main>
        <header className="pt-4 pb-3 text-center">
          <div className="max-w-container-max mx-auto px-gutter">
            <h1 className="text-2xl md:text-3xl font-semibold text-on-surface leading-tight tracking-tight">
              Music Practice Looper
            </h1>
            <p className="mt-2 text-sm text-on-surface-variant max-w-2xl mx-auto leading-snug">
              Upload a file, set start and end, then repeat that phrase.
            </p>
          </div>
        </header>

        <section id="tool" aria-label="Practice looper" className="max-w-container-max mx-auto px-gutter pb-6">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="audio/*"
            aria-label="Upload audio"
            className="sr-only"
          />

          {!file && (
            <div
              onClick={triggerFileUpload}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerFileUpload();
                }
              }}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              className={`w-full border-2 border-dashed rounded-xl px-4 py-5 md:p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
                dragActive
                  ? 'border-primary bg-surface-container'
                  : 'border-outline-variant bg-surface-container-low hover:border-primary'
              }`}
            >
              <Upload className="w-7 h-7 text-on-surface-variant mb-2" />
              <p className="text-base font-medium text-on-surface mb-1">Upload audio</p>
              <p className="text-xs text-on-surface-variant text-center">Drag and drop or click to browse. MP3, WAV, M4A, AAC, OGG.</p>
            </div>
          )}

          <div className={`${file ? '' : 'mt-3'} bg-surface-container-lowest border border-outline-variant rounded-xl p-3 md:p-4 space-y-3`}>
            {file && (
              <>
                <div className="text-center">
                  <div className="text-xs text-on-surface-variant font-mono uppercase tracking-wider">Current time</div>
                  <div className="text-3xl font-mono font-bold tracking-tighter text-on-surface">{formatTime(currentTime)}</div>
                  <div className="text-xs text-on-surface-variant font-mono">/ {formatTime(duration)}</div>
                  <div className="text-xs text-on-surface-variant font-mono truncate">{file.name}</div>
                </div>
                <WaveformStage
                  ref={waveformRef}
                  file={file}
                  isPlaying={isPlaying}
                  speed={speed}
                  loopCount={loopCount}
                  onTimeUpdate={setCurrentTime}
                  onRegionUpdate={(start, end) => {
                    setRegionStart(start);
                    setRegionEnd(end);
                  }}
                  onLoopProgress={setCurrentLoop}
                  onReady={(dur) => {
                    setDuration(dur);
                    setRegionStart(0);
                    setRegionEnd(dur);
                    trackEvent(FUNNEL_EVENTS.TOOL_RESULT, { result: FUNNEL_RESULTS.PLAYBACK_SUCCESS });
                  }}
                  onFinish={() => setIsPlaying(false)}
                />
              </>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center gap-2 bg-surface-container-low rounded-lg px-3 py-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant w-12 flex-shrink-0">Start</span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="Start"
                  readOnly
                  value={formatTime(regionStart)}
                  className="flex-1 min-w-0 bg-transparent text-sm font-mono font-bold text-on-surface outline-none"
                />
              </label>
              <label className="flex items-center gap-2 bg-surface-container-low rounded-lg px-3 py-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-on-surface-variant w-12 flex-shrink-0">End</span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label="End"
                  readOnly
                  value={formatTime(regionEnd)}
                  className="flex-1 min-w-0 bg-transparent text-sm font-mono font-bold text-on-surface outline-none"
                />
              </label>
            </div>

            <ControlDeck
              isPlaying={isPlaying}
              onLoopPlay={toggleLoopPlay}
              loopCount={loopCount}
              currentLoop={currentLoop}
              onLoopChange={setLoopCount}
              speed={speed}
              onSpeedChange={setSpeed}
              onReplaySegment={() => {
                waveformRef.current?.replaySegment();
                setIsPlaying(true);
              }}
              onResetRegion={() => waveformRef.current?.resetRegion()}
              onSetStart={() => waveformRef.current?.setStartMarker()}
              onSetEnd={() => waveformRef.current?.setEndMarker()}
              regionStart={formatTime(regionStart)}
              regionEnd={formatTime(regionEnd)}
            />
            <p className="text-[11px] text-on-surface-variant text-center">
              Set A and Set B mark the phrase. Repeat plays it again. Speed only changes how fast it plays.
            </p>
          </div>
        </section>

        <div className="max-w-3xl mx-auto px-gutter pb-16 space-y-10">
          <section>
            <h2 className="text-2xl font-semibold text-on-surface mb-3">Practice preset: one guitar phrase</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed mb-3">
              Use this practice looper on a phrase you already have the right to practice. There is no verified licensed guitar sample here, so this page does not play, draw, or measure one. The settings below are a checkable text example only. They are not a measured recording.
            </p>
            <ul className="text-sm text-on-surface-variant leading-relaxed list-disc pl-5 space-y-1">
              <li>Start 0:12</li>
              <li>End 0:20</li>
              <li>Repeat 8 times</li>
              <li>Speed 0.75 changes pitch</li>
            </ul>
            <p className="text-sm text-on-surface-variant leading-relaxed mt-3">
              On your own file, play to those points, press Set A and Set B, choose 5x or 10x as the closest repeat count, and select 0.75x. That is a written setting to check, not an observed result from a sample track.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-on-surface mb-3">How to set start and end</h2>
            <ol className="text-sm text-on-surface-variant leading-relaxed list-decimal pl-5 space-y-2">
              <li>Upload the audio you want to practice. The start and end fields stay visible before and after the file loads.</li>
              <li>Press play and listen for the first note of the phrase. Press Set A, or the A key, to mark the start.</li>
              <li>Continue to the last note and press Set B, or the B key, to mark the end.</li>
              <li>If the first note is clipped, set the start a little earlier. If the last note is cut, set the end a little later. Press R to clear both markers.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-on-surface mb-3">Speed change also changes pitch</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              The speed control only changes playback speed. Choosing 0.75x plays the phrase slower, and the pitch changes with that slower playback. This tool does not promise a separate pitch shift, and it cannot slow down audio without changing pitch. If you need the original key, keep speed at 1x.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-on-surface mb-3">How this differs from an export-only looper</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              An export-only looper makes you cut a file, save it, and open that clip before you can hear the repeat. This page loops in the player: you set start and end, press play, and the same phrase repeats while you practice. Nothing is exported, and the file stays in the browser.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-on-surface mb-3">After practice: language shadowing or a YouTube loop</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <a href="/language-learning" className="p-4 bg-surface border border-outline-variant rounded-xl flex items-start gap-3 hover:border-primary transition-colors">
                <Languages className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <span className="block font-medium text-on-surface mb-1">Language repeat</span>
                  <span className="block text-sm text-on-surface-variant">Loop one spoken sentence for shadowing or dictation on the language learning page.</span>
                </span>
              </a>
              <a href="/youtube" className="p-4 bg-surface border border-outline-variant rounded-xl flex items-start gap-3 hover:border-primary transition-colors">
                <Youtube className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                <span>
                  <span className="block font-medium text-on-surface mb-1">YouTube loop</span>
                  <span className="block text-sm text-on-surface-variant">Paste a lesson link and loop a section when the phrase lives on YouTube instead of a local file.</span>
                </span>
              </a>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed mt-3">
              To loop guitar solo material from a video lesson, open the YouTube loop. For speech, use the language repeat page. Both keep their own start and end controls.
            </p>
          </section>

          <section id="faq">
            <h2 className="text-2xl font-semibold text-on-surface mb-4">FAQ</h2>
            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <div key={faq.q} className="border border-outline-variant rounded-xl">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="w-full text-left px-4 py-3 font-medium text-on-surface"
                    aria-expanded={openFaq === index}
                  >
                    {faq.q}
                  </button>
                  {openFaq === index && (
                    <p className="px-4 pb-4 text-sm text-on-surface-variant leading-relaxed">{faq.a}</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="bg-surface-container-low border border-outline-variant rounded-xl p-6 text-center">
            <h2 className="text-xl font-semibold text-on-surface mb-2">Back to the practice looper</h2>
            <p className="text-sm text-on-surface-variant mb-4">Upload your own phrase, set start and end, and repeat it.</p>
            <a href="#tool" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-medium">
              <Music className="w-4 h-4" />
              Back to the tool
            </a>
          </section>
        </div>
      </main>

      <footer className="bg-surface border-t border-outline-variant">
        <div className="max-w-container-max mx-auto px-gutter py-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Headphones className="w-5 h-5 text-primary" />
              <span className="font-semibold text-on-surface">Online Repeater</span>
              <span className="text-sm text-on-surface-variant">© 2026</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              <a href="/video" className="text-sm text-on-surface-variant hover:text-primary">Video Repeater</a>
              <a href="/youtube" className="text-sm text-on-surface-variant hover:text-primary">YouTube Looper</a>
              <a href="/language-learning" className="text-sm text-on-surface-variant hover:text-primary">Language Learning</a>
              <a href="/about" className="text-sm text-on-surface-variant hover:text-primary">About</a>
              <a href="/privacy" className="text-sm text-on-surface-variant hover:text-primary">Privacy Policy</a>
              <a href="/contact" className="text-sm text-on-surface-variant hover:text-primary">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default MusicPractice;
