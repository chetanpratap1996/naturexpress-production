'use client';

// Shared header for legal/marketing sub-pages (Terms, Privacy, About, etc.)
// Matches homepage navbar: white background, image logo, same font system.

import Link from 'next/link';
import BrandLogo from '@/components/BrandLogo';

const NAV_LINKS = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms',   href: '/terms' },
  { label: 'About',   href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export default function LegalHeader({ active }: { active: 'Privacy' | 'Terms' | 'About' | string }) {
  return (
    <header style={{
      background: 'rgba(255,255,255,0.98)',
      borderBottom: '1px solid #e2e8f0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      boxShadow: '0 1px 4px rgba(10,22,40,0.06)',
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        padding: '0 clamp(16px,4vw,48px)',
        height: 68,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
      }}>

        {/* Logo — same BrandLogo as homepage navbar */}
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <BrandLogo />
        </Link>

        {/* Nav */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {NAV_LINKS.map(l => (
            <a
              key={l.label}
              href={l.href}
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: active === l.label ? '#0f4c3a' : '#374151',
                textDecoration: 'none',
                padding: '7px 14px',
                borderRadius: 8,
                background: active === l.label ? '#eaf2ee' : 'transparent',
                border: active === l.label ? '1px solid #cce0d6' : '1px solid transparent',
                transition: 'all 0.15s',
                fontFamily: 'Inter,sans-serif',
                whiteSpace: 'nowrap' as const,
              }}
              onMouseEnter={e => {
                if (active !== l.label) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.color = '#0f4c3a';
                  el.style.background = '#f7f7f4';
                }
              }}
              onMouseLeave={e => {
                if (active !== l.label) {
                  const el = e.currentTarget as HTMLElement;
                  el.style.color = '#374151';
                  el.style.background = 'transparent';
                }
              }}
            >
              {l.label}
            </a>
          ))}

          <a
            href="/login"
            style={{
              marginLeft: 4,
              fontSize: 13,
              fontWeight: 600,
              color: '#0f4c3a',
              textDecoration: 'none',
              padding: '7px 16px',
              borderRadius: 8,
              border: '1px solid #cce0d6',
              background: '#eaf2ee',
              fontFamily: 'Inter,sans-serif',
              whiteSpace: 'nowrap' as const,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#d8e8e0'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#eaf2ee'; }}
          >
            Log In
          </a>

          <a
            href="/signup"
            style={{
              marginLeft: 4,
              fontSize: 13,
              fontWeight: 700,
              color: '#fff',
              background: '#0f4c3a',
              padding: '8px 18px',
              borderRadius: 8,
              textDecoration: 'none',
              fontFamily: 'Inter,sans-serif',
              whiteSpace: 'nowrap' as const,
              boxShadow: '0 2px 10px rgba(15,76,58,0.28)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-1px)'; el.style.background = '#0b3b2d'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.background = '#0f4c3a'; }}
          >
            Start Free →
          </a>
        </nav>

      </div>
    </header>
  );
}
