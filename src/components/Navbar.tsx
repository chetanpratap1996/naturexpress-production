'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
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
  MagnifyingGlass,
  SignOut,
} from '@phosphor-icons/react';

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ href: string; label: string; Icon: React.ComponentType<{ size?: number; weight?: 'duotone' | 'bold' | 'regular' }>; id?: string }>;
}> = [
  {
    title: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', Icon: SquaresFour },
      { href: '/pre-purchase', label: 'Pre-Purchase', Icon: ShieldCheck },
      { href: '/shipments/list', label: 'Shipments', Icon: Package },
    ],
  },
  {
    title: 'Traceability',
    items: [
      { href: '/shipments/import', label: 'Import Farms', Icon: UploadSimple, id: 'nx-tour-supplier-btn' },
      { href: '/farmers', label: 'Farms & Map', Icon: MapTrifold },
      { href: '/field-capture', label: 'Field Capture', Icon: DeviceMobile },
    ],
  },
  {
    title: 'Compliance',
    items: [
      { href: '/dds', label: 'EU Filings (DDS)', Icon: FileText },
      { href: '/documents', label: 'Document Vault', Icon: FolderOpen },
    ],
  },
  {
    title: 'Network & Admin',
    items: [
      { href: '/suppliers', label: 'Suppliers', Icon: Handshake },
      { href: '/aggregators', label: 'Aggregators', Icon: Warehouse },
      { href: '/team', label: 'Team', Icon: UsersThree },
      { href: '/settings', label: 'Settings', Icon: GearSix },
    ],
  },
];

// Botanical Precision & Sovereign Ivory light rail palette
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
};

function getSectionTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Overview';
  if (pathname.startsWith('/pre-purchase')) return 'Pre-Purchase';
  if (pathname.startsWith('/shipments/import')) return 'Import Farms';
  if (pathname.startsWith('/shipments')) return 'Shipments';
  if (pathname.startsWith('/farmers')) return 'Farms & Map';
  if (pathname.startsWith('/field-capture')) return 'Field Capture';
  if (pathname.startsWith('/dds')) return 'EU Filings (DDS)';
  if (pathname.startsWith('/documents')) return 'Document Vault';
  if (pathname.startsWith('/suppliers')) return 'Suppliers';
  if (pathname.startsWith('/aggregators')) return 'Aggregators';
  if (pathname.startsWith('/team')) return 'Team';
  if (pathname.startsWith('/settings')) return 'Settings';
  if (pathname.startsWith('/plans')) return 'Plans';
  if (pathname.startsWith('/profile')) return 'Profile';
  return 'NatureXpress';
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  const closeDrawer = useCallback(() => setOpenPath(null), []);
  const setOpen = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    setOpenPath((prevPath) => {
      const currentlyOpen = prevPath === pathname;
      const shouldOpen = typeof next === 'function' ? next(currentlyOpen) : next;
      return shouldOpen ? pathname : null;
    });
  }, [pathname]);

  // Close drawer on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closeDrawer]);

  // Lock background scroll on mobile when drawer is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!user) return null;

  const isActiveRoute = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    if (href === '/shipments/list') return pathname === '/shipments' || pathname.startsWith('/shipments/list') || (pathname.startsWith('/shipments/') && !pathname.startsWith('/shipments/import'));
    return pathname.startsWith(href);
  };

  const openCommandPalette = () => {
    setOpen(false);
    window.dispatchEvent(new Event('nx:open-palette'));
  };

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const initial = (user.companyName || user.email || 'U')[0].toUpperCase();
  const plan = user.plan ?? 'Free';

  const renderSidebarContent = (isDrawer: boolean) => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Logo + Quick Jump */}
      <div style={{ flexShrink: 0, padding: '16px 14px 12px', borderBottom: `1px solid ${S.border}`, paddingTop: isDrawer ? 'calc(14px + env(safe-area-inset-top, 0px))' : 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="NatureXpress Dashboard"
            style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left', minWidth: 0 }}
          >
            <div style={{
              width: 34, height: 34, borderRadius: 9,
              background: '#f4f3ee',
              border: `1px solid ${S.border}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: 4, flexShrink: 0,
            }}>
              <img src="/naturexpress_icon.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div style={{ lineHeight: 1.15, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em' }}>NatureXpress</span>
                <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 4, background: S.active, color: S.primary, letterSpacing: '0.04em' }}>EUDR</span>
              </div>
              <span style={{ fontSize: 10, color: S.subtle }}>Compliance Cloud</span>
            </div>
          </button>

          {isDrawer && (
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              className="nx-touch-target"
              style={{
                width: 36, height: 36, borderRadius: 8,
                background: S.hover, border: `1px solid ${S.border}`,
                color: S.text, display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', flexShrink: 0,
              }}
            >
              <X size={18} weight="bold" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openCommandPalette}
          aria-label="Open quick jump search"
          style={{
            width: '100%',
            background: S.hover,
            border: `1px solid ${S.border}`,
            borderRadius: 9,
            padding: '8px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            color: S.muted,
            fontSize: 12,
            transition: 'border-color 0.15s, background 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#cce0d6'; e.currentTarget.style.background = '#f0efe9'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = S.border; e.currentTarget.style.background = S.hover; }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 500 }}>
            <MagnifyingGlass size={14} weight="bold" color={S.muted} />
            Quick Jump…
          </span>
          {!isDrawer && (
            <kbd style={{ fontSize: 10, fontWeight: 700, background: '#ffffff', border: `1px solid ${S.border}`, color: S.text, padding: '1px 6px', borderRadius: 5, fontFamily: 'inherit' }}>
              Ctrl+K
            </kbd>
          )}
        </button>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Primary navigation" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 10px 16px' }}>
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.title} style={{ marginTop: gi === 0 ? 0 : 12, paddingTop: gi === 0 ? 0 : 10, borderTop: gi === 0 ? 'none' : `1px solid ${S.hover}` }}>
            <p style={{ margin: '0 0 4px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: S.subtle }}>
              {group.title}
            </p>
            {group.items.map(({ href, label, Icon: NavIcon, id }) => {
              const isActive = isActiveRoute(href);
              return (
                <button
                  key={href}
                  type="button"
                  id={isDrawer ? undefined : id}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => navigate(href)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: isDrawer ? '10px 10px' : '7.5px 10px',
                    borderRadius: 8,
                    border: 'none',
                    borderLeft: `3px solid ${isActive ? S.primary : 'transparent'}`,
                    cursor: 'pointer',
                    marginBottom: 2,
                    textAlign: 'left',
                    transition: 'background 0.13s, color 0.13s',
                    background: isActive ? S.active : 'transparent',
                    color: isActive ? S.activeText : S.text,
                    fontWeight: isActive ? 700 : 500,
                    fontSize: isDrawer ? 14 : 13,
                  }}
                  onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = S.hover; e.currentTarget.style.color = '#141815'; } }}
                  onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = S.text; } }}
                >
                  <span style={{ flexShrink: 0, display: 'flex', color: isActive ? S.primary : '#5c635e' }}>
                    <NavIcon size={18} weight="duotone" />
                  </span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
                  {isActive && <CaretRight size={12} weight="bold" color={S.primary} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer: Upgrade (Free plan only) + Account */}
      <div style={{ flexShrink: 0, borderTop: `1px solid ${S.border}`, padding: '10px 12px calc(12px + env(safe-area-inset-bottom, 0px))', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {plan === 'Free' && (
          <button
            type="button"
            onClick={() => navigate('/plans')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              padding: '9px 12px',
              borderRadius: 8,
              border: 'none',
              background: S.primary,
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#0b3b2d'; }}
            onMouseLeave={e => { e.currentTarget.style.background = S.primary; }}
          >
            <RocketLaunch size={15} weight="duotone" /> Upgrade plan
          </button>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 6px', borderRadius: 9, background: '#fafaf8', border: `1px solid ${S.border}` }}>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Open account settings"
            style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
          >
            <div style={{ width: 30, height: 30, borderRadius: 8, background: S.primary, color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {initial}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: '#141815', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.25 }}>
                {user.companyName || 'My Company'}
              </p>
              <p style={{ margin: 0, fontSize: 10, color: S.subtle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.25 }}>
                {plan} · {user.email}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); if (logout) logout(); else router.push('/'); }}
            title="Sign out"
            aria-label="Sign out"
            style={{
              width: 30, height: 30, borderRadius: 7,
              background: 'transparent', border: 'none',
              color: S.muted, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, transition: 'background 0.12s, color 0.12s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; e.currentTarget.style.color = '#b91c1c'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = S.muted; }}
          >
            <SignOut size={16} weight="duotone" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className="nx-desk"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          height: '100dvh',
          width: 232,
          background: S.bg,
          zIndex: 30,
          borderRight: `1px solid ${S.border}`,
        }}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile / Tablet topbar */}
      <div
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
          display: 'flex',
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
            style={{ width: 32, height: 32, borderRadius: 8, background: '#f4f3ee', border: `1px solid ${S.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4, cursor: 'pointer', flexShrink: 0 }}
          >
            <img src="/naturexpress_icon.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </button>
          <div style={{ minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em', lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {getSectionTitle(pathname)}
            </p>
            <p style={{ margin: 0, fontSize: 10, color: S.subtle, lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              NatureXpress EUDR
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label="Quick search"
            className="nx-touch-target"
            style={{
              width: 40,
              height: 40,
              minWidth: 40,
              minHeight: 40,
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
            id="nx-hamburger"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
            aria-controls="nx-mobile-drawer"
            onClick={() => setOpen(o => !o)}
            className="nx-touch-target"
            style={{
              width: 40,
              height: 40,
              minWidth: 40,
              minHeight: 40,
              background: open ? S.active : S.hover,
              border: `1px solid ${open ? '#cce0d6' : S.border}`,
              borderRadius: 9,
              color: open ? S.primary : S.text,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {open ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
          </button>
        </div>
      </div>

      {/* Mobile backdrop */}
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

      {/* Mobile slide-out drawer */}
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
          width: 'min(286px, 84vw)',
          background: S.bg,
          zIndex: 50,
          borderRight: `1px solid ${S.border}`,
          transform: open ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
          boxShadow: open ? '8px 0 32px rgba(20, 24, 21, 0.18)' : 'none',
          pointerEvents: open ? 'auto' : 'none',
        }}
      >
        {renderSidebarContent(true)}
      </aside>

      <style>{`
        .nx-desk    { display: flex; flex-direction: column; }
        .nx-mob-bar { display: none !important; }
        .nx-drawer  { display: none; flex-direction: column; }
        .nx-overlay { display: none; }
        @media (max-width: 1023px) {
          .nx-desk    { display: none !important; }
          .nx-mob-bar { display: flex !important; }
          .nx-drawer  { display: flex; }
          .nx-overlay { display: block !important; }
        }
        @media (min-width: 1024px) {
          #nx-hamburger { display: none !important; }
        }
      `}</style>
    </>
  );
}
