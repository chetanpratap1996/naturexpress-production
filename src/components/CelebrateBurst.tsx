'use client';

import React, { useEffect, useState } from 'react';

const COLORS = ['#0f4c3a', '#16a34a', '#34d399', '#d97706', '#0ea5e9', '#10b981'];

interface Piece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  color: string;
  size: number;
  drift: number;
}

/**
 * Ultra-lightweight pure-CSS celebration burst for genuine EUDR milestones
 * (e.g., farm submitted via voice, plots imported, DDS ready).
 * Zero external deps, auto-cleans after 1.7s, respects prefers-reduced-motion.
 */
export function CelebrateBurst({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const generated: Piece[] = Array.from({ length: 24 }, (_, i) => ({
      id: i,
      left: 12 + Math.random() * 76,
      delay: Math.random() * 240,
      duration: 900 + Math.random() * 650,
      color: COLORS[i % COLORS.length],
      size: 5 + Math.random() * 5,
      drift: (Math.random() - 0.5) * 90,
    }));
    setPieces(generated);

    const timer = window.setTimeout(() => setPieces([]), 1800);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (pieces.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 150,
        overflow: 'hidden',
      }}
    >
      {pieces.map((p) => (
        <span
          key={p.id}
          style={{
            position: 'absolute',
            top: '22%',
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.4,
            borderRadius: 2,
            background: p.color,
            animation: `nx-confetti-fall ${p.duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${p.delay}ms forwards`,
            ['--nx-drift' as string]: `${p.drift}px`,
            opacity: 0,
          }}
        />
      ))}
    </div>
  );
}
