'use client';

import LegalFooter from '@/components/LegalFooter';
import LegalHeader from '@/components/LegalHeader';

// ─── Reusable components ───────────────────────────────────────────────────────
function SectionBadge({ label, color, bg, border }: { label: string; color: string; bg: string; border: string }) {
  return (
    <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color, background: bg, border: `1px solid ${border}`, borderRadius: 100, padding: '4px 14px', marginBottom: 16, letterSpacing: '0.1em', textTransform: 'uppercase' as const, fontFamily: 'Inter,sans-serif' }}>
      {label}
    </div>
  );
}

function CheckItem({ text, color = '#059669' }: { text: string; color?: string }) {
  return (
    <li style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', background: '#f0fdf4', borderRadius: 9, fontSize: 13, color: '#166534', listStyle: 'none' }}>
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}><polyline points="20 6 9 17 4 12"/></svg>
      {text}
    </li>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function PrivacyPage() {
  const LAST_UPDATED = 'March 28, 2026';

  const AT_A_GLANCE = [
    { icon: '🔒', title: 'AES-256 Encrypted', desc: 'Data encrypted at rest · TLS 1.3 in transit' },
    { icon: '🚫', title: 'Never Sold', desc: 'Your data is never sold or shared for marketing' },
    { icon: '🇮🇳', title: 'India-hosted', desc: 'AWS ap-south-1 (Mumbai) primary storage' },
    { icon: '✓', title: 'Your Rights', desc: 'Access, export, or delete your data anytime' },
  ];

  const USE_CASES = [
    { title: 'Service Delivery', desc: 'Satellite verification, DDS generation, TRACES NT XML' },
    { title: 'Account Management', desc: 'Authentication, plan enforcement, usage metering' },
    { title: 'Communication', desc: 'Transaction emails, compliance updates, invoices' },
    { title: 'Legal Compliance', desc: 'GST invoicing, Indian tax records, regulatory obligations' },
    { title: 'Security & Fraud', desc: 'Detecting unauthorised access, maintaining audit trails' },
    { title: 'Platform Improvement', desc: 'Anonymised usage analytics to improve features' },
  ];

  const SUB_PROCESSORS = [
    { name: 'Supabase',          role: 'Database, file storage, auth',   data: 'All platform data',             compliance: 'SOC 2 Type II · GDPR' },
    { name: 'Razorpay',          role: 'Payment processing',              data: 'Transaction data only',         compliance: 'PCI DSS L1 · RBI' },
    { name: 'Resend',            role: 'Transactional email delivery',    data: 'Email addresses + content',     compliance: 'GDPR compliant' },
    { name: 'Vercel',            role: 'Platform hosting & CDN',          data: 'Server logs only',              compliance: 'SOC 2 · ISO 27001' },
    { name: 'Anthropic (Claude)', role: 'AI advisory — Pro plan only',   data: 'Anonymised shipment context',   compliance: 'Enterprise DPA' },
  ];

  const RETENTION = [
    { type: 'Account data',           period: 'Active account + 30 days post-termination' },
    { type: 'Farmer & shipment data', period: '7 years (GST & Indian accounting obligation)' },
    { type: 'Payment records',        period: '7 years (Income Tax Act requirement)' },
    { type: 'Audit logs',             period: '3 years (security & compliance)' },
    { type: 'Usage analytics',        period: 'Anonymised, retained indefinitely' },
  ];

  const RIGHTS = [
    { right: 'Right to Access',      desc: 'Obtain a complete copy of all data we hold about you' },
    { right: 'Right to Rectification', desc: 'Correct inaccurate or incomplete personal data' },
    { right: 'Right to Erasure',     desc: 'Request deletion of your data (subject to retention obligations)' },
    { right: 'Right to Portability', desc: 'Receive your data in machine-readable format (JSON / CSV)' },
    { right: 'Right to Restrict',    desc: 'Limit processing while a dispute is under review' },
    { right: 'Right to Object',      desc: 'Object to processing for legitimate interests or analytics' },
  ];

  const SECURITY_CHECKS = [
    'TLS 1.3 encryption for all data in transit (HTTPS strictly enforced)',
    'AES-256 encryption for all data at rest via Supabase',
    'Row-level security (RLS) — no cross-tenant data access is possible',
    'Passwords hashed with bcrypt (never stored in plaintext)',
    'Immutable audit logs for all data access and modifications',
    'No NatureXpress employee accesses user data without explicit authorisation and logging',
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column', fontFamily: 'Inter,system-ui,sans-serif' }}>
      <style>{`
        .pr-subproc-row { display:grid; grid-template-columns:140px 1fr 1fr auto; gap:16px; align-items:center; padding:14px 20px; font-size:12px; }
        @media(max-width:767px){ .pr-subproc-row { grid-template-columns:1fr 1fr; row-gap:6px; } }
        @media(max-width:479px){ .pr-subproc-row { grid-template-columns:1fr; } }
      `}</style>
      <LegalHeader active="Privacy" />

      <main style={{ flex: 1 }}>

        {/* ── Hero ── */}
        <section style={{ background: 'linear-gradient(135deg,#064e3b 0%,#065f46 50%,#047857 100%)', padding: 'clamp(48px,7vw,80px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 680, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 100, padding: '5px 14px', marginBottom: 20 }}>
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="#6ee7b7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#6ee7b7', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Privacy Policy</span>
            </div>
            <h1 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(30px,4.5vw,52px)', fontWeight: 900, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.04em', lineHeight: 1.08 }}>
              Your data, protected<br />
              <span style={{ background: 'linear-gradient(90deg,#6ee7b7,#34d399)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                by design
              </span>
            </h1>
            <p style={{ fontSize: 'clamp(14px,1.6vw,16px)', color: '#a7f3d0', lineHeight: 1.75, margin: '0 0 8px', maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
              How NatureXpress collects, uses, and protects your data — plain English, no jargon.
            </p>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', margin: 0 }}>
              Effective: {LAST_UPDATED} · Pratwi Solutions Private Limited
            </p>
          </div>
        </section>

        {/* ── At a glance strip ── */}
        <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: 'clamp(20px,3vw,32px) clamp(16px,4vw,48px)' }}>
          <div style={{ maxWidth: 960, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16 }}>
            {AT_A_GLANCE.map(item => (
              <div key={item.title} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', background: '#f8fafc', borderRadius: 12, border: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: 20, flexShrink: 0 }}>{item.icon}</span>
                <div>
                  <p style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{item.title}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Main content ── */}
        <div style={{ maxWidth: 960, margin: '0 auto', padding: 'clamp(40px,5vw,64px) clamp(16px,4vw,48px)' }}>

          {/* 01 — Intro */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="01 · Introduction" color="#059669" bg="#ecfdf5" border="#a7f3d0" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Scope & Applicability</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.85, margin: '0 0 14px' }}>
                <strong style={{ color: '#0f172a' }}>Pratwi Solutions Private Limited</strong> ("NatureXpress", "we", "us") operates the EUDR compliance platform at eudr.naturexpress.in. This Privacy Policy explains what data we collect, why we collect it, how we protect it, and the rights you hold over it.
              </p>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.85, margin: 0 }}>
                This policy aligns with India's <strong>Digital Personal Data Protection Act 2023 (DPDPA)</strong> and the <strong>Information Technology Act 2000</strong>, and references GDPR principles for EU-based users and their supply-chain data. It applies to all users of the platform.
              </p>
            </div>
          </section>

          {/* 02 — Data We Collect */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="02 · Data We Collect" color="#1a56db" bg="#eff6ff" border="#bfdbfe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>What information we process</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                {
                  color: '#1a56db', bg: '#eff6ff', title: 'Account & Business Information',
                  items: ['Company name, registered address, and GSTIN', 'Contact person name, email address, and phone number', 'Subscription plan and billing history'],
                },
                {
                  color: '#059669', bg: '#ecfdf5', title: 'Farmer Data — Uploaded by You',
                  items: ['Farmer names and village / district / state details', 'GPS coordinates (latitude / longitude) and farm plot boundaries', 'Land area (hectares), crop type, and survey / plot numbers', 'Any additional fields included in your CSV upload'],
                  note: 'Your responsibility: You must obtain lawful consent from farmers before uploading their personal data. NatureXpress acts as a data processor on your behalf.',
                },
                {
                  color: '#7c3aed', bg: '#f5f3ff', title: 'Technical & Usage Data',
                  items: ['Login timestamps, session tokens, and IP address (security purposes)', 'Features accessed and actions performed (platform improvement)', 'Browser type, device, and OS (debugging and compatibility)'],
                },
                {
                  color: '#0ea5e9', bg: '#ecfeff', title: 'Payment Data',
                  items: ['We do not store card or banking credentials — payments processed entirely by Razorpay', 'We receive from Razorpay: transaction ID, amount, status, and timestamp only'],
                },
              ].map(block => (
                <div key={block.title} style={{ background: '#fff', borderRadius: 14, border: '1px solid #e8ecf4', padding: '20px 22px', boxShadow: '0 1px 6px rgba(0,0,0,0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: block.color, flexShrink: 0 }} />
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{block.title}</p>
                  </div>
                  <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {block.items.map((item, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, color: '#475569' }}>
                        <span style={{ width: 5, height: 5, borderRadius: '50%', background: block.color, flexShrink: 0, marginTop: 6 }} />
                        {item}
                      </li>
                    ))}
                  </ul>
                  {block.note && (
                    <div style={{ marginTop: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '8px 12px', fontSize: 12, color: '#92400e' }}>
                      <strong>Note:</strong> {block.note}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 03 — How We Use Your Data */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="03 · Data Usage" color="#7c3aed" bg="#f5f3ff" border="#ddd6fe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>How we use your data</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 12 }}>
              {USE_CASES.map((u, i) => (
                <div key={u.title} style={{ background: '#fff', borderRadius: 14, border: '1px solid #e8ecf4', padding: '18px 20px', transition: 'all 0.2s' }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#ddd6fe'; el.style.boxShadow = '0 6px 24px rgba(124,58,237,0.08)'; el.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#e8ecf4'; el.style.boxShadow = ''; el.style.transform = ''; }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: '#7c3aed', fontFamily: 'Outfit,sans-serif' }}>0{i + 1}</span>
                  </div>
                  <p style={{ margin: '0 0 5px', fontWeight: 700, fontSize: 13, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{u.title}</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>{u.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 04 — Sub-processors */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="04 · Sub-processors" color="#0ea5e9" bg="#ecfeff" border="#bae6fd" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Trusted third-party providers</h2>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px', lineHeight: 1.7 }}>We use the following sub-processors to operate the platform. Each is bound by data processing agreements and independent security certifications.</p>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              {SUB_PROCESSORS.map((s, i) => (
                <div key={s.name} className="pr-subproc-row" style={{ borderBottom: i < SUB_PROCESSORS.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                  <span style={{ fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{s.name}</span>
                  <span style={{ color: '#64748b' }}>{s.role}</span>
                  <span style={{ color: '#64748b' }}>{s.data}</span>
                  <span style={{ background: '#ecfdf5', color: '#059669', borderRadius: 6, padding: '3px 9px', fontWeight: 600, fontSize: 10, textAlign: 'center' as const, whiteSpace: 'nowrap' }}>{s.compliance}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 05 — Security */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="05 · Data Security" color="#059669" bg="#ecfdf5" border="#a7f3d0" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>How we protect your data</h2>
            <ul style={{ margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {SECURITY_CHECKS.map((item, i) => <CheckItem key={i} text={item} />)}
            </ul>
          </section>

          {/* 06 — Retention */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="06 · Retention" color="#b45309" bg="#fffbeb" border="#fde68a" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>How long we keep your data</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>
              {RETENTION.map(r => (
                <div key={r.type} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '14px 16px' }}>
                  <p style={{ margin: '0 0 5px', fontSize: 12, fontWeight: 700, color: '#0f172a', fontFamily: 'Outfit,sans-serif' }}>{r.type}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b', lineHeight: 1.55 }}>{r.period}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 07 — Your Rights */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="07 · Your Rights" color="#059669" bg="#ecfdf5" border="#a7f3d0" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 8px', letterSpacing: '-0.02em' }}>Control your data</h2>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 20px' }}>
              Email <a href="mailto:privacy@naturexpress.in" style={{ color: '#059669', fontWeight: 600 }}>privacy@naturexpress.in</a> to exercise any of these rights. We respond within 30 days.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 10 }}>
              {RIGHTS.map(item => (
                <div key={item.right} style={{ background: '#fff', borderRadius: 12, border: '1px solid #d1fae5', padding: '14px 16px' }}>
                  <p style={{ margin: '0 0 5px', fontSize: 12, fontWeight: 700, color: '#059669', fontFamily: 'Outfit,sans-serif' }}>{item.right}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b', lineHeight: 1.55 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 08 — GDPR */}
          <section style={{ marginBottom: 56 }}>
            <SectionBadge label="08 · GDPR & International Transfers" color="#1a56db" bg="#eff6ff" border="#bfdbfe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>For EU-based operators</h2>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 14, padding: '20px 24px', fontSize: 13, lineHeight: 1.8, color: '#1e40af' }}>
              NatureXpress processes personal data under the legal basis of <strong>contract performance</strong> and <strong>legitimate interests</strong>. International data transfers to Supabase (AWS Mumbai) comply with Standard Contractual Clauses (SCCs) under GDPR Chapter V. A Data Processing Agreement (DPA) is available on request at{' '}
              <a href="mailto:privacy@naturexpress.in" style={{ color: '#1a56db', fontWeight: 600 }}>privacy@naturexpress.in</a>.
            </div>
          </section>

          {/* Contact CTA */}
          <section style={{ background: 'linear-gradient(135deg,#064e3b 0%,#065f46 100%)', borderRadius: 20, padding: 'clamp(28px,4vw,40px)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1.5px, transparent 1.5px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
            <div style={{ position: 'relative' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>Privacy questions?</h3>
              <p style={{ margin: '0 0 20px', fontSize: 13, color: '#a7f3d0' }}>Our data protection team responds within 1 business day.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
                {[
                  { label: 'Privacy', value: 'privacy@naturexpress.in', href: 'mailto:privacy@naturexpress.in' },
                  { label: 'DPO',     value: 'dpo@naturexpress.in',     href: 'mailto:dpo@naturexpress.in' },
                  { label: 'Phone',   value: '+91 80771 70715',          href: 'tel:+918077170715' },
                ].map(c => (
                  <div key={c.label}>
                    <p style={{ margin: '0 0 3px', fontSize: 10, fontWeight: 700, color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{c.label}</p>
                    <a href={c.href} style={{ fontSize: 13, color: '#d1fae5', textDecoration: 'none', fontWeight: 600 }}>{c.value}</a>
                  </div>
                ))}
                <div>
                  <p style={{ margin: '0 0 3px', fontSize: 10, fontWeight: 700, color: '#6ee7b7', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Registered Address</p>
                  <p style={{ fontSize: 12, color: '#a7f3d0', margin: 0 }}>Pratwi Solutions Private Limited<br />Vijay Nagar, Indore, MP 452010, India</p>
                </div>
              </div>
            </div>
          </section>

        </div>
      </main>

      <LegalFooter />
    </div>
  );
}
