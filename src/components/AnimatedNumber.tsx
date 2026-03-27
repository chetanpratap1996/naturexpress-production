'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  value: number;
  duration?: number; // ms
  suffix?: string;
}

/**
 * Animates a numeric value from its previous state to the new `value`
 * using a cubic ease-out. Minimal — no dependencies.
 */
export default function AnimatedNumber({ value, duration = 750, suffix = '' }: Props) {
  const [display, setDisplay] = useState(value);
  const rafRef   = useRef<number | null>(null);
  const fromRef  = useRef(value);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const from = fromRef.current;
    startRef.current = null;

    function step(ts: number) {
      if (startRef.current === null) startRef.current = ts;
      const elapsed  = ts - startRef.current;
      const progress = Math.min(elapsed / duration, 1);
      // Cubic ease-out
      const eased    = 1 - Math.pow(1 - progress, 3);
      const current  = Math.round(from + (value - from) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = value;
        rafRef.current  = null;
      }
    }

    rafRef.current = requestAnimationFrame(step);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [value, duration]);

  return <>{display.toLocaleString('en-IN')}{suffix}</>;
}
