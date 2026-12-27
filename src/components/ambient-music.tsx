"use client";

import { useEffect, useRef } from "react";

const TRACK_URL =
  "https://d2lwuy8qc234o3.cloudfront.net/1/clip/21439e70-b74e-4bad-81b4-c790f5936a08.m4a";

export function AmbientMusic() {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.5;

    const tryPlay = () => {
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
    };

    tryPlay();

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "touchstart",
    ];
    for (const event of events) {
      window.addEventListener(event, tryPlay, { passive: true });
    }

    return () => {
      for (const event of events) {
        window.removeEventListener(event, tryPlay);
      }
    };
  }, []);

  return (
    <audio
      ref={audioRef}
      src={TRACK_URL}
      loop
      autoPlay
      preload="auto"
      aria-hidden="true"
      className="hidden"
    />
  );
}
