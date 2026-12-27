'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  X,
  ShieldCheck,
  WarningCircle,
  Package,
  UploadSimple,
  FileText,
  MagnifyingGlass,
  Question,
  ArrowRight,
  CheckCircle,
  BellRinging,
} from '@phosphor-icons/react';

interface AttentionItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  severity: 'danger' | 'warning' | 'info';
}

interface ContextualAction {
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ size?: number; weight?: 'duotone' | 'bold' }>;
}

const SEVERITY_STYLES: Record<AttentionItem['severity'], { bg: string; border: string; dot: string; text: string }> = {
  danger:  { bg: '#fef2f2', border: '#fecaca', dot: '#dc2626', text: '#991b1b' },
  warning: { bg: '#fffbeb', border: '#fde68a', dot: '#d97706', text: '#92400e' },
  info:    { bg: '#f4f3ee', border: '#e5e4de', dot: '#0f4c3a', text: '#141815' },
};

export default function FloatingActionSystem() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, shipments, ddsSubmissions, satelliteResults } = useApp();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prevPath) => {
      const currentlyOpen = prevPath === pathname;
      const shouldOpen = typeof next === 'function' ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  };
  const [isInputFocused, setIsInputFocused] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Escape closes panel and restores focus to trigger
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpenPath(null);
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Avoid obstructing mobile virtual keyboard when editing form fields
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        if (window.innerWidth < 1024) setIsInputFocused(true);
      }
    };
    const onFocusOut = () => setIsInputFocused(false);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Real, live compliance attention items from AppContext (zero mock data, zero extra queries)
  const attentionItems = useMemo<AttentionItem[]>(() => {
    const list: AttentionItem[] = [];

    const flaggedPlots = (satelliteResults || []).filter((r) => r.deforestationDetected);
    if (flaggedPlots.length > 0) {
      list.push({
        id: 'sat-risk',
        title: `${flaggedPlots.length} deforestation alert${flaggedPlots.length > 1 ? 's' : ''}`,
        detail: 'Review flagged coordinates before filing DDS',
        href: '/farmers?status=risk',
        severity: 'danger',
      });
    }

    const emptyShipments = (shipments || []).filter((s) => (s.farmer_count ?? 0) === 0);
    if (emptyShipments.length > 0) {
      const first = emptyShipments[0];
      list.push({
        id: 'empty-shipments',
        title: emptyShipments.length === 1 ? `"${first.shipment_name}" needs farms` : `${emptyShipments.length} shipments missing farm plots`,
        detail: 'Import CSV, Excel, KML or GeoJSON plots',
        href: emptyShipments.length === 1 ? `/shipments/import?shipment=${first.id}` : '/shipments/list',
        severity: 'warning',
      });
    }

    const draftShipments = (shipments || []).filter((s) => s.status === 'draft' && (s.farmer_count ?? 0) > 0);
    if (draftShipments.length > 0) {
      const first = draftShipments[0];
      list.push({
        id: 'draft-shipments',
        title: `${draftShipments.length} draft shipment${draftShipments.length > 1 ? 's' : ''} ready for review`,
        detail: draftShipments.length === 1 ? first.shipment_name : 'Verify compliance score & create DDS',
        href: draftShipments.length === 1 ? `/shipments/${first.id}` : '/shipments/list',
        severity: 'info',
      });
    }

    const draftDds = (ddsSubmissions || []).filter((d) => String(d.status || '').toLowerCase() === 'draft');
    if (draftDds.length > 0) {
      list.push({
        id: 'draft-dds',
        title: `${draftDds.length} draft EU filing${draftDds.length > 1 ? 's' : ''} pending`,
        detail: 'Export TRACES NT XML or submit',
        href: '/dds',
        severity: 'info',
      });
    }

    return list;
  }, [shipments, ddsSubmissions, satelliteResults]);

  // Exactly ONE smart contextual action that does NOT duplicate the current page's primary header CTA
  const contextualAction = useMemo<ContextualAction>(() => {
    if (pathname.startsWith('/shipments/list') || pathname === '/shipments') {
      return { label: 'New EU Filing (DDS)', description: 'Start TRACES NT statement from a batch', href: '/dds/new', icon: FileText };
    }
    if (pathname.startsWith('/farmers')) {
      return { label: 'New EU Filing (DDS)', description: 'Generate customs filing from verified plots', href: '/dds/new', icon: FileText };
    }
    if (pathname.startsWith('/dds')) {
      return { label: 'Import Farms', description: 'Add CSV, Excel, KML or GeoJSON plots', href: '/shipments/import', icon: UploadSimple };
    }
    if (pathname.startsWith('/dashboard')) {
      return { label: 'New Shipment', description: 'Create an export batch dossier', href: '/shipments/new', icon: Package };
    }
    return { label: 'New Shipment', description: 'Start an EU export batch dossier', href: '/shipments/new', icon: Package };
  }, [pathname]);

  const urgentCount = useMemo(
    () => attentionItems.filter((i) => i.severity === 'danger' || i.severity === 'warning').length,
    [attentionItems]
  );

  // Hide when unauthenticated, on field-capture PWA, or while mobile keyboard is active
  if (!user) return null;
  if (pathname.startsWith('/field-capture')) return null;
  if (isInputFocused && !open) return null;

  const go = (href: string) => {
    setOpenPath(null);
    router.push(href);
  };

  const ActionIcon = contextualAction.icon;
  const hasUrgent = urgentCount > 0;
  const badgeCount = attentionItems.length;

  return (
    <div data-nx-fab="true">
      {open && (
        <div
          aria-hidden="true"
          onClick={() => setOpenPath(null)}
          className="nx-fab-backdrop"
        />
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compliance Action Center"
          className="nx-fab-panel nx-scale-in"
        >
          <div className="nx-fab-handle-wrap" aria-hidden="true">
            <div className="nx-fab-handle" />
          </div>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px 10px', borderBottom: '1px solid #f2f1ec' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                width: 28, height: 28, borderRadius: 8,
                background: hasUrgent ? '#fffbeb' : '#eaf2ee',
                color: hasUrgent ? '#b45309' : '#0f4c3a',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {hasUrgent ? <WarningCircle size={16} weight="duotone" /> : <ShieldCheck size={16} weight="duotone" />}
              </span>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#141815', lineHeight: 1.2 }}>Action Center</p>
                <p style={{ margin: 0, fontSize: 11, color: '#7a827c', lineHeight: 1.2 }}>
                  {badgeCount > 0 ? `${badgeCount} open compliance item${badgeCount > 1 ? 's' : ''}` : 'No open exceptions'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenPath(null)}
              aria-label="Close action center"
              style={{
                width: 30, height: 30, borderRadius: 8,
                background: '#f4f3ee', border: '1px solid #e5e4de',
                color: '#5c635e', display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={14} weight="bold" />
            </button>
          </div>

          {/* Live Attention Queue */}
          <div style={{ padding: '10px 10px 8px' }}>
            <p style={{ margin: '0 0 6px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#7a827c' }}>
              Needs Attention
            </p>
            {attentionItems.length === 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '12px', borderRadius: 10, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <CheckCircle size={18} weight="duotone" color="#15803d" />
                <div>
                  <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: '#15803d' }}>All clear</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#166534' }}>No flagged plots or blocked shipments.</p>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {attentionItems.map((item) => {
                  const st = SEVERITY_STYLES[item.severity];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => go(item.href)}
                      className="nx-fab-queue-item"
                      style={{ background: st.bg, borderColor: st.border }}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: st.dot, flexShrink: 0, marginTop: 4 }} />
                      <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: st.text, lineHeight: 1.25 }}>
                          {item.title}
                        </span>
                        <span style={{ display: 'block', fontSize: 11, color: '#5c635e', lineHeight: 1.25, marginTop: 1 }}>
                          {item.detail}
                        </span>
                      </span>
                      <ArrowRight size={13} weight="bold" color={st.text} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Single contextual next step (never duplicating the current page header CTA) */}
          <div style={{ borderTop: '1px solid #f2f1ec', padding: '10px' }}>
            <p style={{ margin: '0 0 6px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#7a827c' }}>
              Next Step
            </p>
            <button
              type="button"
              onClick={() => go(contextualAction.href)}
              className="nx-fab-item"
              style={{ background: '#eaf2ee', borderColor: '#cce0d6' }}
            >
              <span style={{ width: 32, height: 32, borderRadius: 8, background: '#0f4c3a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ActionIcon size={16} weight="duotone" />
              </span>
              <span style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#0f4c3a', lineHeight: 1.2 }}>
                  {contextualAction.label}
                </span>
                <span style={{ display: 'block', fontSize: 11, color: '#37413b', lineHeight: 1.25, marginTop: 1 }}>
                  {contextualAction.description}
                </span>
              </span>
              <ArrowRight size={14} weight="bold" color="#0f4c3a" />
            </button>
          </div>

          {/* Minimal utility bar */}
          <div style={{ borderTop: '1px solid #f2f1ec', padding: '8px 10px 10px', display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                setOpenPath(null);
                window.dispatchEvent(new Event('nx:open-palette'));
              }}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e4de',
                background: '#fafaf8', color: '#37413b', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}
            >
              <MagnifyingGlass size={14} weight="bold" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={() => go('/contact')}
              style={{
                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                padding: '8px 10px', borderRadius: 8, border: '1px solid #e5e4de',
                background: '#fafaf8', color: '#37413b', fontSize: 12, fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Question size={14} weight="duotone" />
              <span>Support</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          open
            ? 'Close compliance action center'
            : badgeCount > 0
              ? `Open compliance action center (${badgeCount} items)`
              : 'Open compliance action center'
        }
        className={`nx-fab-trigger ${open ? 'nx-fab-trigger-open' : ''}`}
      >
        <span style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {open ? (
            <X size={19} weight="bold" />
          ) : badgeCount > 0 ? (
            <BellRinging size={19} weight="duotone" />
          ) : (
            <ShieldCheck size={19} weight="duotone" />
          )}
          {!open && badgeCount > 0 && (
            <span className={`nx-fab-badge ${hasUrgent ? 'nx-fab-badge-urgent' : ''}`}>
              {badgeCount > 9 ? '9+' : badgeCount}
            </span>
          )}
        </span>
        <span className="nx-fab-label">
          {open ? 'Close' : badgeCount > 0 ? `${badgeCount} Open` : 'Action Center'}
        </span>
      </button>

      <style>{`
        .nx-fab-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(20, 24, 21, 0.22);
          backdrop-filter: blur(1.5px);
          z-index: 44;
        }
        .nx-fab-trigger {
          position: fixed;
          bottom: 24px;
          right: 24px;
          z-index: 46;
          height: 46px;
          padding: 0 16px 0 14px;
          border-radius: 13px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: #0f4c3a;
          color: #ffffff;
          display: inline-flex;
          align-items: center;
          gap: 9px;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: -0.01em;
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(15, 76, 58, 0.28), 0 2px 6px rgba(20, 24, 21, 0.12);
          transition: transform 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
        }
        .nx-fab-trigger:hover {
          background: #0b3b2d;
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(15, 76, 58, 0.34), 0 4px 10px rgba(20, 24, 21, 0.14);
        }
        .nx-fab-trigger-open {
          background: #141815;
          box-shadow: 0 10px 26px rgba(20, 24, 21, 0.32);
        }
        .nx-fab-badge {
          position: absolute;
          top: -7px;
          right: -7px;
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          border-radius: 99px;
          background: #ffffff;
          color: #0f4c3a;
          font-size: 10px;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #0f4c3a;
          font-variant-numeric: tabular-nums;
          line-height: 1;
        }
        .nx-fab-badge-urgent {
          background: #d97706;
          color: #ffffff;
          border-color: #0f4c3a;
        }
        .nx-fab-panel {
          position: fixed;
          bottom: 82px;
          right: 24px;
          width: 316px;
          max-height: calc(100dvh - 120px);
          overflow-y: auto;
          background: #ffffff;
          border: 1px solid #e5e4de;
          border-radius: 16px;
          box-shadow: 0 20px 48px rgba(20, 24, 21, 0.16), 0 4px 12px rgba(20, 24, 21, 0.06);
          z-index: 46;
        }
        .nx-fab-handle-wrap { display: none; }
        .nx-fab-queue-item {
          width: 100%;
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 10px 11px;
          border-radius: 10px;
          border: 1px solid transparent;
          cursor: pointer;
          transition: transform 0.12s ease, filter 0.12s ease;
        }
        .nx-fab-queue-item:hover {
          transform: translateX(2px);
          filter: brightness(0.98);
        }
        .nx-fab-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 10px;
          border-radius: 10px;
          border: 1px solid transparent;
          cursor: pointer;
          transition: filter 0.12s ease;
        }
        .nx-fab-item:hover {
          filter: brightness(0.97);
        }

        @media (max-width: 767px) {
          .nx-fab-trigger {
            bottom: calc(18px + env(safe-area-inset-bottom, 0px));
            right: calc(16px + env(safe-area-inset-right, 0px));
            width: 52px;
            height: 52px;
            padding: 0;
            justify-content: center;
            border-radius: 16px;
          }
          .nx-fab-label { display: none; }
          .nx-fab-backdrop {
            background: rgba(20, 24, 21, 0.42);
            z-index: 54;
          }
          .nx-fab-panel {
            left: 0;
            right: 0;
            bottom: 0;
            width: 100%;
            max-height: 82dvh;
            border-radius: 20px 20px 0 0;
            border-left: none;
            border-right: none;
            border-bottom: none;
            padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));
            z-index: 55;
            box-shadow: 0 -10px 36px rgba(20, 24, 21, 0.18);
          }
          .nx-fab-handle-wrap {
            display: flex;
            justify-content: center;
            padding: 10px 0 2px;
          }
          .nx-fab-handle {
            width: 36px;
            height: 4px;
            border-radius: 99px;
            background: #d4d3cb;
          }
        }
      `}</style>
    </div>
  );
}
