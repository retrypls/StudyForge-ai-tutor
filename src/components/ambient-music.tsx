"use client";

import { useEffect, useRef } from "react";

const TRACK_URL = "/audio/ambient.wav";

const UNLOCK_EVENTS = [
  "pointerdown",
  "pointerup",
  "mousedown",
  "touchstart",
  "touchend",
  "click",
  "keydown",
] as const;

export function AmbientMusic() {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.5;
    let disposed = false;

    const tryPlay = () => {
      if (disposed) return;
      try {
        const promise = audio.play();
        if (promise) void promise.catch(() => {});
      } catch {
        // Some mobile browsers throw synchronously when playback is blocked.
      }
    };

    const onReady = () => tryPlay();

    for (const event of UNLOCK_EVENTS) {
      document.addEventListener(event, tryPlay, {
        passive: true,
        capture: true,
      });
    }
    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("focus", tryPlay);
    window.addEventListener("pageshow", tryPlay);
    audio.addEventListener("loadeddata", onReady);
    audio.addEventListener("canplay", onReady);

    tryPlay();
    const timers = [
      window.setTimeout(tryPlay, 400),
      window.setTimeout(tryPlay, 1500),
    ];

    return () => {
      disposed = true;
      for (const timer of timers) window.clearTimeout(timer);
      for (const event of UNLOCK_EVENTS) {
        document.removeEventListener(event, tryPlay, { capture: true });
      }
      document.removeEventListener("visibilitychange", tryPlay);
      window.removeEventListener("focus", tryPlay);
      window.removeEventListener("pageshow", tryPlay);
      audio.removeEventListener("loadeddata", onReady);
      audio.removeEventListener("canplay", onReady);
    };
  }, []);

  return (
    <audio
      ref={audioRef}
      src={TRACK_URL}
      loop
      autoPlay
      preload="auto"
      playsInline
      aria-hidden="true"
      tabIndex={-1}
      style={{
        position: "fixed",
        left: 0,
        bottom: 0,
        width: 1,
        height: 1,
        opacity: 0,
        pointerEvents: "none",
      }}
    />
  );
}
