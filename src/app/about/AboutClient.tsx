'use client';

import LegalFooter from '@/components/LegalFooter';
import LegalHeader from '@/components/LegalHeader';

// ─── Data ──────────────────────────────────────────────────────────────────────
const STATS = [
  { val: '1,200+', label: 'Farmers Verified',   color: '#1a56db' },
  { val: '340+',   label: 'DDS Generated',       color: '#7c3aed' },
  { val: '98.6%',  label: 'Compliance Rate',     color: '#16a34a' },
  { val: '48h',    label: 'Avg. DDS Delivery',   color: '#0ea5e9' },
];

const PRINCIPLES = [
  { title: 'Deforestation-free trade',  desc: 'EUDR exists for a reason. We believe Indian exporters should be part of the solution — not excluded by compliance complexity.' },
  { title: 'Farmer-first design',       desc: 'Every feature is built around the practical reality of managing hundreds of smallholder farms with inconsistent documentation.' },
  { title: 'Data privacy as default',   desc: 'Your farmer data and business records are yours. We process them only to deliver the Service. We never sell or share them.' },
  { title: 'Operational clarity',       desc: 'Complex EU regulations made actionable in 4 steps. We remove ambiguity so you can focus on your shipment, not legal interpretation.' },
];

const STEPS = [
  { num: '01', color: '#1a56db', bg: '#eff6ff', title: 'Upload Farmer Data',      desc: 'Import GPS coordinates via CSV. Every field validated instantly — lat/lon range, area, crop type. Errors flagged before you proceed.' },
  { num: '02', color: '#7c3aed', bg: '#f5f3ff', title: 'Satellite Verification',  desc: 'Each farm plot cross-checked against Sentinel-2 imagery at the Dec 31, 2020 EUDR baseline. Deforestation risk scored automatically.' },
  { num: '03', color: '#0ea5e9', bg: '#ecfeff', title: 'Generate DDS + XML',       desc: 'One click produces your Due Diligence Statement and TRACES NT-ready XML. No manual formatting. No XML knowledge required.' },
  { num: '04', color: '#16a34a', bg: '#ecfdf5', title: 'Submit & Stay Compliant', desc: 'Upload directly to EU TRACES NT. Share your satellite-verified certificate with buyers. Full audit trail retained for 7 years.' },
];

const WHY = [
  { title: 'Real satellite data',       badge: 'Accurate',       badgeColor: '#1a56db', badgeBg: '#eff6ff', desc: 'Sentinel-2 imagery verification at GPS polygon level — not estimates. Results include confidence scores and evidence bundles for EU auditors.' },
  { title: 'TRACES NT native format',   badge: 'Compatible',     badgeColor: '#7c3aed', badgeBg: '#f5f3ff', desc: 'XML export matches the exact TRACES NT schema. No manual re-formatting. Upload directly to the EU portal without intermediaries.' },
  { title: 'Complete audit package',    badge: 'Audit-ready',    badgeColor: '#059669', badgeBg: '#ecfdf5', desc: 'Every DDS includes timestamped satellite evidence, GPS polygons, and an exportable PDF audit report — what EU regulators and buyers ask for.' },
  { title: 'Built for Indian scale',    badge: 'Scalable',       badgeColor: '#0ea5e9', badgeBg: '#ecfeff', desc: 'Designed around 50–5,000 smallholder farms. Bulk CSV import, mobile GPS collection via supplier portal, and batch satellite processing.' },
  { title: 'Replaces the consultant',   badge: 'Cost-efficient', badgeColor: '#d97706', badgeBg: '#fffbeb', desc: 'What a compliance consultant charges ₹45,000/month for — and does imperfectly — the platform delivers in under 48 hours. Correctly.' },
  { title: 'Predictable pricing',       badge: 'Transparent',    badgeColor: '#16a34a', badgeBg: '#f0fdf4', desc: 'Flat monthly pricing from ₹4,999. No per-shipment surprises. Free plan for 3 shipments. Pro scales to 200 shipments and 5,000 farmers.' },
];

const COMPANY_INFO = [
  { label: 'Legal Name',     value: 'Pratwi Solutions Private Limited' },
  { label: 'Operating As',   value: 'NatureXpress' },
  { label: 'Founded',        value: '2025' },
  { label: 'Headquarters',   value: 'Vijay Nagar, Indore, MP 452010' },
  { label: 'Phone',          value: '+91 80771 70715', href: 'tel:+918077170715' },
  { label: 'Email',          value: 'hello@naturexpress.in', href: 'mailto:hello@naturexpress.in' },
  { label: 'Sales',          value: 'sales@naturexpress.in', href: 'mailto:sales@naturexpress.in' },
  { label: 'Support',        value: 'support@naturexpress.in', href: 'mailto:support@naturexpress.in' },
];

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function AboutPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', flexDirection: 'column', fontFamily: 'Inter,system-ui,sans-serif' }}>
      <style>{`
        .ab-stats-grid   { display:grid; grid-template-columns:repeat(4,1fr); gap:0; }
        .ab-mission-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:56px; align-items:start; }
        .ab-company-grid { display:grid; grid-template-columns:minmax(0,1.4fr) minmax(0,1fr); gap:52px; align-items:start; }
        @media(max-width:767px){
          .ab-stats-grid   { grid-template-columns:repeat(2,1fr); }
          .ab-mission-grid { grid-template-columns:1fr; gap:32px; }
          .ab-company-grid { grid-template-columns:1fr; gap:32px; }
        }
        @media(max-width:479px){
          .ab-stats-grid { grid-template-columns:repeat(2,1fr); }
        }
      `}</style>
      <LegalHeader active="About" />

      <main style={{ flex: 1 }}>

        {/* ── Hero ── */}
        <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 50%,#1e3fa3 100%)', padding: 'clamp(60px,8vw,108px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '60%', height: '130%', background: 'radial-gradient(ellipse, rgba(96,165,250,0.13) 0%, transparent 70%)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1.5px, transparent 1.5px)', backgroundSize: '30px 30px', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 760, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 100, padding: '6px 16px', marginBottom: 24 }}>
              <span style={{ fontSize: 13 }}>🇮🇳</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#93c5fd', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Made in India · Built for Global Markets</span>
            </div>
            <h1 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(32px,5vw,62px)', fontWeight: 900, color: '#fff', margin: '0 0 20px', letterSpacing: '-0.04em', lineHeight: 1.06 }}>
              EUDR compliance, solved<br />
              <span style={{ background: 'linear-gradient(90deg,#93c5fd,#34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                for Indian exporters
              </span>
            </h1>
            <p style={{ fontSize: 'clamp(15px,1.7vw,18px)', color: '#93c5fd', lineHeight: 1.78, margin: '0 0 36px', maxWidth: 580, marginLeft: 'auto', marginRight: 'auto' }}>
              NatureXpress was built to solve a single problem: Indian coffee, cocoa, and soya exporters were losing EU market access because EUDR compliance was too complex, too slow, and too expensive. We automated the hardest parts.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/signup" style={{ padding: '13px 28px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 12, fontSize: 14, fontWeight: 700, textDecoration: 'none', boxShadow: '0 6px 24px rgba(26,86,219,0.55)', display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'Outfit,sans-serif' }}>
                Start Free — 3 Shipments Included
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </a>
              <a href="mailto:sales@naturexpress.in?subject=Demo Request" style={{ padding: '13px 24px', background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 12, fontSize: 14, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.22)', fontFamily: 'Inter,sans-serif' }}>
                Request a Demo
              </a>
            </div>
          </div>
        </section>

        {/* ── Stats ── */}
        <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: 'clamp(28px,4vw,48px) clamp(16px,4vw,48px)' }}>
          <div className="ab-stats-grid" style={{ maxWidth: 960, margin: '0 auto' }}>
            {STATS.map((s, i) => (
              <div key={s.label} style={{ textAlign: 'center', padding: '12px 8px', borderRight: i < 3 ? '1px solid #f1f5f9' : 'none' }}>
                <p style={{ margin: '0 0 6px', fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,3.5vw,40px)', fontWeight: 900, color: s.color, letterSpacing: '-0.03em', lineHeight: 1 }}>{s.val}</p>
                <p style={{ margin: 0, fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Mission ── */}
        <section style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div className="ab-mission-grid">
              <div>
                <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color: '#1a56db', background: '#eff6ff', border: '1px solid #dbeafe', borderRadius: 100, padding: '4px 14px', marginBottom: 18, letterSpacing: '0.1em', textTransform: 'uppercase' as const }}>
                  Our Mission
                </div>
                <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3vw,38px)', fontWeight: 800, color: '#0f172a', margin: '0 0 20px', letterSpacing: '-0.03em', lineHeight: 1.22 }}>
                  Every Indian exporter deserves EU market access
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14, color: '#475569', lineHeight: 1.85 }}>
                  <p style={{ margin: 0 }}>The EU Deforestation Regulation (EUDR — EU 2023/1115) requires exporters of coffee, cocoa, soya, timber, and other commodities to provide satellite-verified proof of deforestation-free sourcing. Enforcement began December 30, 2025.</p>
                  <p style={{ margin: 0 }}>For most Indian exporters, navigating this meant months of consultant fees, WhatsApp chaos collecting GPS from hundreds of farmers, and submitting documentation in XML formats nobody understood.</p>
                  <p style={{ margin: 0, color: '#0f172a', fontWeight: 700 }}>We automated the entire pipeline — from GPS collection to TRACES NT submission — so exporters spend hours, not months, on compliance.</p>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ margin: '0 0 4px', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Core Principles</p>
                {PRINCIPLES.map(p => (
                  <div key={p.title} style={{ background: '#fff', border: '1px solid #e8ecf4', borderRadius: 14, padding: '16px 18px', display: 'flex', gap: 12, transition: 'all 0.2s', cursor: 'default' }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#bfdbfe'; el.style.boxShadow = '0 6px 20px rgba(26,86,219,0.08)'; el.style.transform = 'translateX(4px)'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#e8ecf4'; el.style.boxShadow = ''; el.style.transform = ''; }}>
                    <div style={{ width: 4, borderRadius: 2, background: 'linear-gradient(180deg,#1a56db,#3b82f6)', flexShrink: 0 }} />
                    <div>
                      <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{p.title}</p>
                      <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.65 }}>{p.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── How It Works ── */}
        <section style={{ background: '#0f172a', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 52 }}>
              <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color: '#4338ca', background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 100, padding: '4px 14px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase' as const }}>
                How It Works
              </div>
              <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3vw,40px)', fontWeight: 800, color: '#fff', margin: '0 0 12px', letterSpacing: '-0.03em' }}>
                From CSV to TRACES NT in 4 steps
              </h2>
              <p style={{ fontSize: 15, color: '#475569', margin: 0 }}>Fastest path from your farmer spreadsheet to an EU-accepted DDS.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 16 }}>
              {STEPS.map((step, i) => (
                <div key={step.num} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: '24px 20px', transition: 'all 0.2s', cursor: 'default' }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(255,255,255,0.07)'; el.style.borderColor = `${step.color}44`; el.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(255,255,255,0.04)'; el.style.borderColor = 'rgba(255,255,255,0.08)'; el.style.transform = ''; }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                    <div style={{ width: 38, height: 38, borderRadius: '50%', background: `${step.color}22`, border: `1px solid ${step.color}55`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontFamily: 'Outfit,sans-serif', fontSize: 11, fontWeight: 800, color: step.color }}>{step.num}</span>
                    </div>
                    {i < 3 && <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />}
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 14, fontWeight: 700, color: '#f1f5f9', fontFamily: 'Outfit,sans-serif' }}>{step.title}</h3>
                  <p style={{ margin: 0, fontSize: 12, color: '#475569', lineHeight: 1.75 }}>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Why NatureXpress ── */}
        <section style={{ background: 'linear-gradient(180deg,#f8faff 0%,#fff 100%)', padding: 'clamp(56px,7vw,88px) clamp(16px,4vw,48px)' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color: '#7c3aed', background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 100, padding: '4px 14px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase' as const }}>
                Why NatureXpress
              </div>
              <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(24px,3vw,40px)', fontWeight: 800, color: '#0f172a', margin: '0 0 12px', letterSpacing: '-0.03em' }}>
                Built for the operational reality of Indian exports
              </h2>
              <p style={{ fontSize: 15, color: '#64748b', margin: 0, maxWidth: 560, marginLeft: 'auto', marginRight: 'auto' }}>
                Not another generic compliance tool. Built specifically around how Indian coffee and agricultural exporters actually work.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 16 }}>
              {WHY.map(item => (
                <div key={item.title}
                  style={{ background: '#fff', border: '1px solid #e8ecf4', borderRadius: 16, padding: '22px 24px', transition: 'all 0.2s', cursor: 'default' }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#bfdbfe'; el.style.boxShadow = '0 8px 32px rgba(26,86,219,0.1)'; el.style.transform = 'translateY(-3px)'; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#e8ecf4'; el.style.boxShadow = ''; el.style.transform = ''; }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{item.title}</h3>
                    <span style={{ fontSize: 10, fontWeight: 700, color: item.badgeColor, background: item.badgeBg, padding: '3px 9px', borderRadius: 6, whiteSpace: 'nowrap', flexShrink: 0 }}>{item.badge}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b', lineHeight: 1.7 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Company Info ── */}
        <section style={{ background: '#f8fafc', padding: 'clamp(48px,6vw,80px) clamp(16px,4vw,48px)', borderTop: '1px solid #f1f5f9' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div className="ab-company-grid">
              <div>
                <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 100, padding: '4px 14px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase' as const }}>
                  The Company
                </div>
                <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(22px,2.5vw,32px)', fontWeight: 800, color: '#0f172a', margin: '0 0 20px', letterSpacing: '-0.02em' }}>About Pratwi Solutions</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14, color: '#475569', lineHeight: 1.85 }}>
                  <p style={{ margin: 0 }}><strong style={{ color: '#0f172a' }}>Pratwi Solutions Private Limited</strong> (operating as NatureXpress) is an Indian technology company specialising in regulatory compliance automation for agricultural exporters.</p>
                  <p style={{ margin: 0 }}>We operate the NatureXpress EUDR compliance platform — the first purpose-built EUDR SaaS for the Indian export market. The platform processes GPS data for smallholder farms, runs satellite verification against the EUDR deforestation baseline, and generates audit-grade compliance documentation.</p>
                  <p style={{ margin: 0 }}>We are headquartered in Indore, Madhya Pradesh, and serve exporters across Karnataka, Kerala, Tamil Nadu, Andhra Pradesh, and Madhya Pradesh.</p>
                </div>
                <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  <a href="/signup" style={{ padding: '11px 22px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 10, fontSize: 13, fontWeight: 700, textDecoration: 'none', fontFamily: 'Outfit,sans-serif' }}>
                    Start Free Trial
                  </a>
                  <a href="mailto:sales@naturexpress.in?subject=Demo Request" style={{ padding: '11px 20px', background: '#fff', color: '#374151', borderRadius: 10, fontSize: 13, fontWeight: 600, textDecoration: 'none', border: '1px solid #e2e8f0', fontFamily: 'Inter,sans-serif' }}>
                    Talk to Sales
                  </a>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: '0 0 8px', fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Company Details</p>
                {COMPANY_INFO.map(item => (
                  <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: '#fff', borderRadius: 10, border: '1px solid #e8ecf4', gap: 12 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', flexShrink: 0, fontFamily: 'Inter,sans-serif' }}>{item.label}</span>
                    {item.href
                      ? <a href={item.href} style={{ fontSize: 12, color: '#1a56db', textDecoration: 'none', fontFamily: 'Inter,sans-serif', fontWeight: 600 }}>{item.value}</a>
                      : <span style={{ fontSize: 12, color: '#0f172a', fontFamily: 'Inter,sans-serif', textAlign: 'right' as const }}>{item.value}</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Testimonial strip ── */}
        <section style={{ background: '#fff', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', padding: 'clamp(32px,4vw,48px) clamp(16px,4vw,48px)' }}>
          <div style={{ maxWidth: 960, margin: '0 auto', textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 700, margin: '0 0 20px' }}>Trusted by Indian exporters</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
              {['Karnataka Coffee Exporters', 'Kerala Cardamom Guild', 'Tamil Nadu Agro Trade', 'MP Soya Exporters Assoc.', 'Coorg Coffee Co-op'].map(name => (
                <span key={name} style={{ padding: '8px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 100, fontSize: 12, color: '#475569', fontFamily: 'Inter,sans-serif', fontWeight: 500 }}>{name}</span>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 50%,#1e3fa3 100%)', padding: 'clamp(60px,7vw,88px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 580, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 100, padding: '5px 14px', marginBottom: 20 }}>
              <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#34d399', letterSpacing: '0.1em' }}>FREE PLAN AVAILABLE — NO CREDIT CARD</span>
            </div>
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(26px,4vw,44px)', fontWeight: 900, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
              Ready to file your first DDS?
            </h2>
            <p style={{ fontSize: 15, color: '#93c5fd', margin: '0 0 36px', lineHeight: 1.75 }}>
              Free plan includes 3 shipments. No credit card required. Setup takes under 5 minutes.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/signup"
                style={{ padding: '14px 32px', background: 'linear-gradient(135deg,#1a56db,#3b82f6)', color: '#fff', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none', boxShadow: '0 6px 28px rgba(26,86,219,0.55)', fontFamily: 'Outfit,sans-serif', display: 'inline-flex', alignItems: 'center', gap: 8 }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 10px 32px rgba(26,86,219,0.65)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.transform = ''; el.style.boxShadow = '0 6px 28px rgba(26,86,219,0.55)'; }}>
                Start Free — 3 Shipments
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </a>
              <a href="mailto:sales@naturexpress.in" style={{ padding: '14px 24px', background: 'rgba(255,255,255,0.08)', color: '#fff', borderRadius: 12, fontSize: 14, fontWeight: 600, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.22)', fontFamily: 'Inter,sans-serif' }}>
                Talk to Sales
              </a>
            </div>
          </div>
        </section>

      </main>

      <LegalFooter />
    </div>
  );
}
