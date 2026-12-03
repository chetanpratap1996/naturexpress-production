'use client';

import { useState } from 'react';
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
} from '@phosphor-icons/react';

const Icon = {
  Dashboard:   () => <SquaresFour size={18} weight="duotone" />,
  PrePurchase: () => <ShieldCheck size={18} weight="duotone" />,
  Ship:        () => <Package size={18} weight="duotone" />,
  Upload:      () => <UploadSimple size={18} weight="duotone" />,
  Farmer:      () => <MapTrifold size={18} weight="duotone" />,
  Document:    () => <FileText size={18} weight="duotone" />,
  Vault:       () => <FolderOpen size={18} weight="duotone" />,
  Handshake:   () => <Handshake size={18} weight="duotone" />,
  Warehouse:   () => <Warehouse size={18} weight="duotone" />,
  Mobile:      () => <DeviceMobile size={18} weight="duotone" />,
  Team:        () => <UsersThree size={18} weight="duotone" />,
  Gear:        () => <GearSix size={18} weight="duotone" />,
  Rocket:      () => <RocketLaunch size={16} weight="duotone" />,
  Menu:        () => <List size={20} weight="bold" />,
  X:           () => <X size={20} weight="bold" />,
  Chevron:     () => <CaretRight size={13} weight="bold" />,
};

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ href: string; label: string; Icon: () => React.ReactNode; id?: string }>;
}> = [
  {
    title: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', Icon: Icon.Dashboard },
      { href: '/pre-purchase', label: 'Pre-Purchase', Icon: Icon.PrePurchase },
      { href: '/shipments/list', label: 'Shipments', Icon: Icon.Ship },
    ],
  },
  {
    title: 'Traceability',
    items: [
      { href: '/shipments/import', label: 'Import Farms', Icon: Icon.Upload, id: 'nx-tour-supplier-btn' },
      { href: '/farmers', label: 'Farms & Map', Icon: Icon.Farmer },
      { href: '/field-capture', label: 'Field Capture', Icon: Icon.Mobile },
    ],
  },
  {
    title: 'Compliance',
    items: [
      { href: '/dds', label: 'EU Filings (DDS)', Icon: Icon.Document },
      { href: '/documents', label: 'Document Vault', Icon: Icon.Vault },
    ],
  },
  {
    title: 'Network & Admin',
    items: [
      { href: '/suppliers', label: 'Suppliers', Icon: Icon.Handshake },
      { href: '/aggregators', label: 'Aggregators', Icon: Icon.Warehouse },
      { href: '/team', label: 'Team', Icon: Icon.Team },
      { href: '/settings', label: 'Settings', Icon: Icon.Gear },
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
  muted: '#7a827c',
  primary: '#0f4c3a',
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useApp();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const active = (href: string) => href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  const Sidebar = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Logo + Quick Jump ──── */}
      <div style={{ flexShrink: 0, padding: '16px 14px 12px', borderBottom: `1px solid ${S.border}` }}>
        <div
          onClick={() => { router.push('/dashboard'); setOpen(false); }}
          style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer' }}
        >
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: '#f4f3ee',
            border: `1px solid ${S.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 4, flexShrink: 0,
          }}>
            <img src="/naturexpress_icon.png" alt="NatureXpress" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div style={{ lineHeight: 1.15 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em' }}>NatureXpress</span>
              <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 4, background: S.active, color: S.primary, letterSpacing: '0.04em' }}>EUDR</span>
            </div>
            <span style={{ fontSize: 10, color: S.muted }}>Compliance Cloud</span>
          </div>
        </div>

        <div
          onClick={() => window.dispatchEvent(new Event('nx:open-palette'))}
          style={{ background: S.hover, border: `1px solid ${S.border}`, borderRadius: 9, padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', color: S.muted, fontSize: 12, transition: 'border-color 0.15s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#c8d6ce'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = S.border; }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <MagnifyingGlass size={13} weight="bold" color={S.muted} />
            Quick Jump…
          </span>
          <span style={{ fontSize: 10, fontWeight: 700, background: '#ffffff', border: `1px solid ${S.border}`, color: S.text, padding: '2px 6px', borderRadius: 5 }}>Ctrl+K</span>
        </div>
      </div>

      {/* ── Nav ──────────── */}
      <nav style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 10px 18px' }}>
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.title} style={{ marginTop: gi === 0 ? 0 : 12, paddingTop: gi === 0 ? 0 : 10, borderTop: gi === 0 ? 'none' : `1px solid ${S.hover}` }}>
            <p style={{ margin: '0 0 4px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: S.muted }}>
              {group.title}
            </p>
            {group.items.map(({ href, label, Icon: NavIcon, id }) => {
              const isActive = active(href);
              return (
                <button key={href}
                  id={id}
                  onClick={() => { router.push(href); setOpen(false); }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                    padding: '7px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                    borderLeft: isActive ? `3px solid ${S.primary}` : '3px solid transparent',
                    marginBottom: 2, textAlign: 'left', transition: 'all 0.13s',
                    background: isActive ? S.active : 'transparent',
                    color: isActive ? S.activeText : S.text,
                    fontWeight: isActive ? 700 : 500, fontSize: 13,
                  }}
                  onMouseEnter={e => { if (!isActive) { const el = e.currentTarget; el.style.background = S.hover; el.style.color = '#141815'; } }}
                  onMouseLeave={e => { if (!isActive) { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = S.text; } }}
                >
                  <span style={{ flexShrink: 0, color: isActive ? S.primary : '#5c635e' }}>
                    <NavIcon />
                  </span>
                  <span style={{ flex: 1 }}>{label}</span>
                  {isActive && <span style={{ color: S.primary }}><Icon.Chevron /></span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* ── Upgrade CTA (Free plan only) ─────── */}
      {user.plan === 'Free' && (
        <div style={{ flexShrink: 0, padding: '10px 12px calc(10px + env(safe-area-inset-bottom, 0px))', borderTop: `1px solid ${S.border}` }}>
          <button
            onClick={() => { router.push('/plans'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', borderRadius: 8, border: 'none', background: S.primary, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            <Icon.Rocket /> Upgrade plan
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside style={{ position: 'fixed', top: 0, left: 0, height: '100dvh', width: 220, background: S.bg, zIndex: 30, borderRight: `1px solid ${S.border}` }} className="nx-desk">
        <Sidebar />
      </aside>

      {/* Mobile topbar */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: S.bg, borderBottom: `1px solid ${S.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 40 }} className="nx-mob-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: '#f4f3ee', border: `1px solid ${S.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 3 }}>
            <img src="/naturexpress_icon.png" alt="NatureXpress" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 800, color: '#141815', letterSpacing: '-0.02em' }}>NatureXpress</span>
        </div>
        <button id="nx-hamburger" onClick={() => setOpen(o => !o)} style={{ background: S.hover, border: `1px solid ${S.border}`, borderRadius: 8, color: S.text, cursor: 'pointer', padding: '6px 8px', display: 'flex', alignItems: 'center' }}>
          {open ? <Icon.X /> : <Icon.Menu />}
        </button>
      </div>

      {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 30 }} onClick={() => setOpen(false)} className="nx-overlay" />}

      <aside style={{ position: 'fixed', top: 0, left: 0, height: '100dvh', width: 240, background: S.bg, zIndex: 40, borderRight: `1px solid ${S.border}`, transform: open ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.2s ease', boxShadow: '4px 0 24px rgba(0,0,0,0.3)' }} className="nx-drawer">
        <Sidebar />
      </aside>

      <style>{`
        .nx-desk   { display: flex; flex-direction: column; }
        .nx-mob-bar{ display: none !important; }
        .nx-drawer { display: flex; flex-direction: column; }
        .nx-overlay{ display: none; }
        @media (max-width: 1023px) {
          .nx-desk    { display: none !important; }
          .nx-mob-bar { display: flex !important; }
          .nx-overlay { display: block !important; }
        }
        @media (min-width: 1024px) {
          #nx-hamburger { display: none !important; }
        }
        * { box-sizing: border-box; }
      `}</style>
    </>
  );
}
