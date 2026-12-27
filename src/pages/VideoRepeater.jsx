import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, CheckCircle, ClipboardPaste } from 'lucide-react';
import VideoPlayer from '../components/VideoPlayer';
import VideoTimeline from '../components/VideoTimeline';
import VideoControlDeck from '../components/VideoControlDeck';
import VideoSections from '../components/VideoSections';
import { trackEvent, trackVisit, EVENTS, FUNNEL_EVENTS, FUNNEL_ACTIONS, FUNNEL_RESULTS } from '../lib/analytics';

const ACCEPTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v'];

function isVideoFile(f) {
  return f && (f.type.startsWith('video/') || ACCEPTED_VIDEO_TYPES.includes(f.type));
}

function VideoRepeater() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopCount, setLoopCount] = useState(Infinity);
  const [speed, setSpeed] = useState(1.0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [regionStart, setRegionStart] = useState(0);
  const [regionEnd, setRegionEnd] = useState(0);
  const [dragActive, setDragActive] = useState(false);

  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);
  const toolUseTrackedRef = useRef(false);
  const toolResultTrackedRef = useRef(false);

  // Funnel step 1: visit (idempotent per session/path, same as before).
  useEffect(() => {
    trackVisit('/video');
  }, []);

  const handleFile = useCallback((selectedFile, source) => {
    if (selectedFile && isVideoFile(selectedFile)) {
      setFile(selectedFile);
      setIsPlaying(false);
      setCurrentTime(0);
      setRegionStart(0);
      setRegionEnd(0);
      trackEvent(source === 'drop' ? EVENTS.FILE_DROP : EVENTS.FILE_UPLOAD, { type: selectedFile.type });
      // Funnel step 2: tool use (recorded once, on first file load).
      if (!toolUseTrackedRef.current) {
        toolUseTrackedRef.current = true;
        trackEvent(FUNNEL_EVENTS.TOOL_USE, { action: FUNNEL_ACTIONS.AUDIO_UPLOAD });
      }
    }
  }, []);

  // Paste a video file from the clipboard (screen recordings, copied files).
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.kind === 'file') {
          const pasted = item.getAsFile();
          if (isVideoFile(pasted)) {
            e.preventDefault();
            handleFile(pasted);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleFile]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragIn = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setDragActive(true);
    }
  }, []);

  const handleDragOut = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    dragCounter.current = 0;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0], 'drop');
    }
  }, [handleFile]);

  const handleFileInput = useCallback((e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  }, [handleFile]);

  const handleChooseFile = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const toggleLoopPlay = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  const handleTimeUpdate = useCallback((time) => {
    setCurrentTime(time);
  }, []);

  const handleDurationChange = useCallback((dur) => {
    setDuration(dur);
    setRegionEnd(dur);
  }, []);

  // Funnel step 3: result (video loaded and playable, recorded once).
  const handlePlayerReady = useCallback(() => {
    if (!toolResultTrackedRef.current) {
      toolResultTrackedRef.current = true;
      trackEvent(FUNNEL_EVENTS.TOOL_RESULT, { result: FUNNEL_RESULTS.PLAYBACK_SUCCESS });
    }
  }, []);

  const handleSeek = useCallback((time) => {
    if (videoRef.current) {
      videoRef.current.seek(time);
    }
    setCurrentTime(time);
  }, []);

  const handleSetStart = useCallback(() => {
    const time = videoRef.current?.getCurrentTime() || currentTime;
    setRegionStart(Math.min(time, regionEnd - 0.5));
  }, [currentTime, regionEnd]);

  const handleSetEnd = useCallback(() => {
    const time = videoRef.current?.getCurrentTime() || currentTime;
    setRegionEnd(Math.max(time, regionStart + 0.5));
  }, [currentTime, regionStart]);

  const handleResetRegion = useCallback(() => {
    setRegionStart(0);
    setRegionEnd(duration);
  }, [duration]);

  const handleReplaySegment = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.seek(regionStart);
      setIsPlaying(true);
    }
  }, [regionStart]);

  const handleStepFrame = useCallback((direction) => {
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.stepFrame(direction);
    }
  }, []);

  const handleQuickLoop = useCallback((seconds) => {
    const end = videoRef.current?.getCurrentTime() || currentTime;
    const start = Math.max(0, end - seconds);
    setRegionStart(start);
    setRegionEnd(end);
    if (videoRef.current) {
      videoRef.current.seek(start);
    }
    setIsPlaying(true);
  }, [currentTime]);

  const handleLoopStartChange = useCallback((time) => {
    setRegionStart(time);
  }, []);

  const handleLoopEndChange = useCallback((time) => {
    setRegionEnd(time);
  }, []);

  const handleVideoEnded = useCallback(() => {
    setIsPlaying(false);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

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

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      {/* Top Navigation */}
      <header className="bg-surface sticky top-0 z-50 border-b border-outline-variant">
        <div className="flex justify-between items-center h-16 px-gutter max-w-max-width mx-auto">
          <div className="text-label-md font-headline-md font-bold text-on-surface">Online Repeater</div>
          <nav className="hidden md:flex items-center space-x-lg">
            <button
              onClick={() => navigate('/')}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
            >
              Audio Repeater
            </button>
            <button className="font-label-md text-label-md text-primary border-b-2 border-primary pb-1">
              Video Repeater
            </button>
            <button
              onClick={() => {
                const el = document.getElementById('faq');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
            >
              FAQ
            </button>
          </nav>
          <div className="flex items-center gap-md">
            <button className="font-label-md text-label-md text-on-surface-variant hover:bg-surface-container-low px-md py-sm rounded-lg transition-colors">
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-max-width mx-auto px-gutter py-xl">
        {/* First screen: the video repeater tool */}
        <section id="tool" aria-label="Video repeater tool">
          <div className="text-center mb-lg">
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-sm">Video Repeater</h1>
            <p className="max-w-2xl mx-auto font-body-lg text-body-lg text-on-surface-variant">
              Loop video sections instantly. Drop, paste or pick a video file, set the start and end time, and repeat that clip at any speed — right here, without uploading anything. Working with a YouTube link instead of a file? The <a href="/youtube" className="text-primary hover:underline">youtube repeater</a> loops any part of it online, and for sentence-by-sentence study the <a href="/language-learning" className="text-primary hover:underline">language learning repeater</a> adds subtitles, shadowing and dictation.
            </p>
          </div>

          {!file && (
            <div
              className={`relative border-2 border-dashed rounded-xl p-xl text-center transition-all cursor-pointer mb-xl ${
                dragActive
                  ? 'border-primary bg-primary-container/5'
                  : 'border-primary-container/30 bg-surface-container-lowest hover:border-primary-container/60'
              }`}
              onDragEnter={handleDragIn}
              onDragLeave={handleDragOut}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={handleChooseFile}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleChooseFile();
                }
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                className="hidden"
                onChange={handleFileInput}
              />
              <div className="flex flex-col items-center gap-md">
                <div className="w-16 h-16 rounded-full bg-primary-container/10 flex items-center justify-center">
                  <Video className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <p className="font-label-md text-label-md text-on-surface mb-xs">Add a video to loop</p>
                  <p className="text-body-md text-on-surface-variant">Drag and drop, click to browse, or paste a copied video file</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-sm text-label-sm text-on-surface-variant">
                  <span className="flex items-center gap-1"><ClipboardPaste className="w-3 h-3 text-primary" /> Paste</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-primary" /> MP4</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-primary" /> WebM</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-primary" /> MOV</span>
                  <span className="flex items-center gap-1"><CheckCircle className="w-3 h-3 text-primary" /> M4V</span>
                </div>
                <p className="text-label-sm text-on-surface-variant">Plays in your browser · Nothing is uploaded · Free</p>
              </div>
            </div>
          )}

          {file && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg md:p-xl shadow-sm mb-xl space-y-4">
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
                onSeek={handleSeek}
                onEnded={handleVideoEnded}
                onReady={() => { handleDurationChange(); handlePlayerReady(); }}
              />

              <VideoTimeline
                duration={duration}
                currentTime={currentTime}
                loopStart={regionStart}
                loopEnd={regionEnd}
                onLoopStartChange={handleLoopStartChange}
                onLoopEndChange={handleLoopEndChange}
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
            </div>
          )}
        </section>

        {/* Informational sections: start/end & speed, uses, YouTube comparison, FAQ */}
        <VideoSections />
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest border-t border-outline-variant">
        <div className="flex flex-col md:flex-row justify-between items-center py-lg px-gutter max-w-max-width mx-auto">
          <div className="flex flex-col gap-1 mb-md md:mb-0 text-center md:text-left">
            <span className="font-label-md font-bold text-on-surface">Online Repeater</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">© 2024 Online Repeater. Privacy-focused media tools.</span>
          </div>
          <nav className="flex gap-lg">
            <span className="font-label-sm text-label-sm text-on-surface-variant">Privacy Policy</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Terms of Service</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">Contact</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">About</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default VideoRepeater;
