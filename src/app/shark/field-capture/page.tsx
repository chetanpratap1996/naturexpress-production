'use client';

import { useState } from 'react';
import {
  DeviceMobile,
  LinkSimple,
  Copy,
  Check,
  WifiSlash,
  MapPin,
  WhatsappLogo,
} from '@phosphor-icons/react';
import { SHARK_BRAND } from '@/lib/demoTenants/shark';

const P = SHARK_BRAND.primary;
const A = SHARK_BRAND.accent;

const INVITE_LINKS = [
  {
    id: 'inv-soy',
    group: 'Dewas ProTerra Soy FPO (MP)',
    channel: '/collect (Farmer Self-Submit)',
    url: 'https://eudr.naturexpress.in/collect/sample-shark-soy',
    submitted: '42 / 48 plots',
    status: 'active',
  },
  {
    id: 'inv-rub',
    group: 'Kottayam ISNR Rubber Dealers (KL)',
    channel: '/supplier-portal (Aggregator Upload)',
    url: 'https://eudr.naturexpress.in/supplier-portal?org=shark-demo',
    submitted: '18 / 20 estates',
    status: 'active',
  },
  {
    id: 'inv-coc',
    group: 'Plateaux Cocoa Cooperative (Togo)',
    channel: '/collect (Offline Mobile Form)',
    url: 'https://eudr.naturexpress.in/collect/sample-shark-cocoa',
    submitted: '11 / 15 co-op plots',
    status: 'pending',
  },
];

export default function SharkFieldCapturePage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [walking, setWalking] = useState(false);

  async function copyLink(url: string, id: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <div style={{ padding: '24px clamp(16px, 3vw, 32px) 36px', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: A, marginBottom: 4 }}>
          <DeviceMobile size={14} weight="duotone" />
          Offline PWA &amp; Zero-Login Intake Links
        </div>
        <h1 style={{ margin: '0 0 4px', fontFamily: 'var(--font-outfit, Outfit), sans-serif', fontSize: 'clamp(22px, 3vw, 26px)', fontWeight: 800, color: P, letterSpacing: '-0.02em' }}>
          Field Capture PWA &amp; Invite Links
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: '#526273' }}>
          Collect closed GPS polygons offline in remote villages and let suppliers or cooperatives submit plots with zero account setup.
        </p>
      </div>

      {/* Offline Field Capture Preview Card */}
      <section className="nx-grid-2">
        <div style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: P, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <DeviceMobile size={18} weight="duotone" color={A} />
              Offline Mobile GPS Walking Capture
            </h2>
            <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: SHARK_BRAND.accentTint, color: A, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <WifiSlash size={12} weight="bold" /> Offline-First PWA
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 12.5, color: '#526273', lineHeight: 1.5 }}>
            Field auditors walk the perimeter of any plot with zero mobile signal. Coordinates save locally in IndexedDB, auto-close into a valid RFC 7946 WGS 84 polygon, and sync when connectivity returns.
          </p>

          <div style={{ background: '#f4f7fa', border: '1px solid #dde5ee', borderRadius: 12, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Simulator Status</div>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: P, marginTop: 2 }}>
                {walking ? '● Recording perimeter vertices (demo)...' : 'Ready to capture WGS 84 boundary'}
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                {walking ? '3 vertices queued offline · Accuracy ±2.4 m' : 'Supports Android Chrome & iOS Safari PWA'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setWalking((w) => !w)}
              style={{ padding: '9px 14px', borderRadius: 9, border: 'none', background: walking ? '#b45309' : A, color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <MapPin size={14} weight="fill" />
              {walking ? 'Stop Demo Walk' : 'Preview GPS Walk'}
            </button>
          </div>

          <div style={{ fontSize: 11.5, color: '#64748b' }}>
            Live production route: <code style={{ color: P }}>/field-capture</code> (installable on field team phones)
          </div>
        </div>

        {/* Why Invite Links Matter */}
        <div style={{ background: `linear-gradient(135deg, ${P} 0%, ${A} 100%)`, borderRadius: 16, padding: '20px 22px', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#99f6e4', marginBottom: 6 }}>
              Zero-Friction Supplier Onboarding
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800 }}>No login needed for farmers or cooperatives.</h2>
            <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', lineHeight: 1.55 }}>
              Shark auditors send a WhatsApp or email invite link. Suppliers open it on any phone, pin their farm or upload a KML/Excel sheet, and plots appear directly in Shark&apos;s review queue.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 11.5, fontWeight: 700 }}>
            <span style={{ padding: '4px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.16)' }}>/collect</span>
            <span style={{ padding: '4px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.16)' }}>/supplier-portal</span>
            <span style={{ padding: '4px 10px', borderRadius: 99, background: 'rgba(255,255,255,0.16)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <WhatsappLogo size={13} weight="fill" /> WhatsApp Share
            </span>
          </div>
        </div>
      </section>

      {/* Invite Links Table */}
      <section style={{ background: '#fff', border: '1px solid #dde5ee', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 800, color: P, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <LinkSimple size={16} weight="duotone" color={A} />
            Sample Active Supplier &amp; Farmer Invite Links
          </h2>
          <span style={{ fontSize: 11, color: '#64748b' }}>Illustrative preview links</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {INVITE_LINKS.map((item) => (
            <div
              key={item.id}
              style={{ padding: '14px 18px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
            >
              <div style={{ minWidth: 0, flex: '1 1 280px' }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: P }}>{item.group}</div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{item.channel} · {item.submitted}</div>
                <code style={{ display: 'block', fontSize: 10.5, color: A, marginTop: 4, wordBreak: 'break-all' }}>{item.url}</code>
              </div>
              <button
                type="button"
                onClick={() => void copyLink(item.url, item.id)}
                style={{ padding: '7px 12px', borderRadius: 8, border: `1px solid ${SHARK_BRAND.accentBorder}`, background: SHARK_BRAND.accentTint, color: P, fontSize: 11.5, fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
              >
                {copiedId === item.id ? <Check size={13} weight="bold" color={A} /> : <Copy size={13} weight="duotone" color={A} />}
                {copiedId === item.id ? 'Copied' : 'Copy Link'}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
