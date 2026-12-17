import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getYouTubePlayerErrorMessage,
  getYouTubeVideoId,
  loadYouTubeIframeApi,
} from '../lib/youtubePlayer';

const POLL_INTERVAL_MS = 200;
const LOOP_END_TOLERANCE_SECONDS = 0.08;

function getValidLoopBounds(start, end) {
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const loopStart = Math.max(0, start);
  if (end - loopStart < 0.2) return null;
  return { start: loopStart, end };
}

/**
 * Official YouTube IFrame player with sentence seeking and A/B looping.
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
  onReady,
  onError,
  className = '',
}) {
  const videoId = useMemo(() => getYouTubeVideoId(source), [source]);
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const boundsRef = useRef({ loopStart, loopEnd, loopEnabled });
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');

  boundsRef.current = { loopStart, loopEnd, loopEnabled };
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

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
  // reloading the iframe.
  useEffect(() => {
    const player = playerRef.current;
    if (!readyRef.current || !player) return;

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
  useEffect(() => {
    if (!videoId) return undefined;

    const timer = window.setInterval(() => {
      const { loopStart: start, loopEnd: end, loopEnabled: enabled } = boundsRef.current;
      const bounds = getValidLoopBounds(start, end);
      const player = playerRef.current;
      if (!enabled || !bounds || !readyRef.current || !player) return;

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
    <div className={className} data-player-status={hasError ? 'error' : status}>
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
