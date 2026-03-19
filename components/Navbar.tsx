'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';

// SVG Icons — clean, professional, consistent 20px
const Icons = {
  Dashboard: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
      <rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
  Shipments: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"/>
      <polyline points="16.5 9.4 7.55 4.24"/><line x1="12" y1="12" x2="12" y2="22"/>
      <circle cx="19" cy="19" r="3"/><path d="M19 16v3l2 1"/>
    </svg>
  ),
  Farmers: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  DDS: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>
    </svg>
  ),
  Suppliers: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 11l-4 4-2-2"/>
    </svg>
  ),
  Team: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4"/><path d="M6 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/>
      <line x1="12" y1="3" x2="12" y2="1"/><line x1="12" y1="21" x2="12" y2="23"/>
    </svg>
  ),
  Settings: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
  Upload: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  Upgrade: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  SignOut: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
      <polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  Chevron: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  Menu: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  ),
  Close: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
};

const NAV = [
  { href: '/dashboard',      label: 'Dashboard',  Icon: Icons.Dashboard },
  { href: '/shipments/list', label: 'Shipments',  Icon: Icons.Shipments },
  { href: '/farmers',        label: 'Farmers',    Icon: Icons.Farmers },
  { href: '/dds',            label: 'DDS',         Icon: Icons.DDS },
  { href: '/suppliers',      label: 'Suppliers',  Icon: Icons.Suppliers },
  { href: '/team',           label: 'Team',        Icon: Icons.Team },
  { href: '/settings',       label: 'Settings',   Icon: Icons.Settings },
];

// Brand colors matching landing page
const BRAND = {
  bg: '#1a2e1a',           // very dark green
  bgHover: '#243524',      // slightly lighter dark green
  active: '#16a34a',       // green-600
  activeBg: '#15803d',     // green-700
  text: '#d1fae5',         // green-100
  textMuted: '#6ee7b7',    // green-300 muted
  border: '#166534',       // green-800
  logo: '#4ade80',         // green-400
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  const planBadge: Record<string, { bg: string; text: string }> = {
    Free:       { bg: '#14532d', text: '#86efac' },
    Basic:      { bg: '#1e3a5f', text: '#93c5fd' },
    Pro:        { bg: '#3b0764', text: '#d8b4fe' },
    Enterprise: { bg: '#78350f', text: '#fcd34d' },
  };
  const pb = planBadge[user.plan] ?? planBadge.Free;
  const initial = (user.companyName || user.email || 'U').charAt(0).toUpperCase();

  const SidebarContent = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Logo */}
      <div style={{ padding: '18px 16px 14px', borderBottom: `1px solid ${BRAND.border}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #16a34a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(74,222,128,0.3)' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/>
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
            </svg>
          </div>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: '#f0fdf4', margin: 0, lineHeight: 1.2 }}>NatureXpress</p>
            <p style={{ fontSize: 10, color: BRAND.textMuted, margin: 0, letterSpacing: '0.06em', textTransform: 'uppercase' }}>EUDR Platform</p>
          </div>
        </div>

        {/* User chip */}
        <div style={{ background: BRAND.bgHover, border: `1px solid ${BRAND.border}`, borderRadius: 10, padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #16a34a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
            {initial}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: '#d1fae5', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.companyName || user.email}
            </p>
            <span style={{ fontSize: 9, fontWeight: 700, background: pb.bg, color: pb.text, padding: '1px 6px', borderRadius: 8, letterSpacing: '0.04em' }}>
              {user.plan}
            </span>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 8px' }}>
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <button key={href} onClick={() => { router.push(href); setOpen(false); }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 10px', borderRadius: 8, border: 'none', cursor: 'pointer',
                background: active ? 'linear-gradient(135deg, #15803d, #16a34a)' : 'transparent',
                color: active ? '#fff' : BRAND.text,
                fontSize: 13, fontWeight: active ? 600 : 400,
                marginBottom: 2, textAlign: 'left', transition: 'all 0.12s',
                boxShadow: active ? '0 2px 10px rgba(22,163,74,0.4)' : 'none',
              }}
              onMouseEnter={e => { if (!active) { const el = e.currentTarget; el.style.background = BRAND.bgHover; el.style.color = '#f0fdf4'; } }}
              onMouseLeave={e => { if (!active) { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = BRAND.text; } }}
            >
              <span style={{ opacity: active ? 1 : 0.7, flexShrink: 0 }}><Icon /></span>
              <span style={{ flex: 1 }}>{label}</span>
              {active && (
                <span style={{ opacity: 0.7 }}><Icons.Chevron /></span>
              )}
            </button>
          );
        })}

        {/* Upload CTA */}
        <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${BRAND.border}` }}>
          <button onClick={() => { router.push('/shipments'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8, border: `1px dashed ${BRAND.border}`, background: 'rgba(74,222,128,0.06)', color: '#4ade80', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.12s' }}
            onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(74,222,128,0.12)'; el.style.borderStyle = 'solid'; }}
            onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(74,222,128,0.06)'; el.style.borderStyle = 'dashed'; }}
          >
            <Icons.Upload /> Upload farmers
          </button>
        </div>
      </nav>

      {/* Bottom */}
      <div style={{ padding: '8px', borderTop: `1px solid ${BRAND.border}` }}>
        {user.plan === 'Free' && (
          <button onClick={() => { router.push('/upgrade'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '9px 12px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #d97706, #f59e0b)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', marginBottom: 6, boxShadow: '0 2px 8px rgba(217,119,6,0.35)' }}
          >
            <Icons.Upgrade /> Upgrade plan
          </button>
        )}
        <button onClick={() => { logout(); setOpen(false); }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: 'none', background: 'transparent', color: '#6ee7b7', fontSize: 12, cursor: 'pointer', transition: 'all 0.12s' }}
          onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(239,68,68,0.12)'; el.style.color = '#fca5a5'; }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = '#6ee7b7'; }}
        >
          <Icons.SignOut /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ── Desktop sidebar ─────────────────────────────────────────────── */}
      <aside
        className="nx-sidebar"
        style={{ position: 'fixed', top: 0, left: 0, height: '100vh', width: 220, background: BRAND.bg, zIndex: 30, borderRight: `1px solid ${BRAND.border}`, boxShadow: '2px 0 16px rgba(0,0,0,0.15)' }}
      >
        <SidebarContent />
      </aside>

      {/* ── Mobile top bar ───────────────────────────────────────────────── */}
      <div
        className="nx-topbar"
        style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: BRAND.bg, borderBottom: `1px solid ${BRAND.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 40, boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, #16a34a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/>
            </svg>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#f0fdf4' }}>NatureXpress EUDR</span>
        </div>
        <button onClick={() => setOpen(o => !o)} style={{ background: BRAND.bgHover, border: `1px solid ${BRAND.border}`, borderRadius: 8, color: BRAND.text, cursor: 'pointer', padding: '6px 8px', display: 'flex', alignItems: 'center' }}>
          {open ? <Icons.Close /> : <Icons.Menu />}
        </button>
      </div>

      {/* Mobile overlay */}
      {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 30 }} className="nx-mobile-overlay" onClick={() => setOpen(false)} />}

      {/* Mobile drawer */}
      <aside
        className="nx-drawer"
        style={{ position: 'fixed', top: 0, left: 0, height: '100vh', width: 240, background: BRAND.bg, zIndex: 40, borderRight: `1px solid ${BRAND.border}`, transform: open ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.22s cubic-bezier(0.4,0,0.2,1)', boxShadow: '4px 0 24px rgba(0,0,0,0.3)' }}
      >
        <SidebarContent />
      </aside>

      <style>{`
        .nx-sidebar { display: flex; flex-direction: column; }
        .nx-topbar { display: none; }
        .nx-drawer { display: flex; flex-direction: column; }
        .nx-mobile-overlay { display: none; }
        @media (max-width: 1023px) {
          .nx-sidebar { display: none !important; }
          .nx-topbar { display: flex !important; }
          .nx-mobile-overlay { display: block !important; }
        }
        * { box-sizing: border-box; }
      `}</style>
    </>
  );
}
