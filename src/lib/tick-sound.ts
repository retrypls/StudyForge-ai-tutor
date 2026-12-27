"use client";

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;

  const AudioCtor =
    window.AudioContext ??
    (
      window as unknown as {
        webkitAudioContext?: typeof AudioContext;
      }
    ).webkitAudioContext;
  if (!AudioCtor) return null;

  try {
    audioContext = new AudioCtor();
    return audioContext;
  } catch {
    return null;
  }
}

export function playTick() {
  const context = getAudioContext();
  if (!context) return;

  try {
    if (context.state !== "running") {
      void context.resume().catch(() => {});
    }

    const now = context.currentTime;
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.14, now + 0.003);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    master.connect(context.destination);

    const body = context.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(1350, now);
    body.frequency.exponentialRampToValueAtTime(900, now + 0.055);
    body.connect(master);

    const sparkle = context.createOscillator();
    sparkle.type = "sine";
    sparkle.frequency.setValueAtTime(2100, now);
    sparkle.frequency.exponentialRampToValueAtTime(1500, now + 0.035);

    const sparkleGain = context.createGain();
    sparkleGain.gain.setValueAtTime(0.35, now);
    sparkleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    sparkle.connect(sparkleGain);
    sparkleGain.connect(master);

    body.start(now);
    sparkle.start(now);
    body.stop(now + 0.1);
    sparkle.stop(now + 0.06);

    body.onended = () => {
      master.disconnect();
    };
  } catch {
    // Audio feedback is best-effort; never interrupt a selection.
  }
}
