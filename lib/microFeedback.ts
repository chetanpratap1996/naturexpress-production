/**
 * lib/microFeedback.ts
 * Enterprise-grade, zero-asset Web Audio API micro-sounds & mobile haptic cues.
 * Inspired by Linear, Stripe, and Apple Pay: ultra-subtle, instant (<1ms),
 * muted-toggleable, persisted in localStorage, and completely silent when
 * blocked by browser policies or SSR.
 */

const STORAGE_KEY = 'nx_sound_enabled_v1';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx) {
      sharedCtx = new Ctx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // Enabled by default for crisp subtle feedback; user can mute anytime in 1 tap
    return saved === null ? true : saved === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore private-mode quota issues
  }
}

function playTone(
  freq: number,
  durationMs: number,
  options: { type?: OscillatorType; gain?: number; delayMs?: number; endFreq?: number } = {}
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const start = ctx.currentTime + (options.delayMs ?? 0) / 1000;
    const duration = durationMs / 1000;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (options.endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, options.endFreq), start + duration);
    }

    const peak = options.gain ?? 0.045; // intentionally soft, never harsh
    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Never break UI interactions due to audio restrictions
  }
}

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported devices
  }
}

/** Ultra-soft tactile click (buttons, mic start, toggles) */
export function playTap(): void {
  playTone(520, 40, { type: 'sine', gain: 0.028, endFreq: 380 });
  triggerHaptic(10);
}

/** Warm two-note success chime (link copied, plot added, saved) */
export function playSuccessChime(): void {
  playTone(523.25, 130, { type: 'sine', gain: 0.042 }); // C5
  playTone(783.99, 210, { type: 'sine', gain: 0.048, delayMs: 85 }); // G5
  triggerHaptic([12, 35, 18]);
}

/** Ascending 3-note verification chord (OCR scan complete, farm submitted) */
export function playScanComplete(): void {
  playTone(659.25, 130, { type: 'triangle', gain: 0.032 }); // E5
  playTone(830.61, 130, { type: 'triangle', gain: 0.034, delayMs: 70 }); // G#5
  playTone(987.77, 240, { type: 'sine', gain: 0.045, delayMs: 140 }); // B5
  triggerHaptic([14, 30, 22]);
}

/** Soft muted error thud (invalid form / failed action) */
export function playErrorThud(): void {
  playTone(180, 120, { type: 'triangle', gain: 0.04, endFreq: 120 });
  triggerHaptic([24, 40, 24]);
}
