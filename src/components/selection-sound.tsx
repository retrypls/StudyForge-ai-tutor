"use client";

import { useEffect } from "react";
import {
  attachAudioUnlockListeners,
  playTick,
  unlockAudioSession,
} from "@/lib/audio-engine";

const SELECTION_SELECTOR = [
  '[role="radio"]',
  '[role="option"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="menuitemradio"]',
  "[aria-pressed]",
].join(", ");

export function SelectionSound() {
  useEffect(() => {
    attachAudioUnlockListeners();

    let lastTick = 0;
    const trigger = () => {
      const now = Date.now();
      // pointerup, click and keydown can all fire for one selection on
      // mobile; keep it to a single tick.
      if (now - lastTick < 300) return;
      lastTick = now;
      unlockAudioSession();
      playTick();
    };

    const handleEvent = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(SELECTION_SELECTOR)) trigger();
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;
      handleEvent(event);
    };

    document.addEventListener("pointerup", handleEvent, true);
    document.addEventListener("click", handleEvent, true);
    document.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("pointerup", handleEvent, true);
      document.removeEventListener("click", handleEvent, true);
      document.removeEventListener("keydown", handleKey, true);
    };
  }, []);

  return null;
}
