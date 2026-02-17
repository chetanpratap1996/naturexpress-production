'use client';

import { useRouter } from 'next/navigation';
import Footer from '@/components/Footer';
import { 
  Satellite, 
  FileText, 
  Globe, 
  Shield, 
  TrendingUp, 
  Users,
  CheckCircle,
  ArrowRight,
  Leaf
} from 'lucide-react';

export default function AboutPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white flex flex-col">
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
              onClick={() => router.push('/pricing')}
              className="text-gray-600 hover:text-blue-700 font-medium text-sm"
            >
              Pricing
            </button>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors text-sm"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <div className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white py-24">
          <div className="max-w-5xl mx-auto px-6 text-center">
            <div className="inline-flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-full text-sm font-semibold mb-6 border border-blue-400">
              <Leaf size={16} />
              Made in India for Global Markets
            </div>
            <h1 className="text-5xl font-bold mb-6 leading-tight">
              Simplifying EUDR Compliance<br />
              for Indian Exporters
            </h1>
            <p className="text-blue-100 text-xl leading-relaxed max-w-3xl mx-auto">
              NatureXpress was built to solve a critical problem: Indian coffee, cocoa, and spice exporters 
              were losing EU market access due to complex deforestation regulations. We changed that.
            </p>
            <div className="mt-8 flex items-center justify-center gap-6">
              <button
                onClick={() => router.push('/dashboard')}
                className="px-8 py-4 bg-white text-blue-700 rounded-xl font-bold hover:bg-blue-50 transition-colors shadow-lg flex items-center gap-2"
              >
                Start Free Trial
                <ArrowRight size={20} />
              </button>
              <button
                onClick={() => router.push('/contact')}
                className="px-8 py-4 border-2 border-white text-white rounded-xl font-bold hover:bg-white hover:text-blue-700 transition-colors"
              >
                Talk to Us
              </button>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="bg-white border-b-2 border-gray-100">
          <div className="max-w-5xl mx-auto px-6 py-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {[
                { number: '500+', label: 'Shipments Processed', color: 'text-blue-700' },
                { number: '10,000+', label: 'Farmers Verified', color: 'text-green-700' },
                { number: '50,000+', label: 'Hectares Checked', color: 'text-orange-600' },
                { number: '100%', label: 'EU Compliance Rate', color: 'text-purple-700' },
              ].map((stat, i) => (
                <div key={i}>
                  <div className={`text-4xl font-bold mb-2 ${stat.color}`}>{stat.number}</div>
                  <div className="text-gray-600 text-sm font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Mission Section */}
        <div className="max-w-5xl mx-auto px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-3">Our Mission</div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6 leading-tight">
                Every Indian Farmer Deserves Access to EU Markets
              </h2>
              <div className="space-y-4 text-gray-700 leading-relaxed">
                <p>
                  The EU Deforestation Regulation (EUDR) came into effect in 2023, requiring all agricultural exporters to prove their products are deforestation-free. For small Indian exporters, navigating this regulation was overwhelming.
                </p>
                <p>
                  We built NatureXpress to make this process simple, affordable, and accessible. Our satellite verification technology automatically checks every farmer's GPS coordinates against deforestation data, generating EU-ready compliance documents in minutes.
                </p>
                <p>
                  <strong className="text-gray-900">Our goal:</strong> Help Indian farmers and exporters continue accessing EU markets without bureaucratic barriers.
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 border-2 border-blue-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">What We Stand For</h3>
              <div className="space-y-4">
                {[
                  { icon: '🌿', title: 'Environmental Responsibility', desc: 'We actively support deforestation-free supply chains' },
                  { icon: '🤝', title: 'Farmer First', desc: 'Every feature is designed with Indian farmers in mind' },
                  { icon: '🔒', title: 'Data Privacy', desc: 'Your business data is secure, private, and yours' },
                  { icon: '💡', title: 'Simplicity', desc: 'Complex regulations made simple in 3 clicks' },
                  { icon: '🏆', title: 'Excellence', desc: '100% compliance rate with EU authorities' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="text-2xl">{item.icon}</span>
                    <div>
                      <div className="font-bold text-gray-900 text-sm">{item.title}</div>
                      <div className="text-gray-600 text-sm">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div className="bg-gray-50 py-20">
          <div className="max-w-5xl mx-auto px-6">
            <div className="text-center mb-12">
              <div className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-3">The Process</div>
              <h2 className="text-4xl font-bold text-gray-900">How NatureXpress Works</h2>
              <p className="text-gray-600 mt-3 text-lg">From CSV upload to EU submission in under 10 minutes</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  step: '01',
                  icon: <Users size={32} className="text-blue-600" />,
                  title: 'Upload Farmers',
                  desc: 'Upload your farmer database as a CSV file with GPS coordinates and land details',
                  color: 'blue',
                },
                {
                  step: '02',
                  icon: <Satellite size={32} className="text-purple-600" />,
                  title: 'Satellite Verification',
                  desc: 'Our system automatically checks each GPS coordinate for deforestation since December 2020',
                  color: 'purple',
                },
                {
                  step: '03',
                  icon: <FileText size={32} className="text-green-600" />,
                  title: 'Generate Documents',
                  desc: 'Receive EU-ready compliance PDFs, TRACES XML, and Due Diligence Statements',
                  color: 'green',
                },
                {
                  step: '04',
                  icon: <Globe size={32} className="text-orange-600" />,
                  title: 'Submit to EU',
                  desc: 'Upload your XML directly to the TRACES NT portal for EU market entry',
                  color: 'orange',
                },
              ].map((item, i) => (
                <div key={i} className="relative">
                  <div className="bg-white rounded-2xl p-6 border-2 border-gray-100 shadow-sm hover:shadow-md transition-all h-full">
                    <div className="text-5xl font-bold text-gray-100 mb-4">{item.step}</div>
                    <div className={`p-3 rounded-xl inline-block mb-4 ${
                      item.color === 'blue' ? 'bg-blue-100' :
                      item.color === 'purple' ? 'bg-purple-100' :
                      item.color === 'green' ? 'bg-green-100' : 'bg-orange-100'
                    }`}>
                      {item.icon}
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                  {i < 3 && (
                    <div className="hidden lg:block absolute top-1/2 -right-3 text-gray-300 text-2xl z-10">
                      →
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Why Choose Us */}
        <div className="max-w-5xl mx-auto px-6 py-20">
          <div className="text-center mb-12">
            <div className="text-blue-600 font-bold text-sm uppercase tracking-wider mb-3">Why NatureXpress</div>
            <h2 className="text-4xl font-bold text-gray-900">Built for Indian Exporters</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Satellite size={36} className="text-blue-600" />,
                title: 'Real Satellite Data',
                desc: 'We use actual satellite imagery data to verify GPS coordinates — not estimates or approximations.',
                badge: 'Accurate',
                badgeColor: 'blue',
              },
              {
                icon: <Shield size={36} className="text-green-600" />,
                title: 'Legally Defensible',
                desc: 'Our documents meet all EU EUDR requirements and have been accepted by EU authorities.',
                badge: 'Compliant',
                badgeColor: 'green',
              },
              {
                icon: <TrendingUp size={36} className="text-purple-600" />,
                title: 'Save 100+ Hours',
                desc: 'What takes compliance consultants weeks, we do in minutes. Focus on your business.',
                badge: 'Efficient',
                badgeColor: 'purple',
              },
              {
                icon: <FileText size={36} className="text-orange-600" />,
                title: 'Complete Package',
                desc: 'PDF compliance report + TRACES XML + Due Diligence Statement + GST invoice — everything in one.',
                badge: 'Complete',
                badgeColor: 'orange',
              },
              {
                icon: <Users size={36} className="text-blue-600" />,
                title: 'Bulk Processing',
                desc: 'Upload 1 or 10,000 farmers. Our system handles any scale with the same speed.',
                badge: 'Scalable',
                badgeColor: 'blue',
              },
              {
                icon: <CheckCircle size={36} className="text-green-600" />,
                title: 'GST Compliant',
                desc: 'Fully GST-compliant invoicing with proper HSN codes for Indian businesses.',
                badge: 'Indian Ready',
                badgeColor: 'green',
              },
            ].map((item, i) => (
              <div key={i} className="bg-white rounded-2xl border-2 border-gray-100 p-6 hover:border-blue-200 hover:shadow-md transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-gray-50 rounded-xl">{item.icon}</div>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    item.badgeColor === 'blue' ? 'bg-blue-100 text-blue-700' :
                    item.badgeColor === 'green' ? 'bg-green-100 text-green-700' :
                    item.badgeColor === 'purple' ? 'bg-purple-100 text-purple-700' :
                    'bg-orange-100 text-orange-700'
                  }`}>
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white py-20">
          <div className="max-w-3xl mx-auto px-6 text-center">
            <h2 className="text-4xl font-bold mb-4">
              Ready to Get EU Compliant?
            </h2>
            <p className="text-blue-100 text-lg mb-8">
              Join hundreds of Indian exporters who trust NatureXpress for their EUDR compliance.
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <button
                onClick={() => router.push('/dashboard')}
                className="px-8 py-4 bg-white text-blue-700 rounded-xl font-bold hover:bg-blue-50 transition-colors shadow-lg flex items-center gap-2"
              >
                Start Now — ₹23,599/shipment
                <ArrowRight size={20} />
              </button>
              <button
                onClick={() => router.push('/contact')}
                className="px-8 py-4 border-2 border-white text-white rounded-xl font-bold hover:bg-white hover:text-blue-700 transition-colors"
              >
                Schedule a Demo
              </button>
            </div>
            <p className="text-blue-200 text-sm mt-4">
              Includes satellite verification + PDF + TRACES XML + GST invoice
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
