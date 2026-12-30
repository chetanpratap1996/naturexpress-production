'use client';

import { useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { useShell } from '@/lib/ShellContext';
import { useAttentionItems, type AttentionItem } from '@/lib/useAttentionItems';
import {
  X,
  Package,
  UploadSimple,
  FileText,
  MagnifyingGlass,
  Question,
  ArrowRight,
  CheckCircle,
  BellRinging,
} from '@phosphor-icons/react';

interface ContextualAction {
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ size?: number; weight?: 'duotone' | 'bold' }>;
}

const SEVERITY_STYLES: Record<
  AttentionItem['severity'],
  { bg: string; border: string; badgeBg: string; badgeText: string; text: string; label: string }
> = {
  danger: {
    bg: '#fef2f2',
    border: '#fecaca',
    badgeBg: '#dc2626',
    badgeText: '#ffffff',
    text: '#991b1b',
    label: 'High',
  },
  warning: {
    bg: '#fffbeb',
    border: '#fde68a',
    badgeBg: '#d97706',
    badgeText: '#ffffff',
    text: '#92400e',
    label: 'Action needed',
  },
  info: {
    bg: '#fafaf8',
    border: '#e5e4de',
    badgeBg: '#eaf2ee',
    badgeText: '#0f4c3a',
    text: '#141815',
    label: 'Review',
  },
};

export default function FloatingActionSystem() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useApp();
  const { inboxOpen, setInboxOpen } = useShell();
  const { items: attentionItems, urgentCount, totalCount } = useAttentionItems();

  useEffect(() => {
    if (!inboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setInboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inboxOpen, setInboxOpen]);

  useEffect(() => {
    if (!inboxOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [inboxOpen]);

  const contextualAction = useMemo<ContextualAction>(() => {
    if (pathname.startsWith('/shipments/list') || pathname === '/shipments') {
      return { label: 'Prepare Due Diligence (DDS)', description: 'Start a TRACES NT statement from a batch', href: '/dds/new', icon: FileText };
    }
    if (pathname.startsWith('/farmers')) {
      return { label: 'Add / Import Farms', description: 'Upload Excel/CSV, KML, or GeoJSON plots', href: '/shipments/import', icon: UploadSimple };
    }
    if (pathname.startsWith('/dds')) {
      return { label: 'Add / Import Farms', description: 'Upload Excel/CSV, KML, or GeoJSON plots', href: '/shipments/import', icon: UploadSimple };
    }
    return { label: 'New Shipment', description: 'Start an EU export batch dossier', href: '/shipments/new', icon: Package };
  }, [pathname]);

  if (!user || !inboxOpen) return null;

  const ActionIcon = contextualAction.icon;

  const go = (href: string) => {
    setInboxOpen(false);
    router.push(href);
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={() => setInboxOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(20, 24, 21, 0.36)',
          backdropFilter: 'blur(2px)',
          zIndex: 80,
        }}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Action Inbox"
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          bottom: 0,
          width: 'min(380px, 92vw)',
          background: '#ffffff',
          borderLeft: '1px solid #e5e4de',
          boxShadow: '-12px 0 40px rgba(20, 24, 21, 0.14)',
          zIndex: 85,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            flexShrink: 0,
            padding: 'calc(16px + env(safe-area-inset-top, 0px)) 16px 14px',
            borderBottom: '1px solid #e5e4de',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: urgentCount > 0 ? '#fef2f2' : '#eaf2ee',
                color: urgentCount > 0 ? '#dc2626' : '#0f4c3a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <BellRinging size={18} weight="duotone" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em' }}>
                Action Inbox
              </h2>
              <p style={{ margin: '1px 0 0', fontSize: 11.5, color: '#5c635e' }}>
                {totalCount > 0
                  ? `${totalCount} item${totalCount > 1 ? 's' : ''} requiring attention`
                  : 'No active compliance blockers'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInboxOpen(false)}
            aria-label="Close Action Inbox"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid #e5e4de',
              background: '#f4f3ee',
              color: '#37413b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} weight="bold" />
          </button>
        </div>

        {/* Live attention queue */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          <p
            style={{
              margin: '0 0 10px',
              fontSize: 10.5,
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: '#7a827c',
            }}
          >
            Live Queue
          </p>

          {attentionItems.length === 0 ? (
            <div
              style={{
                padding: '20px 16px',
                borderRadius: 12,
                background: '#f4f9f6',
                border: '1px solid #d4e8de',
                textAlign: 'center',
              }}
            >
              <CheckCircle size={28} weight="duotone" color="#0f4c3a" />
              <p style={{ margin: '8px 0 2px', fontSize: 13.5, fontWeight: 700, color: '#0f4c3a' }}>
                All clear right now
              </p>
              <p style={{ margin: 0, fontSize: 12, color: '#4a554e' }}>
                No pending deforestation alerts, empty batches, or draft DDS filings.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {attentionItems.map((item) => {
                const st = SEVERITY_STYLES[item.severity];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.href)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '12px 13px',
                      borderRadius: 11,
                      background: st.bg,
                      border: `1px solid ${st.border}`,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 600, color: '#5c635e' }}>{item.source}</span>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 700,
                          padding: '1.5px 6px',
                          borderRadius: 99,
                          background: st.badgeBg,
                          color: st.badgeText,
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: st.text, lineHeight: 1.3 }}>
                      {item.title}
                    </p>
                    <p style={{ margin: 0, fontSize: 12, color: '#4a554e', lineHeight: 1.35 }}>
                      {item.detail}
                    </p>
                    <span
                      style={{
                        marginTop: 2,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#0f4c3a',
                      }}
                    >
                      {item.actionLabel} <ArrowRight size={12} weight="bold" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Contextual next action */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #ecebe6' }}>
            <p
              style={{
                margin: '0 0 8px',
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                color: '#7a827c',
              }}
            >
              Quick Action
            </p>
            <button
              type="button"
              onClick={() => go(contextualAction.href)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                padding: '11px 12px',
                borderRadius: 10,
                background: '#eaf2ee',
                border: '1px solid #cce0d6',
                color: '#0f4c3a',
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'inherit',
              }}
            >
              <ActionIcon size={20} weight="duotone" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700 }}>{contextualAction.label}</p>
                <p style={{ margin: '1px 0 0', fontSize: 11, color: '#2b5e4c' }}>{contextualAction.description}</p>
              </div>
              <ArrowRight size={14} weight="bold" />
            </button>
          </div>
        </div>

        {/* Footer utilities */}
        <div
          style={{
            flexShrink: 0,
            borderTop: '1px solid #e5e4de',
            padding: '10px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
            background: '#fafaf8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setInboxOpen(false);
              window.dispatchEvent(new Event('nx:open-palette'));
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid #e5e4de',
              background: '#ffffff',
              color: '#37413b',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <MagnifyingGlass size={13} weight="bold" /> Quick Jump
          </button>
          <button
            type="button"
            onClick={() => go('/contact')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 10px',
              borderRadius: 8,
              border: '1px solid transparent',
              background: 'transparent',
              color: '#5c635e',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <Question size={14} weight="duotone" /> Help &amp; Support
          </button>
        </div>
      </aside>
    </>
  );
}
