'use client';

import { useRouter } from 'next/navigation';
import Footer from '@/components/Footer';

export default function TermsPage() {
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
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-16">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h1 className="text-4xl font-bold mb-4">Terms & Conditions</h1>
            <p className="text-blue-100 text-lg">
              Please read these terms carefully before using NatureXpress
            </p>
            <p className="text-blue-200 text-sm mt-3">
              Last updated: {lastUpdated}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-6 py-16">
          <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-10 space-y-10">

            {/* Introduction */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-700 leading-relaxed">
                Welcome to NatureXpress ("Company", "we", "our", "us"). These Terms and Conditions govern your use of our EUDR compliance platform accessible at eudr.naturexpress.in and any related services (collectively, the "Service").
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                By accessing or using our Service, you agree to be bound by these Terms. If you disagree with any part of the terms, you may not access the Service.
              </p>
            </section>

            {/* Service Description */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Service Description</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                NatureXpress provides a Software-as-a-Service (SaaS) platform designed to help Indian agricultural exporters comply with the European Union Deforestation Regulation (EUDR - EU Regulation 2023/1115). Our services include:
              </p>
              <ul className="space-y-2 text-gray-700">
                {[
                  'Bulk farmer data upload and management via CSV',
                  'Satellite-based GPS verification for deforestation detection',
                  'Generation of Due Diligence Statements (DDS)',
                  'TRACES NT compatible XML export for EU submission',
                  'Compliance PDF reports and documentation packages',
                  'Invoice generation with GST calculations',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* User Obligations */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. User Obligations</h2>
              <p className="text-gray-700 leading-relaxed mb-4">By using our Service, you agree to:</p>
              <ul className="space-y-3 text-gray-700">
                {[
                  'Provide accurate, complete, and current information during registration and use',
                  'Upload only genuine farmer data that you have legal authorization to process',
                  'Maintain the confidentiality of your account credentials',
                  'Notify us immediately of any unauthorized use of your account',
                  'Use the Service only for lawful purposes and in compliance with applicable regulations',
                  'Not attempt to reverse engineer, copy, or reproduce any part of the platform',
                  'Ensure GPS coordinates provided are accurate to the best of your knowledge',
                  'Verify the accuracy of generated compliance documents before submission to EU authorities',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Payment Terms */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Payment Terms</h2>
              <div className="space-y-4 text-gray-700">
                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
                  <h3 className="font-bold text-gray-900 mb-2">Current Pricing</h3>
                  <p>Base price: ₹19,999 per shipment compliance package</p>
                  <p>GST (18%): ₹3,600</p>
                  <p className="font-bold text-blue-700">Total: ₹23,599 per shipment</p>
                </div>
                <p>
                  <strong>Payment Processing:</strong> Payments are processed securely through Razorpay. We accept all major credit cards, debit cards, UPI, and net banking.
                </p>
                <p>
                  <strong>GST:</strong> All prices are exclusive of GST. GST at 18% will be applied on all transactions as per Indian tax regulations.
                </p>
                <p>
                  <strong>Invoice:</strong> A GST-compliant invoice will be automatically generated and emailed after successful payment.
                </p>
                <p>
                  <strong>Pricing Changes:</strong> We reserve the right to modify pricing with 30 days notice. Existing paid shipments will not be affected.
                </p>
              </div>
            </section>

            {/* Data & Privacy */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Ownership & Usage</h2>
              <div className="space-y-3 text-gray-700">
                <p>You retain full ownership of all farmer data and business information you upload to our platform.</p>
                <p>We process your data solely to provide the Service and will not sell, share, or use your data for any other purpose without your explicit consent.</p>
                <p>We use Supabase for secure data storage and Resend for email communications. Both comply with GDPR and international data protection standards.</p>
                <p>Satellite verification is performed using publicly available geographical data sources.</p>
              </div>
            </section>

            {/* Liability */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Limitation of Liability</h2>
              <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-5 mb-4">
                <p className="text-gray-800 font-semibold mb-2">Important Notice</p>
                <p className="text-gray-700 text-sm">
                  While we strive for accuracy, NatureXpress is a compliance assistance tool. Final responsibility for EUDR compliance rests with the exporter.
                </p>
              </div>
              <div className="space-y-3 text-gray-700">
                <p>NatureXpress shall not be liable for:</p>
                <ul className="space-y-2 ml-4">
                  {[
                    'Rejection of compliance documents by EU authorities due to inaccurate data provided by you',
                    'Satellite verification results based on incorrect GPS coordinates',
                    'Any business losses resulting from delays in document generation',
                    'Changes in EUDR regulations that may affect compliance requirements',
                    'Third-party service outages (Razorpay, Supabase, satellite data providers)',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="text-yellow-600 font-bold mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p>
                  Our maximum liability shall not exceed the amount paid by you for the specific shipment in question.
                </p>
              </div>
            </section>

            {/* Refund Policy Reference */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Refund Policy</h2>
              <p className="text-gray-700 leading-relaxed">
                Our refund policy is detailed separately. Please refer to our{' '}
                <button
                  onClick={() => router.push('/refund')}
                  className="text-blue-600 hover:underline font-semibold"
                >
                  Refund Policy page
                </button>
                {' '}for complete information on when refunds are issued and the process involved.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                In general, refunds may be issued within 7 days of purchase if the service has not been utilized (no documents downloaded or verification run).
              </p>
            </section>

            {/* Intellectual Property */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Intellectual Property</h2>
              <p className="text-gray-700 leading-relaxed">
                The NatureXpress platform, including its software, design, algorithms, and documentation, is the exclusive property of NatureXpress and is protected by Indian and international copyright laws.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                The compliance documents generated by our platform based on your data belong to you. However, the templates, formatting, and generation methodology remain our intellectual property.
              </p>
            </section>

            {/* Termination */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Termination</h2>
              <p className="text-gray-700 leading-relaxed">
                We reserve the right to terminate or suspend your account immediately, without prior notice, if you breach these Terms. Upon termination, your right to use the Service ceases immediately.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                You may terminate your account at any time by contacting us at support@eudr.naturexpress.in. Your data will be deleted within 30 days of account termination unless required by law.
              </p>
            </section>

            {/* Governing Law */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Governing Law & Jurisdiction</h2>
              <div className="bg-gray-50 border-2 border-gray-200 rounded-xl p-5 text-gray-700">
                <p className="mb-3">
                  These Terms shall be governed by and construed in accordance with the laws of <strong>India</strong>, specifically:
                </p>
                <ul className="space-y-2">
                  {[
                    'Information Technology Act, 2000 and its amendments',
                    'Consumer Protection Act, 2019',
                    'Indian Contract Act, 1872',
                    'Goods and Services Tax (GST) regulations',
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-blue-600">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3">
                  Any disputes shall be subject to the exclusive jurisdiction of courts in <strong>Bulandshahr, Uttar Pradesh, India</strong>.
                </p>
              </div>
            </section>

            {/* Changes */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">11. Changes to Terms</h2>
              <p className="text-gray-700 leading-relaxed">
                We reserve the right to modify these terms at any time. We will notify users of significant changes via email. Continued use of the Service after changes constitutes acceptance of the new terms.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-3">12. Contact Information</h2>
              <p className="text-gray-700 mb-4">
                For questions about these Terms, please contact us:
              </p>
              <div className="space-y-2 text-gray-700">
                <p>📧 <strong>Email:</strong> legal@eudr.naturexpress.in</p>
                <p>📞 <strong>Phone:</strong> +91 80771 70715</p>
                <p>🏢 <strong>Address:</strong> Pratwi Solutions Private Limited (NatureXpress)<br />
                  &nbsp;&nbsp;&nbsp;&nbsp;• Bulandshahr, Uttar Pradesh, India<br />
                  &nbsp;&nbsp;&nbsp;&nbsp;• Indore, Madhya Pradesh, India</p>
              </div>
              <button
                onClick={() => router.push('/contact')}
                className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Contact Us
              </button>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
