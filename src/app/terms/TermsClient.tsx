'use client';

import LegalFooter from '@/components/LegalFooter';
import LegalHeader from '@/components/LegalHeader';

function SectionBadge({ label, color, bg, border }: { label: string; color: string; bg: string; border: string }) {
  return (
    <div style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, color, background: bg, border: `1px solid ${border}`, borderRadius: 100, padding: '4px 14px', marginBottom: 14, letterSpacing: '0.1em', textTransform: 'uppercase' as const, fontFamily: 'Inter,sans-serif' }}>
      {label}
    </div>
  );
}

function BulletList({ items, color = '#1a56db' }: { items: string[]; color?: string }) {
  return (
    <ul style={{ margin: '12px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((item, i) => (
        <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: '#374151' }}>
          <div style={{ width: 18, height: 18, borderRadius: '50%', background: `${color}18`, border: `1px solid ${color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
            <svg width="8" height="8" fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <span style={{ lineHeight: 1.7 }}>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────
export default function TermsPage() {
  const LAST_UPDATED = 'March 28, 2026';

  const SECTIONS = [
    'Introduction', 'Service Description', 'User Obligations', 'Payment Terms',
    'Data Ownership', 'Limitation of Liability', 'Refund Policy',
    'Intellectual Property', 'Termination', 'Governing Law',
  ];

  const PLANS = [
    { label: 'Free Plan',   detail: '3 shipments included — no payment required', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
    { label: 'Pro Plan',    detail: '₹4,999 / month — billed via Razorpay',      color: '#1a56db', bg: '#eff6ff', border: '#bfdbfe' },
    { label: 'Enterprise',  detail: 'Custom pricing — contact sales@naturexpress.in', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column', fontFamily: 'Inter,system-ui,sans-serif' }}>
      <LegalHeader active="Terms" />

      <main style={{ flex: 1 }}>

        {/* ── Hero ── */}
        <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 60%,#1e3fa3 100%)', padding: 'clamp(48px,7vw,80px) clamp(16px,4vw,48px)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.025) 1.5px, transparent 1.5px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 680, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 100, padding: '5px 14px', marginBottom: 20 }}>
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#93c5fd', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Legal Document</span>
            </div>
            <h1 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(30px,4.5vw,52px)', fontWeight: 900, color: '#fff', margin: '0 0 16px', letterSpacing: '-0.04em', lineHeight: 1.08 }}>
              Terms &{' '}
              <span style={{ background: 'linear-gradient(90deg,#93c5fd,#60a5fa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Conditions
              </span>
            </h1>
            <p style={{ fontSize: 'clamp(14px,1.6vw,16px)', color: '#93c5fd', lineHeight: 1.75, margin: '0 0 8px', maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
              Governing your use of the NatureXpress EUDR compliance platform
            </p>
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', margin: 0 }}>
              Effective: {LAST_UPDATED} · Pratwi Solutions Private Limited
            </p>
          </div>
        </section>

        {/* ── Quick-nav ── */}
        <section style={{ background: '#fff', borderBottom: '1px solid #f1f5f9', padding: '12px clamp(16px,4vw,48px)', overflowX: 'auto' }}>
          <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SECTIONS.map((s, i) => (
              <a key={s} href={`#s${i + 1}`}
                style={{ fontSize: 11, color: '#64748b', textDecoration: 'none', padding: '4px 10px', borderRadius: 6, border: '1px solid #e2e8f0', background: '#f8fafc', whiteSpace: 'nowrap', fontFamily: 'Inter,sans-serif', transition: 'all 0.15s' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = '#1a56db'; el.style.borderColor = '#bfdbfe'; el.style.background = '#eff6ff'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = '#64748b'; el.style.borderColor = '#e2e8f0'; el.style.background = '#f8fafc'; }}>
                {i + 1}. {s}
              </a>
            ))}
          </div>
        </section>

        {/* ── Content ── */}
        <div style={{ maxWidth: 960, margin: '0 auto', padding: 'clamp(40px,5vw,64px) clamp(16px,4vw,48px)' }}>

          {/* S1 — Introduction */}
          <section id="s1" style={{ marginBottom: 52 }}>
            <SectionBadge label="01 · Introduction" color="#1a56db" bg="#eff6ff" border="#bfdbfe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Agreement between you and NatureXpress</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)', fontSize: 14, color: '#374151', lineHeight: 1.85 }}>
              <p style={{ margin: '0 0 14px' }}>These Terms and Conditions ("Terms") govern your use of the NatureXpress EUDR compliance platform ("Service") operated by <strong style={{ color: '#0f172a' }}>Pratwi Solutions Private Limited</strong> ("Company", "we", "us"). By accessing or using the Service, you agree to be bound by these Terms.</p>
              <p style={{ margin: 0 }}>These Terms constitute a legally binding agreement. If you use the Service on behalf of an organisation, you represent that you have authority to bind that organisation to these Terms.</p>
            </div>
          </section>

          {/* S2 — Service Description */}
          <section id="s2" style={{ marginBottom: 52 }}>
            <SectionBadge label="02 · Service Description" color="#7c3aed" bg="#f5f3ff" border="#ddd6fe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>What the platform provides</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.85, margin: '0 0 16px' }}>NatureXpress provides a SaaS platform to help Indian agricultural exporters meet the requirements of <strong>EU Regulation 2023/1115 (EUDR)</strong>. The Service includes:</p>
              <BulletList color="#7c3aed" items={[
                'Bulk farmer data upload and management (CSV import with GPS validation)',
                'Satellite-based deforestation risk assessment against the Dec 31, 2020 EUDR baseline',
                'Automated generation of Due Diligence Statements (DDS)',
                'TRACES NT-compatible XML export ready for direct EU portal submission',
                'Compliance audit packages (PDF + timestamped evidence bundles)',
                'Supplier portal for direct farmer GPS collection via mobile',
                'AI-assisted compliance advisory (Claude — Pro plan and above)',
              ]} />
            </div>
          </section>

          {/* S3 — User Obligations */}
          <section id="s3" style={{ marginBottom: 52 }}>
            <SectionBadge label="03 · User Obligations" color="#059669" bg="#ecfdf5" border="#a7f3d0" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Your responsibilities</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.85, margin: '0 0 4px' }}>By using the Service, you represent, warrant, and agree that you will:</p>
              <BulletList color="#059669" items={[
                'Provide accurate, complete, and current information during registration and all subsequent use',
                'Upload only farmer data for which you hold legal processing authorisation under applicable data protection law',
                'Obtain informed consent from individual farmers before uploading their personal data',
                'Maintain the confidentiality of your account credentials and notify us immediately of any unauthorised access',
                'Verify the accuracy of all GPS coordinates and farm plot data prior to submission',
                'Review generated compliance documents before submitting them to EU authorities — you retain final legal responsibility',
                'Use the Service solely for lawful purposes and in compliance with EUDR and applicable Indian regulations',
                'Not reverse-engineer, decompile, reproduce, or distribute any part of the platform',
              ]} />
            </div>
          </section>

          {/* S4 — Payment Terms */}
          <section id="s4" style={{ marginBottom: 52 }}>
            <SectionBadge label="04 · Payment Terms" color="#b45309" bg="#fffbeb" border="#fde68a" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Pricing & billing</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 20 }}>
              {PLANS.map(p => (
                <div key={p.label} style={{ background: p.bg, border: `1px solid ${p.border}`, borderRadius: 14, padding: '18px 20px' }}>
                  <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: 14, color: p.color, fontFamily: 'Outfit,sans-serif' }}>{p.label}</p>
                  <p style={{ margin: 0, fontSize: 12, color: '#475569', lineHeight: 1.55 }}>{p.detail}</p>
                </div>
              ))}
            </div>
            <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', padding: '18px 22px', fontSize: 13, color: '#374151', lineHeight: 1.8 }}>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#0f172a' }}>Payment processing</strong> is handled entirely by Razorpay. We do not store card or banking credentials. Accepted methods: credit/debit cards, UPI, net banking.</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#0f172a' }}>GST:</strong> 18% GST applies to all paid plans per Indian tax regulations. A GST-compliant invoice is issued automatically after each payment.</p>
              <p style={{ margin: 0 }}><strong style={{ color: '#0f172a' }}>Pricing changes:</strong> We reserve the right to modify pricing with 30 days' advance notice. Active paid subscriptions are grandfathered until the next renewal cycle.</p>
            </div>
          </section>

          {/* S5 — Data Ownership */}
          <section id="s5" style={{ marginBottom: 52 }}>
            <SectionBadge label="05 · Data Ownership" color="#0ea5e9" bg="#ecfeff" border="#bae6fd" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Your data belongs to you</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              <BulletList color="#0ea5e9" items={[
                'You retain full ownership of all farmer data, shipment data, and business information uploaded to the platform',
                'We process your data solely to deliver the Service — we do not sell, license, or share it with third parties for marketing',
                'All data is stored in Supabase (AWS ap-south-1, Mumbai) with AES-256 encryption at rest and TLS 1.3 in transit',
                'Row-level security (RLS) enforces strict data isolation — no user can access another organisation\'s data',
                'Satellite verification uses publicly available Sentinel-2 geographic datasets — no proprietary farm data is transmitted externally',
              ]} />
            </div>
          </section>

          {/* S6 — Limitation of Liability */}
          <section id="s6" style={{ marginBottom: 52 }}>
            <SectionBadge label="06 · Limitation of Liability" color="#b45309" bg="#fffbeb" border="#fde68a" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Important legal disclaimer</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)' }}>
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '14px 18px', marginBottom: 16, fontSize: 13, color: '#92400e', lineHeight: 1.7 }}>
                <strong>Important:</strong> NatureXpress is a compliance assistance tool. The platform automates document generation and satellite verification based on the data you provide. Final legal responsibility for EUDR compliance rests with the exporter of record.
              </div>
              <p style={{ fontSize: 14, color: '#374151', margin: '0 0 8px' }}>The Company shall not be liable for:</p>
              <BulletList color="#b45309" items={[
                'Rejection of compliance documents by EU authorities where the underlying data you provided was inaccurate',
                'Satellite verification outcomes derived from incorrect GPS coordinates or outdated farm plot boundaries',
                'Business losses, shipment delays, or demurrage costs arising from documentation issues',
                'Regulatory changes to EUDR that alter compliance requirements after document generation',
                'Outages attributable to third-party providers (Razorpay, Supabase, Vercel)',
              ]} />
              <p style={{ fontSize: 13, color: '#64748b', margin: '16px 0 0', lineHeight: 1.7 }}>Our maximum aggregate liability shall not exceed the total fees paid by you in the three (3) months preceding the claim.</p>
            </div>
          </section>

          {/* S7 — Refund */}
          <section id="s7" style={{ marginBottom: 52 }}>
            <SectionBadge label="07 · Refund Policy" color="#059669" bg="#ecfdf5" border="#a7f3d0" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Refund conditions</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)', fontSize: 14, color: '#374151', lineHeight: 1.85 }}>
              <p style={{ margin: '0 0 12px' }}>Refunds may be issued within <strong>7 calendar days</strong> of purchase where the Service has not been utilised — meaning no documents downloaded, no satellite check run, and no DDS generated.</p>
              <p style={{ margin: '0 0 12px' }}>Once a compliance package has been generated and downloaded, refunds are not available as the deliverable has been fully provided.</p>
              <p style={{ margin: 0 }}>For disputes, contact <a href="mailto:support@naturexpress.in" style={{ color: '#1a56db', fontWeight: 600 }}>support@naturexpress.in</a> within the 7-day window. Full details in our <a href="/refund" style={{ color: '#1a56db', fontWeight: 600 }}>Refund Policy</a>.</p>
            </div>
          </section>

          {/* S8 — IP */}
          <section id="s8" style={{ marginBottom: 52 }}>
            <SectionBadge label="08 · Intellectual Property" color="#7c3aed" bg="#f5f3ff" border="#ddd6fe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Ownership of platform and documents</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)', fontSize: 14, color: '#374151', lineHeight: 1.85 }}>
              <p style={{ margin: '0 0 12px' }}>The NatureXpress platform — including its software, algorithms, TRACES NT generation logic, satellite verification pipeline, and UI design — is the exclusive intellectual property of Pratwi Solutions Private Limited, protected under Indian and international copyright law.</p>
              <p style={{ margin: 0 }}>Compliance documents <em>generated from your data</em> belong to you. The templates, XML schemas, generation methodology, and platform infrastructure remain the property of the Company.</p>
            </div>
          </section>

          {/* S9 — Termination */}
          <section id="s9" style={{ marginBottom: 52 }}>
            <SectionBadge label="09 · Termination" color="#ef4444" bg="#fef2f2" border="#fecaca" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Account suspension & closure</h2>
            <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(0,0,0,0.04)', fontSize: 14, color: '#374151', lineHeight: 1.85 }}>
              <p style={{ margin: '0 0 12px' }}>We reserve the right to suspend or terminate your account without notice for material breach of these Terms, fraudulent data upload, or conduct that creates legal risk for the Company or third parties.</p>
              <p style={{ margin: 0 }}>You may terminate your account at any time by contacting <a href="mailto:support@naturexpress.in" style={{ color: '#1a56db', fontWeight: 600 }}>support@naturexpress.in</a>. Your data will be deleted within 30 days of confirmed termination, subject to statutory retention obligations under Indian accounting law (7 years for transaction records).</p>
            </div>
          </section>

          {/* S10 — Governing Law */}
          <section id="s10" style={{ marginBottom: 52 }}>
            <SectionBadge label="10 · Governing Law" color="#1a56db" bg="#eff6ff" border="#bfdbfe" />
            <h2 style={{ fontFamily: 'Outfit,sans-serif', fontSize: 'clamp(20px,2.5vw,26px)', fontWeight: 800, color: '#0f172a', margin: '0 0 16px', letterSpacing: '-0.02em' }}>Jurisdiction & dispute resolution</h2>
            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 16, padding: 'clamp(20px,3vw,32px)', boxShadow: '0 1px 12px rgba(26,86,219,0.05)' }}>
              <p style={{ fontSize: 14, color: '#1e40af', lineHeight: 1.85, margin: '0 0 12px' }}>These Terms are governed by the laws of <strong>India</strong> — including the Information Technology Act 2000, the Consumer Protection Act 2019, and the Indian Contract Act 1872. Any disputes shall be subject to the exclusive jurisdiction of the courts in <strong>Indore, Madhya Pradesh, India</strong>.</p>
              <p style={{ fontSize: 13, color: '#3b82f6', lineHeight: 1.7, margin: 0 }}>For billing disputes or GST-related matters, Indian GST regulations and the Consumer Protection (E-Commerce) Rules 2020 apply. We encourage resolution through direct communication before formal proceedings.</p>
            </div>
          </section>

          {/* Contact CTA */}
          <section style={{ background: 'linear-gradient(135deg,#0d1f4e 0%,#162d75 100%)', borderRadius: 20, padding: 'clamp(28px,4vw,40px)', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1.5px, transparent 1.5px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
            <div style={{ position: 'relative' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: '#fff', fontFamily: 'Outfit,sans-serif' }}>Questions about these Terms?</h3>
              <p style={{ margin: '0 0 20px', fontSize: 13, color: '#93c5fd' }}>Our legal and support teams typically respond within 1 business day.</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
                {[
                  { label: 'Legal',   value: 'legal@naturexpress.in',   href: 'mailto:legal@naturexpress.in' },
                  { label: 'Support', value: 'support@naturexpress.in', href: 'mailto:support@naturexpress.in' },
                  { label: 'Phone',   value: '+91 80771 70715',          href: 'tel:+918077170715' },
                ].map(c => (
                  <div key={c.label}>
                    <p style={{ margin: '0 0 3px', fontSize: 10, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{c.label}</p>
                    <a href={c.href} style={{ fontSize: 13, color: '#e2e8f0', textDecoration: 'none', fontWeight: 600 }}>{c.value}</a>
                  </div>
                ))}
                <div>
                  <p style={{ margin: '0 0 3px', fontSize: 10, fontWeight: 700, color: '#60a5fa', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Registered Address</p>
                  <p style={{ fontSize: 12, color: '#93c5fd', margin: 0 }}>Vijay Nagar, Indore, Madhya Pradesh 452010, India</p>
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
