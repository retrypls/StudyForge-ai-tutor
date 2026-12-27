"use client";

import { useEffect } from "react";
import {
  attachAudioUnlockListeners,
  getAudioContext,
  onAudioUnlock,
} from "@/lib/audio-engine";

const TRACK_URL = "/audio/ambient.wav";
const TRACK_VOLUME = 0.45;

function decodeAudio(
  context: AudioContext,
  data: ArrayBuffer,
): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (buffer: AudioBuffer) => {
      if (settled) return;
      settled = true;
      resolve(buffer);
    };
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };

    try {
      // Callback arguments keep older iOS Safari versions happy; newer
      // browsers also return a promise which we resolve through `done`.
      const maybePromise = context.decodeAudioData(data, done, fail);
      if (maybePromise && typeof maybePromise.then === "function") {
        void maybePromise.then(done).catch(fail);
      }
    } catch (error) {
      fail(error);
    }
  });
}

export function AmbientMusic() {
  useEffect(() => {
    const context = getAudioContext();
    if (!context || typeof fetch !== "function") return;

    attachAudioUnlockListeners();

    let cancelled = false;
    let buffer: AudioBuffer | null = null;
    let source: AudioBufferSourceNode | null = null;
    let gain: GainNode | null = null;
    let loadStarted = false;

    const start = () => {
      if (cancelled || !buffer || source || context.state !== "running") return;
      try {
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        gain = context.createGain();
        gain.gain.value = TRACK_VOLUME;
        source.connect(gain);
        gain.connect(context.destination);
        source.start(0);
      } catch {
        source = null;
        gain = null;
      }
    };

    const load = async () => {
      if (loadStarted) return;
      loadStarted = true;
      try {
        const response = await fetch(TRACK_URL, { cache: "force-cache" });
        if (!response.ok) return;
        const data = await response.arrayBuffer();
        const decoded = await decodeAudio(context, data);
        if (cancelled) return;
        buffer = decoded;
        start();
      } catch {
        // Music is optional; a decode or network failure stays silent.
      }
    };

    const unsubscribe = onAudioUnlock(() => {
      start();
      // Only download the 4 MB track after the first real interaction so
      // mobile users are not charged for data they may never hear.
      void load();
    });
    start();

    return () => {
      cancelled = true;
      unsubscribe();
      if (source) {
        try {
          source.stop();
        } catch {
          // Already stopped.
        }
        source.disconnect();
      }
      gain?.disconnect();
      source = null;
      gain = null;
    };
  }, []);

  return null;
}
