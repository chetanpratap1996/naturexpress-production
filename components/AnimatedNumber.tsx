'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  value: number;
  duration?: number;       // ms, default 800
  decimals?: number;       // decimal places, default 0
  prefix?: string;         // e.g. '₹'
  suffix?: string;         // e.g. '%' or ' ha'
  style?: React.CSSProperties;
  className?: string;
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export default function AnimatedNumber({
  value,
  duration = 800,
  decimals = 0,
  prefix = '',
  suffix = '',
  style,
  className,
}: Props) {
  const [display, setDisplay] = useState(0);
  const rafRef  = useRef<number>(0);
  const startTs = useRef<number>(0);
  const startVal = useRef<number>(0);

  useEffect(() => {
    // Respect user preference — skip animation entirely
    if (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }

    const from = display;
    startVal.current = from;
    startTs.current  = 0;

    function step(ts: number) {
      if (!startTs.current) startTs.current = ts;
      const elapsed  = ts - startTs.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = easeOut(progress);
      const current  = from + (value - from) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    }

    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  const formatted = decimals > 0
    ? display.toFixed(decimals)
    : Math.round(display).toLocaleString('en-IN');

  return (
    <span style={style} className={className}>
      {prefix}{formatted}{suffix}
    </span>
  );
}
