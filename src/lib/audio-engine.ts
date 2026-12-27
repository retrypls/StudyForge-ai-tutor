"use client";

type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let audioContext: AudioContext | null = null;
let audioUnlocked = false;
let unlockListenersAttached = false;
const unlockCallbacks = new Set<() => void>();

export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioContext) return audioContext;

  const AudioCtor =
    window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!AudioCtor) return null;

  try {
    audioContext = new AudioCtor();
    audioContext.addEventListener?.("statechange", () => {
      if (audioContext?.state === "running") {
        audioUnlocked = true;
        notifyUnlocked();
      }
    });
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function playSilentBuffer(context: AudioContext) {
  try {
    const buffer = context.createBuffer(
      1,
      1,
      Math.max(8000, context.sampleRate || 44100),
    );
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0);
  } catch {
    // Older engines may reject a one-sample buffer; unlocking still proceeds.
  }
}

function notifyUnlocked() {
  for (const callback of [...unlockCallbacks]) {
    try {
      callback();
    } catch {
      // A broken subscriber must not stop the others.
    }
  }
}

/**
 * Newer iOS Safari exposes an AudioSession API. Declaring "playback" stops the
 * page's audio being silenced by the ringer switch, which matters because this
 * app's ambience and feedback are part of the experience.
 */
function preferPlaybackAudioSession() {
  if (typeof navigator === "undefined") return;
  const session = (
    navigator as Navigator & { audioSession?: { type?: string } }
  ).audioSession;
  if (!session) return;
  try {
    session.type = "playback";
  } catch {
    // Older Safari treats audioSession as read-only; ignore.
  }
}

/**
 * Must be called from inside a real user gesture (tap, click, key press).
 * iPhones and Android browsers keep the audio session locked until this
 * happens, so every first interaction retries it until playback starts.
 */
export function unlockAudioSession() {
  const context = getAudioContext();
  if (!context) return;

  preferPlaybackAudioSession();

  if (!audioUnlocked) {
    // The classic iOS unlock: start a silent buffer inside the gesture.
    playSilentBuffer(context);
  }

  if (context.state === "running") {
    audioUnlocked = true;
    notifyUnlocked();
    return;
  }

  try {
    const resumed = context.resume();
    if (resumed && typeof resumed.then === "function") {
      void resumed
        .then(() => {
          audioUnlocked = true;
          notifyUnlocked();
        })
        .catch(() => {});
    } else {
      audioUnlocked = true;
      notifyUnlocked();
    }
  } catch {
    // Wait for the next gesture and try again.
  }
}

/**
 * Registers unlock handlers once for the whole app. Capture phase is used so
 * selection handlers cannot stop propagation before the unlock runs.
 */
export function attachAudioUnlockListeners() {
  if (typeof document === "undefined" || unlockListenersAttached) return;
  unlockListenersAttached = true;

  const handler = () => unlockAudioSession();
  const events = [
    "pointerdown",
    "pointerup",
    "touchstart",
    "touchend",
    "click",
    "keydown",
  ] as const;

  for (const event of events) {
    document.addEventListener(event, handler, {
      passive: true,
      capture: true,
    });
  }
}

/**
 * Runs `callback` as soon as audio is unlocked. Returns an unsubscribe
 * function. If audio is already running, the callback runs immediately.
 */
export function onAudioUnlock(callback: () => void): () => void {
  const context = getAudioContext();
  if (context?.state === "running") {
    callback();
  }
  unlockCallbacks.add(callback);
  return () => {
    unlockCallbacks.delete(callback);
  };
}

export function isAudioUnlocked(): boolean {
  return audioUnlocked && audioContext?.state === "running";
}

export function playTick() {
  const context = getAudioContext();
  if (!context) return;

  if (context.state !== "running") {
    unlockAudioSession();
  }

  try {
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
