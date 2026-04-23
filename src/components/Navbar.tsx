'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';

// ─── All icons white on dark bg, sized 18px, Heroicon style ──────────────────
const Icon = {
  Dashboard: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  Ship: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h20M6 20l1-7h10l1 7M3 9l9-5 9 5M12 4v8" /><path d="M8 13v-2m8 2v-2" /></svg>,
  Farmer: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="7" r="3" /><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2" /><path d="M17 9l2 1.5M7 9l-2 1.5" /></svg>,
  Document: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>,
  Handshake: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>,
  Team: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  Gear: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>,
  Upload: () => <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>,
  Rocket: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2" /><path d="M12 8L9.5 10.5c-.83.83-.83 2.17 0 3l1 1c.83.83 2.17.83 3 0L16 12" /><path d="M14 3s3 2 5 5c-2 3-5 5-8 6L8 11c1-3 3-6 6-8z" /><circle cx="11" cy="13" r="1" fill="currentColor" /></svg>,
  Out: () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>,
  Menu: () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>,
  X: () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>,
  Chevron: () => <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>,
};

const NAV = [
  { href: '/dashboard', label: 'Dashboard', Icon: Icon.Dashboard },
  { href: '/shipments/list', label: 'Shipments', Icon: Icon.Ship },
  { href: '/farmers', label: 'Farmers', Icon: Icon.Farmer },
  { href: '/dds', label: 'DDS', Icon: Icon.Document },
  { href: '/suppliers', label: 'Suppliers', Icon: Icon.Handshake },
  { href: '/team', label: 'Team', Icon: Icon.Team },
  { href: '/settings', label: 'Settings', Icon: Icon.Gear },
];

// Navy blue palette — matches landing page blue brand
const S = {
  bg: '#0f1e3d',   // deep navy
  hover: '#162548',   // navy hover
  active: '#1a56db',   // brand blue
  activeSh: 'rgba(26,86,219,0.35)',
  border: '#1e3055',
  text: '#c8d8f5',   // light blue-white
  muted: '#6b83b0',
  logo: '#60a5fa',
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useApp();
  const [open, setOpen] = useState(false);

  if (!user) return null;

  const active = (href: string) => href === '/dashboard' ? pathname === href : pathname.startsWith(href);

  const planChip: Record<string, [string, string]> = {
    Free: ['#1e3a5f', '#93c5fd'],
    Basic: ['#1e3a5f', '#60a5fa'],
    Pro: ['#3b0764', '#d8b4fe'],
    Enterprise: ['#78350f', '#fcd34d'],
  };
  const [chipBg, chipText] = planChip[user.plan] ?? planChip.Free;

  const Sidebar = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── Logo area ──── */}
      <div style={{ padding: '20px 16px 16px', borderBottom: `1px solid ${S.border}` }}>
        {/* Actual logo image */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <img
            src="/images/naturexpress-eudr-logo.png"
            alt="NatureXpress EUDR"
            width={148}
            height={36}
            style={{ height: 36, width: 'auto', objectFit: 'contain', display: 'block' }}
            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>

        {/* User chip */}
        <div style={{ background: S.hover, border: `1px solid ${S.border}`, borderRadius: 10, padding: '9px 12px', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s', cursor: 'pointer' }}
          onMouseEnter={e => { e.currentTarget.style.background = '#1e3055'; e.currentTarget.style.borderColor = '#2a4a8a'; }}
          onMouseLeave={e => { e.currentTarget.style.background = S.hover; e.currentTarget.style.borderColor = S.border; }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg, #1a56db, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
            {(user.companyName || user.email || 'U').charAt(0).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: '#e2ebff', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 90 }}>
              {user.companyName || user.email}
            </p>
            <span style={{ fontSize: 9, fontWeight: 700, background: chipBg, color: chipText, padding: '2px 6px', borderRadius: 5, lineHeight: 1, letterSpacing: '0.02em' }}>
              {user.plan}
            </span>
          </div>
        </div>
      </div>

      {/* ── Nav ──────────── */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '16px 12px' }}>
        {NAV.map(({ href, label, Icon: NavIcon }) => {
          const isActive = active(href);
          return (
            <button key={href}
              onClick={() => { router.push(href); setOpen(false); }}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 11px', borderRadius: 8, border: 'none', cursor: 'pointer',
                marginBottom: 2, textAlign: 'left', transition: 'all 0.13s',
                background: isActive ? S.active : 'transparent',
                color: isActive ? '#ffffff' : S.text,
                fontWeight: isActive ? 600 : 400, fontSize: 13,
                boxShadow: isActive ? `0 2px 12px ${S.activeSh}` : 'none',
              }}
              onMouseEnter={e => { if (!isActive) { const el = e.currentTarget; el.style.background = S.hover; el.style.color = '#e2ebff'; } }}
              onMouseLeave={e => { if (!isActive) { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = S.text; } }}
            >
              {/* Icon always visible — white on dark */}
              <span style={{ flexShrink: 0, opacity: isActive ? 1 : 0.85, color: isActive ? '#ffffff' : '#a8c0e8' }}>
                <NavIcon />
              </span>
              <span style={{ flex: 1 }}>{label}</span>
              {isActive && <span style={{ opacity: 0.7 }}><Icon.Chevron /></span>}
            </button>
          );
        })}

        {/* Upload CTA */}
        <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${S.border}` }}>
          <button
            onClick={() => { router.push('/farmers/upload'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 8, border: `1px dashed #2a4a8a`, background: 'rgba(59,130,246,0.08)', color: '#60a5fa', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.13s', marginBottom: 6 }}
            onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(59,130,246,0.15)'; el.style.borderStyle = 'solid'; }}
            onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'rgba(59,130,246,0.08)'; el.style.borderStyle = 'dashed'; }}
          >
            <span style={{ color: '#60a5fa' }}><Icon.Upload /></span>
            Upload farmers
          </button>
          
          <button
            id="nx-tour-supplier-btn"
            onClick={() => { router.push('/suppliers'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, padding: '10px 12px', borderRadius: 8, border: `1px solid ${S.border}`, background: 'transparent', color: '#a8c0e8', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.13s' }}
            onMouseEnter={e => { const el = e.currentTarget; el.style.background = S.hover; el.style.color = '#ffffff'; }}
            onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = '#a8c0e8'; }}
          >
            <span style={{ color: '#a8c0e8' }}><Icon.Team /></span>
            Invite Field Staff
          </button>
        </div>
      </nav>

      {/* ── Bottom ─────── */}
      <div style={{ padding: '16px 12px', borderTop: `1px solid ${S.border}` }}>
        {user.plan === 'Free' && (
          <button
            onClick={() => { router.push('/upgrade'); setOpen(false); }}
            style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '9px 12px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #1a56db, #3b82f6)', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', marginBottom: 6, boxShadow: '0 2px 10px rgba(26,86,219,0.35)' }}
          >
            <Icon.Rocket /> Upgrade plan
          </button>
        )}
        <button
          onClick={() => { logout(); setOpen(false); }}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', borderRadius: 8, border: 'none', background: 'transparent', color: S.muted, fontSize: 12, cursor: 'pointer', transition: 'all 0.13s' }}
          onMouseEnter={e => { const el = e.currentTarget; el.style.background = 'rgba(239,68,68,0.1)'; el.style.color = '#fca5a5'; }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = S.muted; }}
        >
          <Icon.Out /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside style={{ position: 'fixed', top: 0, left: 0, height: '100vh', width: 220, background: S.bg, zIndex: 30, borderRight: `1px solid ${S.border}`, boxShadow: '2px 0 20px rgba(0,0,0,0.2)' }} className="nx-desk">
        <Sidebar />
      </aside>

      {/* Mobile topbar */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: S.bg, borderBottom: `1px solid ${S.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 40 }} className="nx-mob-bar">
        <img src="/images/naturexpress-eudr-logo.png" alt="NatureXpress" width={130} height={32} style={{ height: 32, width: 'auto', objectFit: 'contain', display: 'block' }} />
        <button id="nx-hamburger" onClick={() => setOpen(o => !o)} style={{ background: S.hover, border: `1px solid ${S.border}`, borderRadius: 8, color: '#a8c0e8', cursor: 'pointer', padding: '6px 8px', display: 'flex', alignItems: 'center' }}>
          {open ? <Icon.X /> : <Icon.Menu />}
        </button>
      </div>

      {open && <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 30 }} onClick={() => setOpen(false)} className="nx-overlay" />}

      <aside style={{ position: 'fixed', top: 0, left: 0, height: '100vh', width: 240, background: S.bg, zIndex: 40, borderRight: `1px solid ${S.border}`, transform: open ? 'translateX(0)' : 'translateX(-100%)', transition: 'transform 0.2s ease', boxShadow: '4px 0 24px rgba(0,0,0,0.3)' }} className="nx-drawer">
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
