'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { Check, X, Zap, Crown, Rocket } from 'lucide-react';

export default function PricingPage() {
  const router = useRouter();
  const { user } = useApp();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      router.push('/');
    } else {
      setLoading(false);
    }
  }, [user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-gray-600 hover:text-gray-900 font-medium"
          >
            ← Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-16">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose the plan that fits your export volume. Start with a free trial, scale as you grow.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          
          {/* Free Trial Plan */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-gray-200 p-8 relative">
            <div className="mb-6">
              <Zap className="text-gray-600 mb-4" size={40} />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Free Trial</h3>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-5xl font-bold text-gray-900">₹0</span>
              </div>
              <p className="text-gray-600">Perfect for testing the platform</p>
            </div>

            <ul className="space-y-4 mb-8">
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">1 shipment package free</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Up to 10 farmers</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Basic PDF report</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">GPS validation</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="text-gray-400 shrink-0 mt-1" size={20} />
                <span className="text-gray-400">No satellite verification</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="text-gray-400 shrink-0 mt-1" size={20} />
                <span className="text-gray-400">No TRACES XML</span>
              </li>
            </ul>

            <button
              onClick={() => router.push('/shipments')}
              className="w-full py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
            >
              Start Free Trial
            </button>
          </div>

          {/* Pay Per Shipment Plan */}
          <div className="bg-gradient-to-br from-blue-600 to-green-600 rounded-2xl shadow-2xl border-2 border-blue-600 p-8 relative transform scale-105">
            <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 px-4 py-1 rounded-bl-lg rounded-tr-xl text-sm font-bold">
              MOST POPULAR
            </div>
            
            <div className="mb-6 text-white">
              <Crown className="mb-4" size={40} />
              <h3 className="text-2xl font-bold mb-2">Pay Per Shipment</h3>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-5xl font-bold">₹19,999</span>
                <span className="text-xl opacity-90">/ shipment</span>
              </div>
              <p className="opacity-90">For exporters with occasional shipments</p>
            </div>

            <ul className="space-y-4 mb-8 text-white">
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>Unlimited farmers per shipment</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>Full satellite verification</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>Professional 3-page PDF</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>TRACES XML export</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>Interactive map visualization</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>Email support</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="shrink-0 mt-1" size={20} />
                <span>No monthly commitment</span>
              </li>
            </ul>

            <button
              onClick={() => router.push('/shipments')}
              className="w-full py-4 bg-white text-blue-600 rounded-lg font-bold text-lg hover:bg-gray-50 transition-colors shadow-lg"
            >
              Create Paid Shipment
            </button>
          </div>

          {/* Monthly Unlimited Plan */}
          <div className="bg-white rounded-2xl shadow-lg border-2 border-purple-200 p-8 relative">
            <div className="mb-6">
              <Rocket className="text-purple-600 mb-4" size={40} />
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Monthly Unlimited</h3>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-5xl font-bold text-gray-900">₹49,999</span>
                <span className="text-xl text-gray-600">/ month</span>
              </div>
              <p className="text-gray-600">For high-volume exporters</p>
            </div>

            <ul className="space-y-4 mb-8">
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Unlimited shipments</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Unlimited farmers</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">All premium features</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Priority satellite processing</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Dedicated account manager</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Phone & WhatsApp support</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="text-green-600 shrink-0 mt-1" size={20} />
                <span className="text-gray-700">Custom branding on PDFs</span>
              </li>
            </ul>

            <button
              onClick={() => alert('Contact sales: sales@eudr.naturexpress.in')}
              className="w-full py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
            >
              Contact Sales
            </button>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-2">What's included in a shipment package?</h3>
              <p className="text-gray-600">
                Each package includes: Professional 3-page PDF with compliance certificate, 
                TRACES XML file for EU submission, satellite verification for all farmers, 
                interactive map, and GPS validation.
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-2">How does satellite verification work?</h3>
              <p className="text-gray-600">
                We use Copernicus Sentinel-2 satellite imagery to verify that no deforestation 
                occurred after December 31, 2020 (EUDR baseline). Results are included in your 
                compliance package.
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-2">Can I upgrade or downgrade my plan?</h3>
              <p className="text-gray-600">
                Yes! With pay-per-shipment, there's no commitment. For monthly plans, you can 
                upgrade anytime or cancel at the end of your billing cycle.
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
              <h3 className="font-bold text-gray-900 mb-2">What payment methods do you accept?</h3>
              <p className="text-gray-600">
                We accept all major payment methods via PhonePe Payment Gateway: Credit/Debit cards, UPI, 
                Net Banking, and Wallets.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-20 text-center">
          <div className="bg-gradient-to-r from-blue-600 to-green-600 rounded-2xl p-12 text-white">
            <h2 className="text-3xl font-bold mb-4">
              Ready to ensure EUDR compliance?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Join Indian exporters who are already using NatureXpress
            </p>
            <button
              onClick={() => router.push('/shipments')}
              className="px-8 py-4 bg-white text-blue-600 rounded-lg font-bold text-lg hover:bg-gray-50 transition-colors shadow-lg"
            >
              Start Your First Shipment
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}