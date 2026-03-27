'use client';

import { useRouter } from 'next/navigation';
import Footer from '@/components/LegalFooter';

export default function RefundPage() {
  const router = useRouter();
  const lastUpdated = 'February 17, 2026';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b-2 border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <button onClick={() => router.push('/')}>
            <img
              src="/images/naturexpress-eudr-logo.png"
              alt="NatureXpress"
              width={160}
              height={39}
              className="h-10 w-auto"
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
        <div className="bg-gradient-to-br from-orange-500 to-orange-700 text-white py-16">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h1 className="text-4xl font-bold mb-4">Refund Policy</h1>
            <p className="text-orange-100 text-lg">
              Fair and transparent refund process
            </p>
            <p className="text-orange-200 text-sm mt-3">
              Last updated: {lastUpdated}
            </p>
          </div>
        </div>

        {/* Quick Summary Cards */}
        <div className="max-w-4xl mx-auto px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { icon: '✅', title: '7-Day Window', desc: 'Refund requests accepted within 7 days of payment', color: 'green' },
              { icon: '⏱️', title: '7-14 Days', desc: 'Refund processed back to original payment method', color: 'blue' },
              { icon: '📧', title: 'Easy Process', desc: 'Email refund@eudr.naturexpress.in to initiate', color: 'purple' },
            ].map((item, i) => (
              <div key={i} className={`bg-white rounded-2xl border-2 p-5 text-center shadow-sm ${
                item.color === 'green' ? 'border-green-200' :
                item.color === 'blue' ? 'border-blue-200' : 'border-purple-200'
              }`}>
                <div className="text-4xl mb-3">{item.icon}</div>
                <h3 className={`font-bold mb-2 ${
                  item.color === 'green' ? 'text-green-700' :
                  item.color === 'blue' ? 'text-blue-700' : 'text-purple-700'
                }`}>{item.title}</h3>
                <p className="text-gray-600 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-6 pb-16">
          <div className="bg-white rounded-2xl shadow-sm border-2 border-gray-100 p-10 space-y-10">

            {/* Overview */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Overview</h2>
              <p className="text-gray-700 leading-relaxed">
                At NatureXpress, we stand behind the quality of our EUDR compliance services. This Refund Policy outlines the circumstances under which we issue refunds and the process for requesting one.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                Our service involves significant computational resources including satellite verification of GPS coordinates. Please read this policy carefully before making a purchase.
              </p>
            </section>

            {/* When Refunds Are Issued */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. When Refunds Are Issued</h2>
              <p className="text-gray-700 mb-4">You are eligible for a full refund in the following situations:</p>
              
              <div className="space-y-4">
                {[
                  {
                    title: 'Service Not Utilized',
                    desc: 'If you paid but have not downloaded any documents or initiated satellite verification, you may request a full refund within 7 days of payment.',
                    eligible: true,
                  },
                  {
                    title: 'Technical Failure',
                    desc: 'If our platform fails to generate your compliance documents due to a technical error on our end, you are entitled to a full refund or reprocessing at no charge.',
                    eligible: true,
                  },
                  {
                    title: 'Duplicate Payment',
                    desc: 'If you were charged twice for the same shipment due to a payment gateway error, the duplicate charge will be refunded immediately.',
                    eligible: true,
                  },
                  {
                    title: 'Service Unavailability',
                    desc: 'If our platform is unavailable for more than 24 consecutive hours after payment, you may request a refund.',
                    eligible: true,
                  },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-5 bg-green-50 border-2 border-green-200 rounded-xl">
                    <span className="text-2xl flex-shrink-0">✅</span>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-gray-700 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Non-Refundable Scenarios */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Non-Refundable Scenarios</h2>
              <p className="text-gray-700 mb-4">Refunds will NOT be issued in the following circumstances:</p>

              <div className="space-y-4">
                {[
                  {
                    title: 'Documents Already Downloaded',
                    desc: 'Once you have downloaded any compliance documents (PDF, XML), the service is considered fully delivered and no refund is applicable.',
                  },
                  {
                    title: 'Satellite Verification Completed',
                    desc: 'After satellite verification has been run on your farmer GPS data, computational resources have been consumed and the service is non-refundable.',
                  },
                  {
                    title: 'Incorrect Data Uploaded',
                    desc: 'If compliance documents are generated but not accepted by EU authorities due to incorrect farmer data or GPS coordinates provided by you, we cannot issue a refund. However, we will help you resubmit at a discounted rate.',
                  },
                  {
                    title: 'Change of Mind After 7 Days',
                    desc: 'Refund requests made after 7 days of payment will not be accepted unless there is a technical failure on our end.',
                  },
                  {
                    title: 'Regulatory Changes',
                    desc: 'We cannot provide refunds if EUDR regulations change after your purchase, requiring additional documentation not covered by our platform.',
                  },
                  {
                    title: 'GST Amount',
                    desc: 'The 18% GST portion of your payment cannot be refunded as it has already been remitted to the Government of India.',
                  },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-200 rounded-xl">
                    <span className="text-2xl flex-shrink-0">❌</span>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-gray-700 text-sm">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Refund Process */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. How to Request a Refund</h2>
              <p className="text-gray-700 mb-6">Follow these steps to request a refund:</p>

              <div className="space-y-4">
                {[
                  {
                    step: '1',
                    title: 'Contact Us by Email',
                    desc: 'Send an email to refund@eudr.naturexpress.in with subject line "Refund Request - [Your Shipment Name]"',
                    detail: 'Include: Your registered email, Invoice number, Shipment name, Reason for refund',
                  },
                  {
                    step: '2',
                    title: 'Verification (1-2 Business Days)',
                    desc: 'Our team will verify your request against our records and confirm eligibility.',
                    detail: 'We may ask for additional information to process your request.',
                  },
                  {
                    step: '3',
                    title: 'Approval Notification',
                    desc: 'You will receive an email confirming refund approval or explaining why it was not approved.',
                    detail: 'If not approved, we will suggest alternative resolutions.',
                  },
                  {
                    step: '4',
                    title: 'Refund Processing (5-10 Business Days)',
                    desc: 'Approved refunds are processed through PhonePe back to your original payment method.',
                    detail: 'Total timeline: 7-14 business days from request to receipt.',
                  },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4 p-5 border-2 border-gray-100 rounded-xl">
                    <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg flex-shrink-0">
                      {item.step}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-gray-700 text-sm mb-2">{item.desc}</p>
                      <p className="text-gray-500 text-xs bg-gray-50 p-2 rounded-lg">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Refund Timeline */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Refund Timeline</h2>
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
                  {[
                    { method: 'Credit/Debit Card', time: '5-7 business days' },
                    { method: 'UPI', time: '1-3 business days' },
                    { method: 'Net Banking', time: '3-5 business days' },
                    { method: 'PhonePe Wallet', time: 'Instant to 1 business day' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <span className="font-semibold text-sm">{item.method}</span>
                      <span className="text-blue-700 font-bold text-sm">{item.time}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-3">
                  * Timeline starts after refund approval. Actual time depends on your bank's processing speed.
                </p>
              </div>
            </section>

            {/* Partial Refunds */}
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Partial Refunds</h2>
              <p className="text-gray-700 leading-relaxed">
                In some cases, we may offer partial refunds at our discretion. For example, if satellite verification has been completed but documents have not been downloaded, we may offer a partial refund equivalent to the document generation portion of the service.
              </p>
              <p className="text-gray-700 leading-relaxed mt-3">
                Partial refund amounts will be communicated to you during the review process.
              </p>
            </section>

            {/* Contact for Refunds */}
            <section className="bg-orange-50 border-2 border-orange-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-3">Contact for Refund Requests</h2>
              <div className="space-y-3 text-gray-700">
                <p className="flex items-center gap-2">
                  📧 <strong>Refund Email:</strong>
                  <span className="text-blue-600 font-semibold">refund@eudr.naturexpress.in</span>
                </p>
                <p>📞 <strong>Phone:</strong> +91 80771 70715 (Mon-Fri, 9 AM - 6 PM IST)</p>
                <p>⏰ <strong>Support Hours:</strong> Monday to Friday, 9:00 AM - 6:00 PM IST</p>
                <p>📅 <strong>Response Time:</strong> Within 1-2 business days</p>
              </div>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => router.push('/contact')}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                >
                  Contact Support
                </button>
                <a
                  href="mailto:refund@eudr.naturexpress.in"
                  className="px-6 py-2 border-2 border-orange-600 text-orange-600 rounded-lg font-semibold hover:bg-orange-50 transition-colors"
                >
                  Email Us
                </a>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
