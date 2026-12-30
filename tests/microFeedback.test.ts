import { describe, it, expect } from 'vitest';
import {
  isSoundEnabled,
  playErrorThud,
  playScanComplete,
  playSuccessChime,
  playTap,
  setSoundEnabled,
  triggerHaptic,
} from '../lib/microFeedback';

describe('microFeedback — safe SSR & non-throwing audio/haptic cues', () => {
  it('safely executes all feedback helpers without browser audio context', () => {
    expect(() => setSoundEnabled(true)).not.toThrow();
    expect(() => isSoundEnabled()).not.toThrow();
    expect(() => playTap()).not.toThrow();
    expect(() => playSuccessChime()).not.toThrow();
    expect(() => playScanComplete()).not.toThrow();
    expect(() => playErrorThud()).not.toThrow();
    expect(() => triggerHaptic(12)).not.toThrow();
  });
});
