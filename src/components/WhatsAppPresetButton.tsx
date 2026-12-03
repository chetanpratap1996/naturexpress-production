'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  buildWhatsAppDeepLink,
  WHATSAPP_PRESETS,
  type WhatsAppPresetContext,
  type WhatsAppPresetId,
} from '@/lib/whatsappDeepLink';

interface WhatsAppPresetButtonProps {
  preset?: WhatsAppPresetId;
  phone?: string | null;
  context?: WhatsAppPresetContext;
  label?: string;
  showPresetMenu?: boolean;
  compact?: boolean;
  onBeforeOpen?: () => boolean | void;
}

const WhatsAppIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.08c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.83 2.03.9 2.18.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.74-.86.94-1.16.19-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
  </svg>
);

export default function WhatsAppPresetButton({
  preset = 'farmer_gps',
  phone,
  context = {},
  label,
  showPresetMenu = false,
  compact = false,
  onBeforeOpen,
}: WhatsAppPresetButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const openPreset = (presetId: WhatsAppPresetId) => {
    if (onBeforeOpen && onBeforeOpen() === false) return;
    const text = WHATSAPP_PRESETS[presetId].buildMessage(context);
    const url = buildWhatsAppDeepLink({ phone, text });
    window.open(url, '_blank', 'noopener,noreferrer');
    setMenuOpen(false);
  };

  if (!showPresetMenu) {
    const def = WHATSAPP_PRESETS[preset];
    return (
      <button
        type="button"
        onClick={() => openPreset(preset)}
        title={def.description}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: compact ? '5px 9px' : '9px 14px',
          borderRadius: compact ? 7 : 10,
          background: compact ? '#f0fdf4' : '#16a34a',
          border: compact ? '1px solid #bbf7d0' : 'none',
          color: compact ? '#15803d' : '#ffffff',
          fontSize: compact ? 11 : 13,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          fontFamily: 'inherit',
        }}
      >
        <WhatsAppIcon />
        <span>{label || def.label}</span>
      </button>
    );
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: compact ? '5px 10px' : '9px 14px',
          borderRadius: compact ? 7 : 10,
          background: '#16a34a',
          border: 'none',
          color: '#ffffff',
          fontSize: compact ? 11 : 13,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          fontFamily: 'inherit',
        }}
      >
        <WhatsAppIcon />
        <span>{label || 'WhatsApp 1-Tap'}</span>
        <span style={{ fontSize: 10, opacity: 0.85 }}>▾</span>
      </button>

      {menuOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 6px)',
            width: 270,
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            boxShadow: '0 10px 25px rgba(15, 23, 42, 0.14)',
            padding: 6,
            zIndex: 50,
          }}
        >
          <div style={{ padding: '6px 10px', fontSize: 10, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Free 1-Tap Preset Messages
          </div>
          {(Object.keys(WHATSAPP_PRESETS) as WhatsAppPresetId[]).map((id) => {
            const item = WHATSAPP_PRESETS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => openPreset(id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>{item.label}</div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{item.description}</div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
