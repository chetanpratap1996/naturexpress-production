'use client';

import React, { useEffect, useState } from 'react';
import { SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react';
import { isSoundEnabled, playTap, setSoundEnabled } from '@/lib/microFeedback';

export function SoundToggleButton() {
  const [enabled, setEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setEnabled(isSoundEnabled());
  }, []);

  if (!mounted) return null;

  const toggle = () => {
    const next = !enabled;
    setSoundEnabled(next);
    setEnabled(next);
    if (next) playTap();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={enabled ? 'Mute interface sounds' : 'Enable subtle interface sounds'}
      title={enabled ? 'Sound feedback ON (click to mute)' : 'Sound feedback OFF (click to enable)'}
      className="nx-btn-press"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        height: 32,
        borderRadius: 8,
        border: '1px solid #d4e6dc',
        background: enabled ? '#eaf2ee' : '#f8fafc',
        color: enabled ? '#0f4c3a' : '#64748b',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      {enabled ? <SpeakerHigh size={15} weight="duotone" /> : <SpeakerSlash size={15} weight="duotone" />}
    </button>
  );
}
