import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getYouTubePlayerErrorMessage,
  getYouTubeVideoId,
  loadYouTubeIframeApi,
} from '../lib/youtubePlayer';
import { evaluateCuePause } from '../lib/languagePractice';

const POLL_INTERVAL_MS = 200;
const LOOP_END_TOLERANCE_SECONDS = 0.08;
const YOUTUBE_PLAYER_STATE_PLAYING = 1;

function getValidLoopBounds(start, end) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const loopStart = Math.max(0, start);
  if (end - loopStart < 0.2) return null;
  return { start: loopStart, end };
}

/**
 * Official YouTube IFrame player with sentence seeking, A/B looping, and
 * optional pause at the end of the current subtitle cue.
 *
 * `source` may be a YouTube URL or an 11-character video id. The component
 * never downloads media. `onReady(player)` and `onError(message)` let the
 * surrounding practice UI coordinate with it without owning the player.
 */
function YouTubeSentencePlayer({
  source,
  loopStart = 0,
  loopEnd = 0,
  loopEnabled = true,
  playbackRate = 1,
  pauseAtCueEnd = false,
  cueStart = 0,
  cueEnd = 0,
  cueHold = false,
  playGeneration = 0,
  onCueEnd,
  onReady,
  onError,
  className = '',
}) {
  const videoId = useMemo(() => getYouTubeVideoId(source), [source]);
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const boundsRef = useRef({ loopStart, loopEnd, loopEnabled });
  const pauseAtCueEndRef = useRef(pauseAtCueEnd);
  const cueStartRef = useRef(cueStart);
  const cueEndRef = useRef(cueEnd);
  const cueHoldRef = useRef(cueHold);
  const onCueEndRef = useRef(onCueEnd);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const cuePauseMemoryRef = useRef({ seenInsideCue: false, alreadyHeld: false, cueKey: '' });
  const appliedPlayGenerationRef = useRef(playGeneration);
  const suppressSeekRef = useRef(false);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');

  boundsRef.current = { loopStart, loopEnd, loopEnabled };
  pauseAtCueEndRef.current = pauseAtCueEnd;
  cueStartRef.current = cueStart;
  cueEndRef.current = cueEnd;
  cueHoldRef.current = cueHold;
  onCueEndRef.current = onCueEnd;
  onReadyRef.current = onReady;
  onErrorRef.current = onError;
  if (appliedPlayGenerationRef.current !== playGeneration) {
    appliedPlayGenerationRef.current = playGeneration;
    cuePauseMemoryRef.current = {
      seenInsideCue: false,
      alreadyHeld: false,
      cueKey: cuePauseMemoryRef.current.cueKey,
    };
  }

  useEffect(() => {
    if (!videoId) {
      setStatus('error');
      setErrorMessage('Enter a valid YouTube link or an 11-character video ID.');
      return undefined;
    }

    let cancelled = false;
    let player = null;
    readyRef.current = false;
    setStatus('loading');
    setErrorMessage('');

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) return;

        player = new YT.Player(containerRef.current, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              readyRef.current = true;
              setStatus('ready');
              const start = Math.max(0, Number(boundsRef.current.loopStart) || 0);
              event.target.seekTo(start, true);
              if (Number.isFinite(playbackRate) && playbackRate > 0) {
                event.target.setPlaybackRate(playbackRate);
              }
              event.target.playVideo();
              onReadyRef.current?.(event.target);
            },
            onError: (event) => {
              if (cancelled) return;
              const message = getYouTubePlayerErrorMessage(event.data);
              readyRef.current = false;
              setStatus('error');
              setErrorMessage(message);
              onErrorRef.current?.(message);
            },
          },
        });
        playerRef.current = player;
      })
      .catch((error) => {
        if (cancelled) return;
        readyRef.current = false;
        setStatus('error');
        setErrorMessage(error.message || 'The YouTube player could not be loaded.');
        onErrorRef.current?.(error.message || 'The YouTube player could not be loaded.');
      });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (playerRef.current === player) playerRef.current = null;
      if (player) {
        try {
          player.destroy();
        } catch {
          // The iframe may already have been removed by the browser.
        }
      }
    };
  }, [videoId]);

  // A/B marker and speed changes take effect on the existing player without
  // reloading the iframe. A cue-end pause sets suppressSeekRef so this effect
  // does not jump back to the sentence start while waiting for the next play.
  useEffect(() => {
    const player = playerRef.current;
    if (!readyRef.current || !player) return;

    if (suppressSeekRef.current && !loopEnabled) {
      suppressSeekRef.current = false;
      try {
        if (Number.isFinite(playbackRate) && playbackRate > 0) {
          player.setPlaybackRate(playbackRate);
        }
      } catch {
        // The source effect will surface player/API failures through onError.
      }
      return;
    }
    suppressSeekRef.current = false;

    try {
      player.seekTo(Math.max(0, Number(loopStart) || 0), true);
      if (Number.isFinite(playbackRate) && playbackRate > 0) {
        player.setPlaybackRate(playbackRate);
      }
      if (loopEnabled) player.playVideo();
    } catch {
      // The source effect will surface player/API failures through onError.
    }
  }, [videoId, loopStart, loopEnd, loopEnabled, playbackRate]);

  // YouTube does not provide an exact segment-end event, so poll only while
  // this player is mounted. The interval is always cleared on cleanup.
  // Per-sentence pause stops at the subtitle cue and does not loop back.
  useEffect(() => {
    if (!videoId) return undefined;

    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!readyRef.current || !player) return;

      if (pauseAtCueEndRef.current) {
        const start = Number(cueStartRef.current) || 0;
        const end = Number(cueEndRef.current) || 0;
        const cueKey = `${start}:${end}`;
        const memory = cuePauseMemoryRef.current;
        if (memory.cueKey !== cueKey) {
          memory.cueKey = cueKey;
          memory.seenInsideCue = false;
          memory.alreadyHeld = false;
        }
        try {
          if (memory.alreadyHeld || cueHoldRef.current) {
            if (player.getPlayerState?.() === YOUTUBE_PLAYER_STATE_PLAYING) {
              player.pauseVideo();
            }
            return;
          }
          const currentTime = player.getCurrentTime();
          const decision = evaluateCuePause({
            enabled: true,
            currentTime,
            cueStart: start,
            cueEnd: end,
            seenInsideCue: memory.seenInsideCue,
            alreadyHeld: memory.alreadyHeld,
          });
          memory.seenInsideCue = decision.seenInsideCue;
          memory.alreadyHeld = decision.alreadyHeld;
          if (decision.action === 'pause') {
            suppressSeekRef.current = true;
            player.pauseVideo();
            onCueEndRef.current?.();
          }
        } catch {
          // Ignore a transient call while the iframe is being replaced.
        }
        return;
      }

      cuePauseMemoryRef.current = { seenInsideCue: false, alreadyHeld: false, cueKey: '' };
      const { loopStart: start, loopEnd: end, loopEnabled: enabled } = boundsRef.current;
      const bounds = getValidLoopBounds(start, end);
      if (!enabled || !bounds) return;

      try {
        const currentTime = player.getCurrentTime();
        if (currentTime >= bounds.end - LOOP_END_TOLERANCE_SECONDS) {
          player.seekTo(bounds.start, true);
          player.playVideo();
        }
      } catch {
        // Ignore a transient call while the iframe is being replaced.
      }
    }, POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [videoId]);

  const hasError = !videoId || status === 'error';

  return (
    <div
      className={className}
      data-player-status={hasError ? 'error' : status}
      data-pause-at-cue-end={pauseAtCueEnd ? 'true' : 'false'}
    >
      {hasError ? (
        <div
          className="aspect-video w-full rounded-xl border border-error/40 bg-surface-container-low p-lg flex flex-col justify-center"
          role="alert"
        >
          <p className="font-label-md text-label-md text-error mb-xs">YouTube player unavailable</p>
          <p className="text-body-sm text-on-surface-variant">
            {videoId
              ? errorMessage
              : 'Enter a valid YouTube link or an 11-character video ID.'}
          </p>
          <p className="mt-sm text-label-sm text-on-surface-variant">
            You can still practice with a local video upload or set the loop points manually with A/B.
          </p>
        </div>
      ) : (
        <>
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-black [&>iframe]:h-full [&>iframe]:w-full">
            <div ref={containerRef} className="h-full w-full" />
          </div>
          <div className="mt-xs flex items-center gap-2 text-label-sm text-on-surface-variant" aria-live="polite">
            <span
              className={`inline-block h-2 w-2 rounded-full ${
                status === 'ready' ? 'bg-primary' : 'bg-outline animate-pulse'
              }`}
            />
            {status === 'ready' ? 'YouTube player ready' : 'Loading YouTube player…'}
          </div>
        </>
      )}
    </div>
  );
}

export default YouTubeSentencePlayer;
