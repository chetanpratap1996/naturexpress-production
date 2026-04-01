'use client';

// Shared enterprise footer — matches homepage (LandingClient) footer exactly.
// Responsive via CSS classes defined in <style> below.

import React from 'react';
import { SUPPORT_HOURS } from '@/lib/support-hours';

const PLATFORM_LINKS = [
  { label: 'Features',         href: '/#platform' },
  { label: 'How It Works',     href: '/#how-it-works' },
  { label: 'EUDR Compliance',  href: '/#faq' },
  { label: 'Pricing',          href: '/pricing' },
  { label: 'Request Demo',     href: 'mailto:sales@naturexpress.in?subject=Demo%20Request' },
];

const COMPANY_LINKS = [
  { label: 'About Us',          href: '/about' },
  { label: 'Privacy Policy',    href: '/privacy' },
  { label: 'Terms & Conditions',href: '/terms' },
  { label: 'Refund Policy',     href: '/refund' },
  { label: 'Contact',           href: '/contact' },
];

const RESOURCE_LINKS = [
  { label: 'EUDR Compliance Guide', href: '/blog/eudr-compliance-indian-coffee-exporters-2026' },
  { label: 'Pricing & Plans',       href: '/pricing' },
  { label: 'About NatureXpress',    href: '/about' },
  { label: 'Contact Support',       href: '/contact' },
  { label: 'Support Email',         href: 'mailto:support@naturexpress.in' },
];

const LINK_COLS = [
  { title: 'Platform',  links: PLATFORM_LINKS },
  { title: 'Company',   links: COMPANY_LINKS },
  { title: 'Resources', links: RESOURCE_LINKS },
];

const TRUST_BADGES = [
  {
    text: 'AES-256',
    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  },
  {
    text: 'GDPR',
    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  },
  {
    text: 'EU 2023/1115',
    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  },
];

const BOTTOM_BADGES = [
  {
    text: 'Data encrypted end-to-end',
    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  },
  {
    text: 'Hosted on secure infrastructure',
    icon: <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>,
  },
];

export default function Footer() {
  return (
    <>
      <style>{`
        .sh-footer-grid { display:grid; grid-template-columns:2.4fr 1fr 1fr 1fr; gap:48px; padding-bottom:48px; border-bottom:1px solid #1e293b; }
        @media(max-width:1023px){ .sh-footer-grid { grid-template-columns:1fr 1fr; gap:36px; } }
        @media(max-width:639px){  .sh-footer-grid { grid-template-columns:1fr; gap:28px; } }
      `}</style>

      <footer style={{ background: '#070e1a', padding: 'clamp(48px,6vw,72px) clamp(16px,4vw,48px) 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto' }}>

          <div className="sh-footer-grid">

            {/* ── Brand column ── */}
            <div>
              {/* Logo — inverted for dark background */}
              <img
                src="/images/naturexpress-eudr-logo.png"
                alt="NatureXpress EUDR"
                width={156}
                height={38}
                style={{ height: 38, width: 'auto', marginBottom: 16, filter: 'brightness(0) invert(1)', opacity: 0.85, display: 'block' }}
                onError={e => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                  const fallback = img.nextSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = 'block';
                }}
              />
              <span style={{ display: 'none', fontSize: 18, fontWeight: 800, color: '#e2e8f0', letterSpacing: '-0.02em', fontFamily: "'Outfit',sans-serif", marginBottom: 16 }}>
                NatureXpress EUDR
              </span>

              <p style={{ fontSize: 13, lineHeight: 1.75, color: '#475569', margin: '0 0 20px', maxWidth: 290, fontFamily: 'Inter,sans-serif' }}>
                Enabling frictionless global trade through EUDR compliance intelligence. Built for Indian coffee, cocoa, and soy exporters.
              </p>

              {/* Address */}
              <p style={{ fontSize: 11, fontWeight: 600, color: '#334155', margin: '0 0 4px', fontFamily: 'Inter,sans-serif', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Pratwi Solutions Pvt. Ltd. (NatureXpress)
              </p>
              <p style={{ fontSize: 12, color: '#334155', margin: '0 0 18px', fontFamily: 'Inter,sans-serif', lineHeight: 1.6 }}>
                Vijay Nagar, Indore<br />Madhya Pradesh 452010, India
              </p>

              {/* Founder direct contact */}
              <div style={{ background: 'rgba(26,86,219,0.07)', border: '1px solid rgba(26,86,219,0.18)', borderRadius: 10, padding: '10px 14px', marginBottom: 20, display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 9, fontWeight: 700, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.12em', fontFamily: 'Inter,sans-serif' }}>
                  Founder Direct Contact
                </span>
                <a
                  href="tel:+918077170715"
                  style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', textDecoration: 'none', fontFamily: 'Outfit,sans-serif', letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: 7, transition: 'color 0.15s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#e2e8f0'; }}
                >
                  <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.72a16 16 0 0 0 6.37 6.37l.91-.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                  +91 80771 70715
                </a>
                <span style={{ fontSize: 10, color: '#334155', fontFamily: 'Inter,sans-serif' }}>{SUPPORT_HOURS.short}</span>
              </div>

              {/* Trust badges */}
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {TRUST_BADGES.map(b => (
                  <span
                    key={b.text}
                    style={{ fontSize: 10, color: '#475569', background: '#0f172a', padding: '5px 10px', borderRadius: 7, border: '1px solid #1e293b', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'Inter,sans-serif', cursor: 'default', transition: 'border-color 0.15s, color 0.15s' }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#334155'; el.style.color = '#93c5fd'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#1e293b'; el.style.color = '#475569'; }}
                  >
                    {b.icon} {b.text}
                  </span>
                ))}
              </div>
            </div>

            {/* ── Link columns ── */}
            {LINK_COLS.map(col => (
              <div key={col.title}>
                <p style={{ fontSize: 10, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.12em', margin: '0 0 18px', fontFamily: 'Inter,sans-serif' }}>
                  {col.title}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {col.links.map(l => (
                    <a
                      key={l.label}
                      href={l.href}
                      style={{ fontSize: 13, color: '#475569', textDecoration: 'none', transition: 'color 0.15s', fontFamily: 'Inter,sans-serif', display: 'flex', alignItems: 'center', gap: 5 }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#93c5fd'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}
                    >
                      {l.label}
                      {l.href.startsWith('mailto:') && (
                        <svg width="9" height="9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4, flexShrink: 0 }}>
                          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                        </svg>
                      )}
                    </a>
                  ))}
                </div>
              </div>
            ))}

          </div>

          {/* ── Bottom bar ── */}
          <div style={{ padding: '20px 0 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
            <p style={{ fontSize: 12, color: '#1e293b', margin: 0, fontFamily: 'Inter,sans-serif' }}>
              © 2026 Pratwi Solutions Private Limited. All Rights Reserved.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              {BOTTOM_BADGES.map(item => (
                <span key={item.text} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#1e293b', fontFamily: 'Inter,sans-serif' }}>
                  <span style={{ color: '#334155' }}>{item.icon}</span>
                  {item.text}
                </span>
              ))}
            </div>
          </div>

        </div>
      </footer>
    </>
  );
}
