'use client';

import { useRouter } from 'next/navigation';
import Footer from '@/components/Footer';

export default function PrivacyPage() {
  const router = useRouter();
  const lastUpdated = 'February 17, 2026';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button onClick={() => router.push('/')}>
            <img
              src="/images/naturexpress logo 200-60.png"
              alt="NatureXpress"
              className="h-12 w-auto"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
                const next = e.currentTarget.nextElementSibling as HTMLElement;
                if (next) next.classList.remove('hidden');
              }}
            />
            <span className="hidden text-2xl font-bold text-blue-700">NatureXpress</span>
          </button>
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/contact')}
              className="text-gray-600 hover:text-blue-700 font-medium text-sm"
            >
              Contact Us
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-sm"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <div className="bg-gradient-to-br from-green-600 to-green-800 text-white py-16">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
            <p className="text-green-100 text-lg">
              How we collect, use, and protect your data
            </p>
            <p className="text-green-200 text-sm mt-3">
              Last updated: {lastUpdated}
            </p>
          </div>
        </div>

        {/* Quick Summary */}
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6">
            <h3 className="font-bold text-gray-900 mb-3 text-lg">📋 Privacy at a Glance</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { icon: '🔒', title: 'Secure Storage', desc: 'All data encrypted at rest and in transit' },
                { icon: '🚫', title: 'No Data Selling', desc: 'We never sell your data to third parties' },
                { icon: '✓', title: 'Your Rights', desc: 'Access, export, or delete your data anytime' },
              ].map((item, i) => (
                <div key={i} className="text-center p-3">
                  <div className="text-3xl mb-2">{item.icon}</div>
                  <div className="font-semibold text-gray-900 text-sm">{item.title}</div>
                  <div className="text-gray-600 text-xs mt-1">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-6 pb-16">
          <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-10 space-y-10">

            {/* Introduction */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-700 leading-relaxed">
                NatureXpress ("we", "us", or "our") operates the EUDR compliance platform at eudr.naturexpress.in. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our Service.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                We are committed to protecting your privacy and ensuring the security of your personal and business data. This policy complies with India's Information Technology Act 2000, IT (Amendment) Act 2008, and references GDPR principles for our EU-based users.
              </p>
            </section>

            {/* Data Collection */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Data We Collect</h2>
              
              <div className="space-y-6">
                <div className="border-2 border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold text-gray-900 mb-3">📊 Account Information</h3>
                  <ul className="space-y-2 text-gray-700 text-sm">
                    {['Company name and registration details', 'Email address (used as login)', 'Phone number', 'Company address and GSTIN', 'Contact person name', 'Company logo (optional)'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-blue-600 rounded-full flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-2 border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold text-gray-900 mb-3">👨‍🌾 Farmer Data (Uploaded by You)</h3>
                  <ul className="space-y-2 text-gray-700 text-sm">
                    {['Farmer names and contact information', 'Village, district, and state details', 'GPS coordinates (latitude/longitude)', 'Land area in hectares', 'Plot and survey numbers', 'Crop type information'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-green-600 rounded-full flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-gray-500 mt-3 bg-yellow-50 p-2 rounded-lg">
                    ⚠️ You are responsible for obtaining consent from farmers whose data you upload. NatureXpress processes this data on your behalf.
                  </p>
                </div>

                <div className="border-2 border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold text-gray-900 mb-3">💳 Payment Information</h3>
                  <p className="text-gray-700 text-sm">
                    Payment processing is handled entirely by PhonePe. We do not store any credit card, debit card, or banking information. We only receive transaction confirmation, payment ID, and amount from PhonePe.
                  </p>
                </div>

                <div className="border-2 border-gray-100 rounded-xl p-5">
                  <h3 className="font-bold text-gray-900 mb-3">📱 Usage Data</h3>
                  <ul className="space-y-2 text-gray-700 text-sm">
                    {['Login timestamps and session data', 'Features accessed and actions taken', 'Browser type and device information', 'IP address (for security purposes)'].map((item, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-purple-600 rounded-full flex-shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* How We Use Data */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. How We Use Your Data</h2>
              <p className="text-gray-700 mb-4">We use your data solely for:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { icon: '🛰️', title: 'Satellite Verification', desc: 'Running GPS coordinates through satellite deforestation detection' },
                  { icon: '📄', title: 'Document Generation', desc: 'Creating compliance PDFs and TRACES XML exports' },
                  { icon: '📧', title: 'Email Notifications', desc: 'Sending shipment updates, invoices, and alerts' },
                  { icon: '💰', title: 'Payment Processing', desc: 'Processing payments through PhonePe and generating invoices' },
                  { icon: '🔧', title: 'Service Improvement', desc: 'Analyzing usage patterns to improve platform features' },
                  { icon: '⚖️', title: 'Legal Compliance', desc: 'Meeting Indian tax, GST, and regulatory requirements' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                    <span className="text-2xl">{item.icon}</span>
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{item.title}</div>
                      <div className="text-gray-600 text-xs mt-1">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Third Party Services */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Third-Party Services</h2>
              <p className="text-gray-700 mb-4">
                We use the following trusted third-party services to operate our platform:
              </p>
              <div className="space-y-4">
                {[
                  {
                    name: 'Supabase',
                    purpose: 'Database and file storage',
                    data: 'All platform data',
                    privacy: 'https://supabase.com/privacy',
                    compliance: 'GDPR compliant, SOC 2 Type II certified',
                  },
                  {
                    name: 'PhonePe',
                    purpose: 'Payment processing',
                    data: 'Payment transaction data',
                    privacy: 'https://www.phonepe.com/privacy-policy',
                    compliance: 'PCI DSS Level 1 certified, RBI regulated',
                  },
                  {
                    name: 'Resend',
                    purpose: 'Transactional email delivery',
                    data: 'Email addresses and content',
                    privacy: 'https://resend.com/privacy',
                    compliance: 'GDPR compliant',
                  },
                  {
                    name: 'Vercel',
                    purpose: 'Platform hosting and CDN',
                    data: 'Server logs and performance metrics',
                    privacy: 'https://vercel.com/legal/privacy-policy',
                    compliance: 'SOC 2 Type II, ISO 27001',
                  },
                ].map((service, i) => (
                  <div key={i} className="border-2 border-gray-100 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-bold text-gray-900">{service.name}</h3>
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-semibold">
                        {service.compliance.split(',')[0]}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600"><strong>Purpose:</strong> {service.purpose}</p>
                    <p className="text-sm text-gray-600"><strong>Data shared:</strong> {service.data}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Data Security */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Security Measures</h2>
              <div className="space-y-3 text-gray-700">
                {[
                  'All data is encrypted in transit using TLS 1.3 (HTTPS)',
                  'Data at rest is encrypted using AES-256 encryption via Supabase',
                  'Row-level security (RLS) ensures users only access their own data',
                  'Passwords are hashed using bcrypt with salt rounds',
                  'Regular security audits and vulnerability assessments',
                  'Access logs maintained for all data operations',
                  'No employee has direct access to user data without authorization',
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-green-50 rounded-xl">
                    <span className="text-green-600 font-bold">🔒</span>
                    <span className="text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* User Rights */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Your Rights</h2>
              <p className="text-gray-700 mb-4">You have the following rights regarding your data:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { right: 'Right to Access', desc: 'Request a copy of all data we hold about you' },
                  { right: 'Right to Rectification', desc: 'Correct inaccurate or incomplete data' },
                  { right: 'Right to Erasure', desc: 'Request deletion of your data ("right to be forgotten")' },
                  { right: 'Right to Portability', desc: 'Export your data in machine-readable format' },
                  { right: 'Right to Restrict Processing', desc: 'Limit how we process your data' },
                  { right: 'Right to Object', desc: 'Object to processing of your data' },
                ].map((item, i) => (
                  <div key={i} className="border-2 border-blue-100 rounded-xl p-4">
                    <div className="font-bold text-blue-700 text-sm mb-1">{item.right}</div>
                    <div className="text-gray-600 text-sm">{item.desc}</div>
                  </div>
                ))}
              </div>
              <p className="text-gray-700 mt-4 text-sm">
                To exercise any of these rights, contact us at <strong>privacy@eudr.naturexpress.in</strong>. We will respond within 30 days.
              </p>
            </section>

            {/* Cookies */}
            <section id="cookies">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Cookies</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We use minimal cookies to provide our Service:
              </p>
              <div className="space-y-3">
                {[
                  { type: 'Essential Cookies', desc: 'Authentication tokens to keep you logged in. Cannot be disabled.', color: 'red' },
                  { type: 'Functional Cookies', desc: 'Remember your preferences and settings.', color: 'blue' },
                  { type: 'Analytics Cookies', desc: 'Anonymous usage data to improve our platform. Can be disabled.', color: 'gray' },
                ].map((cookie, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      cookie.color === 'red' ? 'bg-red-100 text-red-700' :
                      cookie.color === 'blue' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-200 text-gray-700'
                    }`}>
                      {cookie.type}
                    </span>
                    <span className="text-gray-600 text-sm">{cookie.desc}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* GDPR */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. GDPR Compliance</h2>
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5 text-gray-700">
                <p className="mb-3">
                  For users in the European Union, we comply with GDPR (General Data Protection Regulation):
                </p>
                <ul className="space-y-2 text-sm">
                  {[
                    'Legal basis for processing: Contract performance and legitimate interests',
                    'Data Processing Agreement (DPA) available on request',
                    'International data transfers comply with Standard Contractual Clauses (SCCs)',
                    'Data retention: Shipment data retained for 7 years (Indian accounting requirements)',
                    'DPO contact: dpo@eudr.naturexpress.in',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Contact */}
            <section className="bg-green-50 border-2 border-green-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-3">9. Privacy Contact</h2>
              <p className="text-gray-700 mb-4">
                For privacy-related questions or to exercise your rights:
              </p>
              <div className="space-y-2 text-gray-700">
                <p>📧 <strong>Privacy Email:</strong> privacy@eudr.naturexpress.in</p>
                <p>📞 <strong>Phone:</strong> +91 80771 70715</p>
                <p>🏢 <strong>Data Controller:</strong> Pratwi Solutions Private Limited (NatureXpress)<br />
                  &nbsp;&nbsp;&nbsp;&nbsp;• Bulandshahr, Uttar Pradesh, India<br />
                  &nbsp;&nbsp;&nbsp;&nbsp;• Indore, Madhya Pradesh, India</p>
              </div>
              <button
                onClick={() => router.push('/contact')}
                className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                Contact Privacy Team
              </button>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
