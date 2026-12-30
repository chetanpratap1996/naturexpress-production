'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { useShell } from '@/lib/ShellContext';
import { useAttentionItems } from '@/lib/useAttentionItems';
import { SoundToggleButton } from '@/components/SoundToggleButton';
import { playTap } from '@/lib/microFeedback';
import {
  HOME_ITEM,
  NAV_GROUPS,
  ADMINISTRATION_ITEMS,
  MOBILE_BOTTOM_TABS,
  isNavItemActive,
  getSectionTitle,
  type NavIconKey,
  type NavItem,
} from '@/lib/navigation';
import {
  SquaresFour,
  ShieldCheck,
  Package,
  UploadSimple,
  MapTrifold,
  FileText,
  FolderOpen,
  Handshake,
  Warehouse,
  DeviceMobile,
  UsersThree,
  GearSix,
  RocketLaunch,
  List,
  X,
  CaretRight,
  CaretUp,
  CaretDoubleLeft,
  CaretDoubleRight,
  MagnifyingGlass,
  SignOut,
  BellRinging,
  CheckCircle,
  SlidersHorizontal,
  Pulse,
} from '@phosphor-icons/react';

const S = {
  bg: '#ffffff',
  hover: '#f4f3ee',
  active: '#eaf2ee',
  activeText: '#0f4c3a',
  border: '#e5e4de',
  text: '#37413b',
  muted: '#5c635e',
  subtle: '#7a827c',
  primary: '#0f4c3a',
  danger: '#dc2626',
  warning: '#d97706',
};

function renderNavIcon(key: NavIconKey, size = 18, weight: 'duotone' | 'bold' | 'regular' = 'duotone') {
  switch (key) {
    case 'home': return <SquaresFour size={size} weight={weight} />;
    case 'shield': return <ShieldCheck size={size} weight={weight} />;
    case 'package': return <Package size={size} weight={weight} />;
    case 'upload': return <UploadSimple size={size} weight={weight} />;
    case 'map': return <MapTrifold size={size} weight={weight} />;
    case 'file': return <FileText size={size} weight={weight} />;
    case 'folder': return <FolderOpen size={size} weight={weight} />;
    case 'handshake': return <Handshake size={size} weight={weight} />;
    case 'warehouse': return <Warehouse size={size} weight={weight} />;
    case 'mobile': return <DeviceMobile size={size} weight={weight} />;
    case 'users': return <UsersThree size={size} weight={weight} />;
    case 'gear': return <GearSix size={size} weight={weight} />;
    case 'rocket': return <RocketLaunch size={size} weight={weight} />;
    case 'bell': return <BellRinging size={size} weight={weight} />;
    case 'pulse': return <Pulse size={size} weight={weight} />;
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();
  const { railCollapsed, toggleRail, inboxOpen, setInboxOpen, toggleInbox } = useShell();
  const { totalCount, urgentCount } = useAttentionItems();

  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const adminRef = useRef<HTMLDivElement>(null);

  const open = drawerOpenPath === pathname;
  const closeDrawer = useCallback(() => setDrawerOpenPath(null), []);
  const setOpen = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setDrawerOpenPath((prevPath) => {
      const currentlyOpen = prevPath === pathname;
      const shouldOpen = typeof next === 'function' ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  }, [pathname]);

  // Close drawer & admin menu on Escape
  useEffect(() => {
    if (!open && !adminOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
        setAdminOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, adminOpen, closeDrawer]);

  // Close administration popover on outside click
  useEffect(() => {
    if (!adminOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (adminRef.current && !adminRef.current.contains(e.target as Node)) {
        setAdminOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [adminOpen]);

  // Lock background scroll on mobile when drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Auto-hide mobile bottom bar while virtual keyboard is open
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
        if (window.innerWidth < 768) setIsInputFocused(true);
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

  if (!user) return null;

  const openCommandPalette = () => {
    setOpen(false);
    setAdminOpen(false);
    window.dispatchEvent(new Event('nx:open-palette'));
  };

  const navigate = (href: string) => {
    setOpen(false);
    setAdminOpen(false);
    router.push(href);
  };

  const initial = (user.companyName || user.email || 'U')[0].toUpperCase();
  const plan = user.plan ?? 'Free';

  const renderItemButton = (item: NavItem, opts: { compact: boolean; isDrawer?: boolean }) => {
    const active = isNavItemActive(pathname, item);
    return (
      <button
        key={item.href}
        type="button"
        id={opts.isDrawer ? undefined : item.id}
        title={opts.compact ? item.label : undefined}
        aria-label={opts.compact ? item.label : undefined}
        aria-current={active ? 'page' : undefined}
        onClick={() => navigate(item.href)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: opts.compact ? 'center' : 'flex-start',
          gap: opts.compact ? 0 : 10,
          padding: opts.compact ? '9px 0' : opts.isDrawer ? '10px 10px' : '7px 10px',
          minHeight: opts.isDrawer ? 44 : 36,
          borderRadius: 8,
          border: 'none',
          borderLeft: opts.compact ? 'none' : `3px solid ${active ? S.primary : 'transparent'}`,
          cursor: 'pointer',
          marginBottom: 2,
          textAlign: 'left',
          transition: 'background 0.13s, color 0.13s',
          background: active ? S.active : 'transparent',
          color: active ? S.activeText : S.text,
          fontWeight: active ? 700 : 500,
          fontSize: opts.isDrawer ? 14 : 13,
          position: 'relative',
        }}
        onMouseEnter={(e) => {
          if (!active) {
            e.currentTarget.style.background = S.hover;
            e.currentTarget.style.color = '#141815';
          }
        }}
        onMouseLeave={(e) => {
          if (!active) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = S.text;
          }
        }}
      >
        <span style={{ flexShrink: 0, display: 'flex', color: active ? S.primary : '#5c635e' }}>
          {renderNavIcon(item.iconKey, opts.compact ? 20 : 18, active ? 'duotone' : 'duotone')}
        </span>
        {!opts.compact && (
          <>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.label}
            </span>
            {item.badge && (
              <span
                style={{
                  fontSize: 9.5,
                  fontWeight: 700,
                  padding: '1.5px 5px',
                  borderRadius: 4,
                  background: active ? '#d4e8de' : '#f1f0eb',
                  color: active ? S.primary : S.muted,
                  letterSpacing: '0.03em',
                  flexShrink: 0,
                }}
              >
                {item.badge}
              </span>
            )}
            {active && !item.badge && <CaretRight size={12} weight="bold" color={S.primary} />}
          </>
        )}
      </button>
    );
  };

  const renderSidebarContent = (opts: { compact: boolean; isDrawer: boolean; isTablet?: boolean }) => {
    const isAdminRoute = ADMINISTRATION_ITEMS.some((i) => isNavItemActive(pathname, i));
    const badgeColor = urgentCount > 0 ? S.danger : totalCount > 0 ? S.primary : S.subtle;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Header: Brand + Collapse toggle + Quick Jump */}
        <div
          style={{
            flexShrink: 0,
            paddingTop: opts.isDrawer ? 'calc(14px + env(safe-area-inset-top, 0px))' : 14,
            paddingRight: opts.compact ? 8 : 12,
            paddingBottom: 10,
            paddingLeft: opts.compact ? 8 : 12,
            borderBottom: `1px solid ${S.border}`,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: opts.compact ? 'center' : 'space-between',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              aria-label="NatureXpress Home"
              title={opts.compact ? 'NatureXpress EUDR' : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 9,
                  background: '#f4f3ee',
                  border: `1px solid ${S.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 4,
                  flexShrink: 0,
                }}
              >
                <img src="/naturexpress_icon.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </div>
              {!opts.compact && (
                <div style={{ lineHeight: 1.15, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em' }}>
                      NatureXpress
                    </span>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        padding: '1.5px 5px',
                        borderRadius: 4,
                        background: S.active,
                        color: S.primary,
                        letterSpacing: '0.04em',
                      }}
                    >
                      EUDR
                    </span>
                  </div>
                  <span style={{ fontSize: 10, color: S.subtle }}>Operations &amp; Compliance</span>
                </div>
              )}
            </button>

            {opts.isDrawer && (
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="nx-touch-target"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: S.hover,
                  border: `1px solid ${S.border}`,
                  color: S.text,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={18} weight="bold" />
              </button>
            )}

            {!opts.isDrawer && !opts.isTablet && !opts.compact && (
              <button
                type="button"
                onClick={toggleRail}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  background: 'transparent',
                  border: `1px solid transparent`,
                  color: S.subtle,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = S.hover;
                  e.currentTarget.style.color = S.text;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = S.subtle;
                }}
              >
                <CaretDoubleLeft size={14} weight="bold" />
              </button>
            )}
          </div>

          {!opts.isDrawer && !opts.isTablet && opts.compact && (
            <button
              type="button"
              onClick={toggleRail}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              style={{
                width: '100%',
                height: 30,
                marginBottom: 8,
                borderRadius: 7,
                background: S.hover,
                border: `1px solid ${S.border}`,
                color: S.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <CaretDoubleRight size={14} weight="bold" />
            </button>
          )}

          {opts.isTablet && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              title="Open full menu"
              aria-label="Open full menu"
              style={{
                width: '100%',
                height: 34,
                marginBottom: 8,
                borderRadius: 8,
                background: S.hover,
                border: `1px solid ${S.border}`,
                color: S.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <List size={17} weight="bold" />
            </button>
          )}

          <button
            type="button"
            onClick={openCommandPalette}
            title={opts.compact ? 'Quick Jump (Ctrl+K)' : undefined}
            aria-label="Open quick jump search"
            style={{
              width: '100%',
              background: S.hover,
              border: `1px solid ${S.border}`,
              borderRadius: 8,
              padding: opts.compact ? '8px 0' : '7px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: opts.compact ? 'center' : 'space-between',
              cursor: 'pointer',
              color: S.muted,
              fontSize: 12,
              transition: 'border-color 0.15s, background 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#cce0d6';
              e.currentTarget.style.background = '#f0efe9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = S.border;
              e.currentTarget.style.background = S.hover;
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 500 }}>
              <MagnifyingGlass size={14} weight="bold" color={S.muted} />
              {!opts.compact && 'Find anything…'}
            </span>
            {!opts.compact && !opts.isDrawer && (
              <kbd
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  background: '#ffffff',
                  border: `1px solid ${S.border}`,
                  color: S.text,
                  padding: '1px 5px',
                  borderRadius: 4,
                  fontFamily: 'inherit',
                }}
              >
                Ctrl+K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigation groups */}
        <nav
          aria-label="Primary navigation"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: opts.compact ? '8px 8px 12px' : '8px 10px 12px',
          }}
        >
          {/* Home anchor */}
          <div style={{ marginBottom: 6 }}>{renderItemButton(HOME_ITEM, opts)}</div>

          {NAV_GROUPS.map((group) => (
            <div
              key={group.title}
              style={{
                marginTop: 10,
                paddingTop: 8,
                borderTop: `1px solid ${S.hover}`,
              }}
            >
              {!opts.compact && (
                <p
                  style={{
                    margin: '0 0 4px 10px',
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: S.subtle,
                  }}
                >
                  {group.title}
                </p>
              )}
              {group.items.map((item) => renderItemButton(item, opts))}
            </div>
          ))}

          {/* Explicit Administration section inside mobile drawer for maximum discoverability */}
          {opts.isDrawer && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: `1px solid ${S.border}` }}>
              <p
                style={{
                  margin: '0 0 4px 10px',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: S.subtle,
                }}
              >
                Administration
              </p>
              {ADMINISTRATION_ITEMS.map((item) => renderItemButton(item, opts))}
            </div>
          )}
        </nav>

        {/* Footer: Action Inbox + Explicit Administration + Account */}
        <div
          style={{
            flexShrink: 0,
            borderTop: `1px solid ${S.border}`,
            padding: opts.compact
              ? '8px 8px calc(10px + env(safe-area-inset-bottom, 0px))'
              : '8px 10px calc(10px + env(safe-area-inset-bottom, 0px))',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            position: 'relative',
          }}
        >
          {/* Docked Action Inbox trigger + Global Sound Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
          <button
            type="button"
            onClick={() => {
              playTap();
              closeDrawer();
              toggleInbox();
            }}
            aria-expanded={inboxOpen}
            aria-label={`Open Action Inbox (${totalCount} items)`}
            title={opts.compact ? `Action Inbox (${totalCount})` : undefined}
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: opts.compact ? 'center' : 'space-between',
              gap: 8,
              padding: opts.compact ? '9px 0' : '8px 10px',
              borderRadius: 8,
              border: `1px solid ${inboxOpen ? S.primary : urgentCount > 0 ? '#fecaca' : S.border}`,
              background: inboxOpen ? S.active : urgentCount > 0 ? '#fef2f2' : '#fafaf8',
              color: inboxOpen ? S.primary : urgentCount > 0 ? '#991b1b' : S.text,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
              position: 'relative',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {totalCount > 0 ? (
                <BellRinging size={16} weight="duotone" color={badgeColor} />
              ) : (
                <CheckCircle size={16} weight="duotone" color={S.primary} />
              )}
              {!opts.compact && <span>Action Inbox</span>}
            </span>
            {!opts.compact && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: '1px 7px',
                  borderRadius: 99,
                  background: totalCount > 0 ? badgeColor : S.active,
                  color: totalCount > 0 ? '#ffffff' : S.primary,
                }}
              >
                {totalCount > 0 ? totalCount : 'Clear'}
              </span>
            )}
            {opts.compact && totalCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 8,
                  minWidth: 15,
                  height: 15,
                  padding: '0 4px',
                  borderRadius: 99,
                  background: badgeColor,
                  color: '#fff',
                  fontSize: 9.5,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {totalCount}
              </span>
            )}
          </button>
          {!opts.compact && <SoundToggleButton />}
          </div>

          {/* Desktop/Tablet explicit Administration popover */}
          {!opts.isDrawer && (
            <div ref={adminRef} style={{ position: 'relative' }}>
              {adminOpen && (
                <div
                  role="menu"
                  aria-label="Administration menu"
                  style={{
                    position: 'absolute',
                    bottom: 'calc(100% + 6px)',
                    left: opts.compact ? 0 : 0,
                    minWidth: 210,
                    background: '#ffffff',
                    border: `1px solid ${S.border}`,
                    borderRadius: 10,
                    boxShadow: '0 12px 32px rgba(20, 24, 21, 0.14)',
                    padding: 6,
                    zIndex: 60,
                  }}
                >
                  <p
                    style={{
                      margin: '4px 8px 6px',
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      textTransform: 'uppercase',
                      color: S.subtle,
                    }}
                  >
                    Administration
                  </p>
                  {ADMINISTRATION_ITEMS.map((item) => {
                    const active = isNavItemActive(pathname, item);
                    return (
                      <button
                        key={item.href}
                        type="button"
                        role="menuitem"
                        onClick={() => navigate(item.href)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          padding: '8px 9px',
                          borderRadius: 7,
                          border: 'none',
                          background: active ? S.active : 'transparent',
                          color: active ? S.activeText : S.text,
                          fontSize: 12.5,
                          fontWeight: active ? 700 : 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                        onMouseEnter={(e) => {
                          if (!active) e.currentTarget.style.background = S.hover;
                        }}
                        onMouseLeave={(e) => {
                          if (!active) e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <span style={{ color: active ? S.primary : S.muted, display: 'flex' }}>
                          {renderNavIcon(item.iconKey, 16, 'duotone')}
                        </span>
                        <span style={{ flex: 1 }}>{item.label}</span>
                      </button>
                    );
                  })}
                  <div style={{ height: 1, background: S.border, margin: '6px 4px' }} />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAdminOpen(false);
                      setOpen(false);
                      if (logout) logout();
                      else router.push('/');
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '8px 9px',
                      borderRadius: 7,
                      border: 'none',
                      background: 'transparent',
                      color: '#b91c1c',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#fef2f2';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <SignOut size={16} weight="duotone" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setAdminOpen((v) => !v)}
                aria-expanded={adminOpen}
                aria-label="Open Administration and account menu"
                title={opts.compact ? 'Administration & Account' : undefined}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: opts.compact ? 'center' : 'space-between',
                  gap: 8,
                  padding: opts.compact ? '6px 0' : '6px 8px',
                  borderRadius: 9,
                  background: adminOpen || isAdminRoute ? S.active : '#fafaf8',
                  border: `1px solid ${adminOpen || isAdminRoute ? '#cce0d6' : S.border}`,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: S.primary,
                      color: '#fff',
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {initial}
                  </div>
                  {!opts.compact && (
                    <div style={{ minWidth: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#141815',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.2,
                        }}
                      >
                        Administration
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 10,
                          color: S.subtle,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.25,
                        }}
                      >
                        {user.companyName || plan}
                      </p>
                    </div>
                  )}
                </div>
                {!opts.compact && (
                  <CaretUp
                    size={13}
                    weight="bold"
                    color={S.muted}
                    style={{
                      flexShrink: 0,
                      transform: adminOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.15s',
                    }}
                  />
                )}
              </button>
            </div>
          )}

          {/* Drawer footer: Account & Sign out */}
          {opts.isDrawer && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 8px',
                borderRadius: 9,
                background: '#fafaf8',
                border: `1px solid ${S.border}`,
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: S.primary,
                  color: '#fff',
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {initial}
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#141815', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.companyName || 'My Company'}
                </p>
                <p style={{ margin: 0, fontSize: 10, color: S.subtle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {plan} · {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  if (logout) logout();
                  else router.push('/');
                }}
                aria-label="Sign out"
                title="Sign out"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 7,
                  background: 'transparent',
                  border: 'none',
                  color: '#b91c1c',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <SignOut size={17} weight="duotone" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar (>= 1024px) */}
      <aside
        className="nx-desk"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100dvh',
          width: railCollapsed ? 68 : 232,
          background: S.bg,
          zIndex: 30,
          borderRight: `1px solid ${S.border}`,
          transition: 'width 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {renderSidebarContent({ compact: railCollapsed, isDrawer: false })}
      </aside>

      {/* Tablet adaptive icon rail (768px - 1023px) */}
      <aside
        className="nx-tablet-rail"
        aria-label="Tablet navigation"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100dvh',
          width: 68,
          background: S.bg,
          zIndex: 30,
          borderRight: `1px solid ${S.border}`,
        }}
      >
        {renderSidebarContent({ compact: true, isDrawer: false, isTablet: true })}
      </aside>

      {/* Mobile top utility bar (< 768px) */}
      <header
        className="nx-mob-bar"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 'calc(56px + env(safe-area-inset-top, 0px))',
          paddingTop: 'env(safe-area-inset-top, 0px)',
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(10px)',
          borderBottom: `1px solid ${S.border}`,
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 12,
          paddingRight: 12,
          zIndex: 40,
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="NatureXpress Home"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#f4f3ee',
              border: `1px solid ${S.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 4,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <img src="/naturexpress_icon.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </button>
          <div style={{ minWidth: 0 }}>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                fontWeight: 800,
                color: '#141815',
                letterSpacing: '-0.02em',
                lineHeight: 1.15,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {getSectionTitle(pathname)}
            </p>
            <p style={{ margin: 0, fontSize: 10, color: S.subtle, lineHeight: 1.15 }}>
              NatureXpress EUDR
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Quick search"
            style={{
              width: 40,
              height: 40,
              background: S.hover,
              border: `1px solid ${S.border}`,
              borderRadius: 9,
              color: S.text,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MagnifyingGlass size={18} weight="bold" />
          </button>
          <button
            type="button"
            id="nx-mob-inbox-bell"
            onClick={() => {
              setOpen(false);
              setInboxOpen(!inboxOpen);
            }}
            aria-label={`Open Action Inbox (${totalCount} items)`}
            style={{
              width: 40,
              height: 40,
              background: inboxOpen ? S.active : S.hover,
              border: `1px solid ${inboxOpen ? '#cce0d6' : S.border}`,
              borderRadius: 9,
              color: inboxOpen ? S.primary : S.text,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <BellRinging size={18} weight="duotone" />
            {totalCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  minWidth: 15,
                  height: 15,
                  padding: '0 4px',
                  borderRadius: 99,
                  background: urgentCount > 0 ? S.danger : S.primary,
                  color: '#fff',
                  fontSize: 9.5,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {totalCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Mobile docked 5-slot bottom navigation (< 768px) */}
      {!isInputFocused && (
        <nav
          className="nx-mob-bottom"
          aria-label="Mobile bottom navigation"
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            height: 'calc(64px + env(safe-area-inset-bottom, 0px))',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            background: '#ffffff',
            borderTop: `1px solid ${S.border}`,
            zIndex: 40,
            alignItems: 'center',
            justifyContent: 'space-around',
            paddingLeft: 4,
            paddingRight: 4,
            boxShadow: '0 -4px 18px rgba(20, 24, 21, 0.06)',
          }}
        >
          {MOBILE_BOTTOM_TABS.map((tab) => {
            const isInbox = tab.key === 'inbox';
            const isMore = tab.key === 'more';
            const active = isInbox
              ? inboxOpen
              : isMore
              ? open
              : tab.href
              ? isNavItemActive(pathname, {
                  href: tab.href,
                  matchPrefixes: tab.key === 'shipments' ? ['/shipments'] : [tab.href],
                })
              : false;

            const onClick = () => {
              if (isInbox) {
                setOpen(false);
                toggleInbox();
              } else if (isMore) {
                setInboxOpen(false);
                setOpen((v) => !v);
              } else if (tab.href) {
                setInboxOpen(false);
                navigate(tab.href);
              }
            };

            if (isInbox) {
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={onClick}
                  aria-label={`Action Inbox (${totalCount} items)`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    minWidth: 56,
                    minHeight: 48,
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    padding: '4px 6px',
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      height: 36,
                      borderRadius: 12,
                      background: active ? '#0b3b2d' : S.primary,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      boxShadow: '0 4px 12px rgba(15, 76, 58, 0.28)',
                    }}
                  >
                    <BellRinging size={19} weight="duotone" />
                    {totalCount > 0 && (
                      <span
                        style={{
                          position: 'absolute',
                          top: -4,
                          right: -4,
                          minWidth: 17,
                          height: 17,
                          padding: '0 4px',
                          borderRadius: 99,
                          background: urgentCount > 0 ? S.danger : '#0f766e',
                          color: '#fff',
                          fontSize: 10,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '2px solid #fff',
                        }}
                      >
                        {totalCount}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: S.primary, lineHeight: 1 }}>
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tab.key}
                type="button"
                id={isMore ? 'nx-hamburger' : undefined}
                aria-expanded={isMore ? open : undefined}
                aria-controls={isMore ? 'nx-mobile-drawer' : undefined}
                aria-current={active && !isMore ? 'page' : undefined}
                onClick={onClick}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                  minWidth: 56,
                  minHeight: 48,
                  border: 'none',
                  background: 'transparent',
                  color: active ? S.primary : S.muted,
                  cursor: 'pointer',
                  padding: '4px 6px',
                  fontFamily: 'inherit',
                }}
              >
                <span style={{ display: 'flex' }}>
                  {isMore ? (
                    open ? <X size={21} weight="bold" /> : <SlidersHorizontal size={21} weight="duotone" />
                  ) : (
                    renderNavIcon(tab.iconKey, 21, 'duotone')
                  )}
                </span>
                <span style={{ fontSize: 10.5, fontWeight: active ? 700 : 500, lineHeight: 1 }}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Slide-out drawer backdrop (Mobile & Tablet) */}
      {open && (
        <div
          className="nx-overlay"
          aria-hidden="true"
          onClick={closeDrawer}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(20, 24, 21, 0.45)',
            backdropFilter: 'blur(2px)',
            zIndex: 45,
          }}
        />
      )}

      {/* Slide-out drawer (Mobile More sheet & Tablet expanded menu) */}
      <aside
        id="nx-mobile-drawer"
        className="nx-drawer"
        aria-hidden={!open}
        inert={!open}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100dvh',
          width: 'min(290px, 85vw)',
          background: S.bg,
          zIndex: 50,
          borderRight: `1px solid ${S.border}`,
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: open ? '8px 0 32px rgba(20, 24, 21, 0.18)' : 'none',
          pointerEvents: open ? 'auto' : 'none',
        }}
      >
        {renderSidebarContent({ compact: false, isDrawer: true })}
      </aside>

      <style>{`
        .nx-desk        { display: flex; flex-direction: column; }
        .nx-tablet-rail { display: none !important; }
        .nx-mob-bar     { display: none !important; }
        .nx-mob-bottom  { display: none !important; }
        .nx-drawer      { display: none; flex-direction: column; }
        .nx-overlay     { display: none; }

        @media (min-width: 768px) and (max-width: 1023px) {
          .nx-desk        { display: none !important; }
          .nx-tablet-rail { display: flex !important; flex-direction: column; }
          .nx-mob-bar     { display: none !important; }
          .nx-mob-bottom  { display: none !important; }
          .nx-drawer      { display: flex; }
          .nx-overlay     { display: block !important; }
        }

        @media (max-width: 767px) {
          .nx-desk        { display: none !important; }
          .nx-tablet-rail { display: none !important; }
          .nx-mob-bar     { display: flex !important; }
          .nx-mob-bottom  { display: flex !important; }
          .nx-drawer      { display: flex; }
          .nx-overlay     { display: block !important; }
        }
      `}</style>
    </>
  );
}
