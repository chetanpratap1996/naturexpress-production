import type { Metadata } from 'next';
import Link from 'next/link';

// ─────────────────────────────────────────────────────────────────────────────
// SEO Metadata — fully optimised for "EUDR compliance India coffee" keywords
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: 'EUDR Compliance for Indian Coffee Exporters: Complete 2026 Guide | NatureXpress',
  description:
    'India exports $1.28 billion of coffee to the EU annually. New EUDR deadline is December 30, 2026. Complete step-by-step guide: GPS farm mapping, Due Diligence Statements, TRACES NT XML — everything Indian coffee exporters need.',
  keywords: [
    'EUDR compliance India',
    'EUDR coffee India',
    'coffee exporter EUDR India',
    'EUDR deadline 2026 India',
    'due diligence statement India coffee',
    'EUDR Karnataka coffee',
    'EUDR Coorg coffee',
    'EUDR Wayanad coffee',
    'TRACES NT XML India',
    'EUDR smallholder farmers India',
    'EU deforestation regulation coffee India',
    'EUDR compliance guide India',
  ],
  authors: [{ name: 'NatureXpress Team' }],
  metadataBase: new URL('https://eudr.naturexpress.in'),
  alternates: {
    canonical: 'https://eudr.naturexpress.in/blog/eudr-compliance-indian-coffee-exporters-2026',
  },
  openGraph: {
    title: 'EUDR Compliance for Indian Coffee Exporters: Complete 2026 Guide',
    description:
      "India's $1.28B EU coffee market is at risk. EUDR deadline: December 30, 2026. Step-by-step guide for Indian exporters — GPS mapping, DDS generation, TRACES NT XML.",
    url: 'https://eudr.naturexpress.in/blog/eudr-compliance-indian-coffee-exporters-2026',
    siteName: 'NatureXpress EUDR',
    locale: 'en_IN',
    type: 'article',
    publishedTime: '2026-03-18T00:00:00.000Z',
    authors: ['NatureXpress Team'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EUDR Compliance for Indian Coffee Exporters: 2026 Guide',
    description:
      'New EUDR deadline: December 30, 2026. Everything Indian coffee exporters need — GPS mapping, DDS, TRACES NT XML.',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// JSON-LD: Article structured data — helps Google show rich results
// ─────────────────────────────────────────────────────────────────────────────

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'EUDR Compliance for Indian Coffee Exporters: Complete 2026 Guide',
  description:
    'India exports $1.28 billion of coffee to the EU and the EUDR deadline is December 30, 2026. Complete guide for Indian coffee exporters on GPS mapping, Due Diligence Statements, and TRACES NT XML submission.',
  author: {
    '@type': 'Organization',
    name: 'NatureXpress',
    url: 'https://eudr.naturexpress.in',
  },
  publisher: {
    '@type': 'Organization',
    name: 'Pratwi Solutions Private Limited (NatureXpress)',
    url: 'https://eudr.naturexpress.in',
  },
  datePublished: '2026-03-18',
  dateModified: '2026-03-18',
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': 'https://eudr.naturexpress.in/blog/eudr-compliance-indian-coffee-exporters-2026',
  },
  about: [
    { '@type': 'Thing', name: 'EUDR compliance' },
    { '@type': 'Thing', name: 'Indian coffee exporters' },
    { '@type': 'Thing', name: 'EU Deforestation Regulation' },
    { '@type': 'Thing', name: 'Due Diligence Statement' },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
// Styles (inline to keep single-file)
// ─────────────────────────────────────────────────────────────────────────────

const styles = {
  page: { maxWidth: '780px', margin: '0 auto', padding: '2rem 1.5rem 4rem', fontFamily: 'sans-serif', color: '#1e293b', lineHeight: '1.75' } as React.CSSProperties,
  breadcrumb: { fontSize: '13px', color: '#64748b', marginBottom: '2rem', display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' as const },
  tag: { display: 'inline-block', fontSize: '12px', fontWeight: 600, color: '#1d4ed8', background: '#dbeafe', padding: '3px 10px', borderRadius: '4px', marginBottom: '1.25rem' },
  h1: { fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 800, lineHeight: 1.2, marginBottom: '1rem', color: '#0f172a' },
  meta: { fontSize: '14px', color: '#64748b', marginBottom: '2rem', paddingBottom: '1.5rem', borderBottom: '1px solid #e2e8f0' },
  intro: { fontSize: '18px', fontWeight: 500, color: '#334155', marginBottom: '2rem', lineHeight: 1.7 },
  h2: { fontSize: '24px', fontWeight: 800, color: '#0f172a', marginTop: '3rem', marginBottom: '1rem', paddingBottom: '0.5rem', borderBottom: '2px solid #e2e8f0' },
  h3: { fontSize: '18px', fontWeight: 700, color: '#0f172a', marginTop: '2rem', marginBottom: '0.75rem' },
  p: { marginBottom: '1.25rem', color: '#334155' },
  table: { width: '100%', borderCollapse: 'collapse' as const, marginBottom: '1.5rem', fontSize: '14px' },
  th: { background: '#f1f5f9', padding: '10px 14px', textAlign: 'left' as const, fontWeight: 700, color: '#0f172a', borderBottom: '2px solid #e2e8f0' },
  td: { padding: '10px 14px', borderBottom: '1px solid #e2e8f0', color: '#334155' },
  ul: { paddingLeft: '1.5rem', marginBottom: '1.25rem' },
  li: { marginBottom: '0.6rem', color: '#334155' },
  ol: { paddingLeft: '1.5rem', marginBottom: '1.25rem' },
  blockquote: { borderLeft: '4px solid #1d4ed8', paddingLeft: '1.25rem', margin: '1.5rem 0', color: '#475569', fontStyle: 'italic' as const },
  callout: { background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '1.25rem 1.5rem', margin: '2rem 0' },
  calloutWarn: { background: '#fef9c3', border: '1px solid #fde047', borderRadius: '10px', padding: '1.25rem 1.5rem', margin: '2rem 0' },
  calloutRed: { background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '1.25rem 1.5rem', margin: '2rem 0' },
  checklist: { listStyle: 'none', paddingLeft: 0, marginBottom: '1.25rem' },
  checkItem: { display: 'flex', gap: '10px', marginBottom: '0.6rem', alignItems: 'flex-start', color: '#334155' },
  cta: { background: '#1d4ed8', color: '#fff', borderRadius: '12px', padding: '2.5rem 2rem', textAlign: 'center' as const, margin: '3rem 0' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Page Component
// ─────────────────────────────────────────────────────────────────────────────

export default function EUDRIndiaCoffeeGuide2026() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article style={styles.page}>

        {/* Breadcrumb */}
        <nav style={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/" style={{ color: '#1d4ed8', textDecoration: 'none' }}>Home</Link>
          <span>›</span>
          <Link href="/blog" style={{ color: '#1d4ed8', textDecoration: 'none' }}>Blog</Link>
          <span>›</span>
          <span>EUDR Guide 2026</span>
        </nav>

        {/* Category tag */}
        <div style={styles.tag}>EUDR Compliance</div>

        {/* Title */}
        <h1 style={styles.h1}>
          EUDR Compliance for Indian Coffee Exporters: Complete 2026 Guide
        </h1>

        {/* Meta */}
        <div style={styles.meta}>
          By <strong>NatureXpress Team</strong> · March 18, 2026 · 12 min read
        </div>

        {/* Intro */}
        <p style={styles.intro}>
          India is the world&apos;s sixth-largest coffee producer, and nearly <strong>70% of its coffee — worth $1.28 billion —
          goes to European markets</strong> like Italy, Belgium, and Germany. That market is now under serious threat.
        </p>

        <p style={styles.p}>
          The <strong>EU Deforestation Regulation (EUDR)</strong>, formally known as Regulation (EU) 2023/1115,
          requires every coffee shipment entering the EU to be proven deforestation-free — traced to the exact farm
          plot, verified by satellite data, and covered by a legally binding Due Diligence Statement (DDS).
        </p>

        <div style={styles.callout}>
          <strong>Updated deadline (confirmed December 2025):</strong><br />
          Large and medium exporters: <strong>December 30, 2026</strong><br />
          Small and micro enterprises: <strong>June 30, 2027</strong><br />
          <br />
          The delay gives Indian exporters more time — but does not reduce the requirements. GPS data still needs
          to be collected. Farmers still need to be onboarded. DDS statements still need to be submitted.
        </div>

        {/* Section 1 */}
        <h2 style={styles.h2}>What Is EUDR and Why Does It Apply to Indian Coffee?</h2>

        <p style={styles.p}>
          The EU Deforestation Regulation was adopted in June 2023. Its goal: goods sold in Europe must not come
          from land that was deforested after <strong>December 31, 2020</strong>. Coffee is one of seven commodities
          covered, alongside cocoa, palm oil, soy, rubber, wood, and cattle.
        </p>

        <p style={styles.p}>
          The EU accounts for an estimated <strong>30–40% of global coffee-linked deforestation</strong>. That is why
          Brussels acted. And because India exports the majority of its coffee to Europe, every Indian exporter —
          from large estates in Coorg to smallholder cooperatives in Wayanad — falls within the regulation&apos;s reach.
        </p>

        <div style={styles.calloutRed}>
          <strong>If you cannot prove EUDR compliance, your coffee will be blocked at the EU border.</strong><br /><br />
          Non-compliance penalties include fines of up to <strong>4% of total annual EU turnover</strong>,
          confiscation of goods, and public naming of non-compliant companies.
        </div>

        {/* Section 2 */}
        <h2 style={styles.h2}>The Updated EUDR Deadline: What Changed in 2026</h2>

        <p style={styles.p}>
          The original EUDR enforcement date was December 30, 2024. After significant pushback from industry and
          producing nations, it was delayed to December 2025, and then officially confirmed again to:
        </p>

        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Company Size</th>
              <th style={styles.th}>EUDR Deadline</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style={styles.td}>Large and medium operators</td><td style={{ ...styles.td, fontWeight: 700, color: '#1d4ed8' }}>December 30, 2026</td></tr>
            <tr><td style={styles.td}>Small and micro enterprises (SMEs)</td><td style={{ ...styles.td, fontWeight: 700, color: '#1d4ed8' }}>June 30, 2027</td></tr>
          </tbody>
        </table>

        <h3 style={styles.h3}>What has been simplified:</h3>
        <ul style={styles.ul}>
          <li style={styles.li}>Only the <strong>first EU operator</strong> placing coffee on the market needs to submit a full DDS — downstream traders no longer need separate statements</li>
          <li style={styles.li}>Small and micro primary operators may submit a <strong>one-off simplified declaration</strong> instead of a full DDS per shipment</li>
          <li style={styles.li}>A mandatory simplification review by the European Commission is due on <strong>April 30, 2026</strong></li>
        </ul>

        <h3 style={styles.h3}>What has NOT changed:</h3>
        <ul style={styles.ul}>
          <li style={styles.li}>Farm-level GPS coordinates are still mandatory</li>
          <li style={styles.li}>Deforestation-free proof required back to December 31, 2020</li>
          <li style={styles.li}>Satellite verification per farm plot is still needed</li>
          <li style={styles.li}>Legal compliance in India must still be demonstrated</li>
        </ul>

        <div style={styles.calloutWarn}>
          <strong>The delay is extra time to collect data — not a reason to wait.</strong> GPS collection across
          hundreds of smallholder farms takes months. Exporters who start in early 2026 will be ready. Those who
          start in October 2026 will not.
        </div>

        {/* Section 3 */}
        <h2 style={styles.h2}>Why EUDR Is Especially Challenging for Indian Coffee</h2>

        <p style={styles.p}>
          India&apos;s coffee sector is structurally different from Brazil or Vietnam. Understanding these differences
          explains why compliance requires a dedicated approach.
        </p>

        <h3 style={styles.h3}>1. Over 99% of farmers are smallholders</h3>
        <p style={styles.p}>
          India has approximately 3.8 lakh (380,000) coffee farmers. Nearly all farm less than 2 hectares. Most do
          not have digital land records, GPS-mapped boundaries, or formal farm ownership documentation. Yet EUDR
          requires GPS coordinates for every plot.
        </p>

        <h3 style={styles.h3}>2. Informal land tenure</h3>
        <p style={styles.p}>
          Many smallholder farmers in Karnataka, Kerala, and Tamil Nadu operate on inherited land with unclear
          documentation. Proving legal compliance with local land laws is significantly harder when land records
          are fragmented or outdated.
        </p>

        <h3 style={styles.h3}>3. Supply chain mixing</h3>
        <p style={styles.p}>
          Indian coffee cooperatives and exporters routinely blend beans from hundreds of small farmers into single
          shipments. EUDR prohibits mixing coffee of unknown origin. Every lot must be traced to specific farms
          with verified GPS data — no blind spots allowed.
        </p>

        <h3 style={styles.h3}>4. Remote farming locations</h3>
        <p style={styles.p}>
          Coorg, Chikkamagaluru, Wayanad, and the Nilgiris are India&apos;s primary coffee belts. Many farms are in
          areas with limited internet connectivity, making digital onboarding of farmers a logistical challenge.
        </p>

        {/* Section 4 */}
        <h2 style={styles.h2}>The 3 Core EUDR Requirements for Coffee Exporters</h2>

        <p style={styles.p}>
          Every shipment of coffee entering the EU must satisfy three requirements. Failing any one means non-compliance.
        </p>

        <h3 style={styles.h3}>Requirement 1: Deforestation-Free</h3>
        <p style={styles.p}>
          Coffee must be grown on land not deforested after <strong>December 31, 2020</strong>. Verified using
          Sentinel-2 satellite imagery cross-referenced against Global Forest Watch and other deforestation databases.
          This is not a self-declaration — independent satellite verification is mandatory.
        </p>

        <h3 style={styles.h3}>Requirement 2: Legal Compliance</h3>
        <p style={styles.p}>
          The coffee must be legally produced in India — legal land tenure, labor laws followed, and state
          environmental regulations met. For Karnataka (India&apos;s largest coffee-producing state), this involves
          compliance with the Karnataka Land Revenue Act and applicable forest boundary rules.
        </p>

        <h3 style={styles.h3}>Requirement 3: Due Diligence Statement (DDS)</h3>
        <p style={styles.p}>
          Before placing coffee on the EU market, a DDS must be submitted to EU TRACES NT. It must include:
        </p>
        <ul style={styles.ul}>
          <li style={styles.li}>Commodity description and HS code</li>
          <li style={styles.li}>Country of origin and GPS geolocation for every farm plot</li>
          <li style={styles.li}>Quantity and weight of the shipment</li>
          <li style={styles.li}>Supplier and supply chain documentation</li>
          <li style={styles.li}>Formal declaration that the product is deforestation-free</li>
          <li style={styles.li}>DDS reference number from the EU information system</li>
        </ul>

        {/* Section 5 */}
        <h2 style={styles.h2}>Step-by-Step: How Indian Coffee Exporters Can Become EUDR Compliant</h2>

        <h3 style={styles.h3}>Step 1: Map Your Supply Chain</h3>
        <p style={styles.p}>
          List every supplier and farmer. For each: name, contact details, village, district, state, estimated
          farm area, and any land documentation. This is your baseline — every subsequent step depends on it.
        </p>

        <h3 style={styles.h3}>Step 2: Collect GPS Coordinates from Every Farm</h3>
        <p style={styles.p}>
          This is the hardest step and the most important.
        </p>
        <ul style={styles.ul}>
          <li style={styles.li}><strong>Farms smaller than 4 hectares:</strong> A single GPS point (latitude/longitude) is sufficient</li>
          <li style={styles.li}><strong>Farms larger than 4 hectares:</strong> A polygon — multiple GPS points forming the farm boundary — is required</li>
        </ul>
        <p style={styles.p}>
          Field agents visit each farm with a smartphone GPS app and record coordinates. This data is uploaded
          into a compliance platform like NatureXpress, which validates and links each coordinate to the
          corresponding farmer record. Bulk upload via Excel or CSV is also supported.
        </p>

        <h3 style={styles.h3}>Step 3: Run Satellite Deforestation Checks</h3>
        <p style={styles.p}>
          Each GPS-mapped farm plot is cross-checked against Sentinel-2 satellite data. Each farm receives:
        </p>
        <ul style={styles.ul}>
          <li style={styles.li}><strong style={{ color: '#16a34a' }}>Compliant</strong> — no deforestation detected</li>
          <li style={styles.li}><strong style={{ color: '#dc2626' }}>Risk</strong> — flag raised, manual review required</li>
          <li style={styles.li}><strong style={{ color: '#d97706' }}>Pending</strong> — awaiting satellite data (common during monsoon)</li>
        </ul>

        <h3 style={styles.h3}>Step 4: Verify Legal Compliance</h3>
        <p style={styles.p}>
          Confirm each farm is legally operated: land ownership documents (Pahani, RTC, or equivalent), no
          overlap with protected forest, compliance with state agricultural and labor laws. For FPOs and
          cooperatives, a collective legal compliance certificate is often most practical.
        </p>

        <h3 style={styles.h3}>Step 5: Generate Your Due Diligence Statement</h3>
        <p style={styles.p}>
          Once GPS data and satellite checks are complete, the DDS is generated automatically on the NatureXpress
          platform — farmer GPS data, satellite results, legal documents, shipment details, and TRACES NT-compatible
          XML all compiled in one click.
        </p>

        <h3 style={styles.h3}>Step 6: Submit to EU TRACES NT</h3>
        <p style={styles.p}>
          Provide the TRACES NT XML file to your EU buyer. Under 2026 rules, the first EU operator submits the
          DDS — but they cannot do so without the data and XML from you. EU buyers increasingly require this
          before confirming purchase orders.
        </p>

        <h3 style={styles.h3}>Step 7: Maintain Annual Re-verification</h3>
        <p style={styles.p}>
          EUDR compliance is not a one-time exercise. Re-verify farm data annually, re-run satellite checks each
          crop season, and generate fresh DDS for every EU shipment. Records must be archived for a minimum of
          5 years under EUDR requirements.
        </p>

        {/* Checklist */}
        <h2 style={styles.h2}>EUDR Compliance Checklist for Indian Coffee Exporters</h2>
        <ul style={styles.checklist}>
          {[
            'Complete supply chain mapping — every farmer and supplier listed',
            'GPS coordinates collected for 100% of farm plots',
            'Satellite deforestation check completed — all farms show Compliant status',
            'Legal compliance documentation obtained for all farms',
            'DDS generated with TRACES NT-compatible XML',
            'EU buyer has received the DDS XML and confirmed acceptance',
            'DDS reference number obtained from TRACES NT',
            'Internal records archived for minimum 5 years',
          ].map((item, i) => (
            <li key={i} style={styles.checkItem}>
              <span style={{ color: '#1d4ed8', fontWeight: 700, flexShrink: 0 }}>☐</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {/* Section: Consequences */}
        <h2 style={styles.h2}>What Happens If Indian Coffee Exporters Do Not Comply?</h2>

        <p style={styles.p}>
          The consequences extend far beyond fines.
        </p>
        <ul style={styles.ul}>
          <li style={styles.li}><strong>At the EU border:</strong> Non-compliant shipments are blocked, confiscated, or returned at the exporter&apos;s cost</li>
          <li style={styles.li}><strong>With EU buyers:</strong> Large Italian, German, and Belgian roasters already demand DDS reference numbers in purchase contracts — exporters who cannot provide them lose buyers permanently</li>
          <li style={styles.li}><strong>For smallholder farmers:</strong> When exporters lose EU buyers, they reduce purchase prices from farmers or stop buying altogether — directly impacting Karnataka&apos;s 3.8 lakh coffee farming families</li>
          <li style={styles.li}><strong>Competitive disadvantage:</strong> Coffee from Ethiopia, Colombia, and Vietnam is rapidly moving toward compliance — Indian exporters who delay lose EU market share permanently</li>
        </ul>

        {/* FAQ */}
        <h2 style={styles.h2}>Frequently Asked Questions</h2>

        <h3 style={styles.h3}>Does India have a special exemption under EUDR?</h3>
        <p style={styles.p}>
          No exemption — however, under Commission Implementing Regulation (EU) 2025/1093, India is classified as a
          &ldquo;Low Risk&rdquo; country. EU importers sourcing solely from India can use Article 13 Simplified Due Diligence
          (skipping formal Article 10/11 risk assessment and mitigation unless red flags arise, with a 1% EU check rate).
          Plot-level geolocation, the 31 December 2020 deforestation-free cutoff, legality compliance, and DDS filing remain
          fully mandatory.
        </p>

        <h3 style={styles.h3}>Does Fairtrade or Rainforest Alliance certification replace EUDR compliance?</h3>
        <p style={styles.p}>
          No. Voluntary certifications support your compliance strategy but do not replace EUDR requirements.
          You still need farm-level GPS data, satellite verification, and DDS submission even if your coffee
          is Fairtrade certified.
        </p>

        <h3 style={styles.h3}>Who submits the DDS — the Indian exporter or the EU buyer?</h3>
        <p style={styles.p}>
          The EU-established Operator (your EU importer) submits the official Due Diligence Statement into TRACES NT.
          The Indian exporter provides all underlying traceability data — including the RFC 7946 GeoJSON file for direct
          TRACES NT portal upload, legality documentation, and satellite screening evidence. XML belongs to automated
          system-to-system V4 SOAP API integrations.
        </p>

        <h3 style={styles.h3}>How long does EUDR compliance take from start to finish?</h3>
        <p style={styles.p}>
          For a small exporter with 50–100 farmers: approximately 4–8 weeks once GPS collection begins.
          For larger exporters working with thousands of smallholders: allow 3–6 months for the first full
          compliance cycle.
        </p>

        {/* Key dates table */}
        <h2 style={styles.h2}>Key EUDR Dates for Indian Coffee Exporters</h2>

        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Milestone</th>
              <th style={styles.th}>Date</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['EUDR cutoff date for deforestation', 'December 31, 2020'],
              ['EUDR officially in force', 'June 29, 2023'],
              ['EU Commission simplification review', 'April 30, 2026'],
              ['Deadline for large/medium operators', 'December 30, 2026'],
              ['Deadline for small/micro enterprises', 'June 30, 2027'],
              ['Recommended start for GPS collection', 'Now'],
            ].map(([milestone, date], i) => (
              <tr key={i}>
                <td style={styles.td}>{milestone}</td>
                <td style={{ ...styles.td, fontWeight: i >= 2 ? 700 : 400, color: i >= 2 ? '#1d4ed8' : '#334155' }}>{date}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* CTA */}
        <div style={styles.cta}>
          <div style={{ fontSize: '22px', fontWeight: 800, marginBottom: '0.75rem' }}>
            Start Your EUDR Compliance Today
          </div>
          <div style={{ fontSize: '15px', opacity: 0.9, marginBottom: '1.75rem', maxWidth: '500px', margin: '0 auto 1.75rem' }}>
            NatureXpress is India&apos;s dedicated EUDR compliance platform — built for Indian smallholder
            coffee supply chains. GPS upload, satellite verification, DDS generation, TRACES NT XML.
          </div>
          <Link
            href="/"
            style={{
              display: 'inline-block',
              background: '#fff',
              color: '#1d4ed8',
              fontWeight: 800,
              fontSize: '16px',
              padding: '14px 36px',
              borderRadius: '10px',
              textDecoration: 'none',
            }}
          >
            Get Started Free →
          </Link>
          <div style={{ marginTop: '1rem', fontSize: '13px', opacity: 0.75 }}>
            Or write to support@naturexpress.in for a demo
          </div>
        </div>

      </article>
    </>
  );
}
