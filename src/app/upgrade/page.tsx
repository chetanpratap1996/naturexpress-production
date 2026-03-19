'use client';

import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import { useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

const PLANS = [
  {
    name: 'Basic',
    price: '₹999',
    period: '/month',
    desc: 'For small exporters starting with EUDR',
    highlight: false,
    features: ['25 shipments per year', '100 farmers per shipment', 'Automated satellite checks', 'DDS XML generation', 'Email deadline reminders', 'Email support'],
  },
  {
    name: 'Pro',
    price: '₹2,999',
    period: '/month',
    desc: 'For growing exporters with multiple shipments',
    highlight: true,
    features: ['Unlimited shipments', 'Unlimited farmers', 'Priority satellite checks', 'AI compliance advisor', 'Bulk CSV import (unlimited)', 'Certificate generation', 'Supplier portal (magic links)', 'API access', 'Priority support'],
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'For large exporters and aggregators',
    highlight: false,
    features: ['Everything in Pro', 'Dedicated account manager', 'Custom integrations', 'SLA guarantee (99.9% uptime)', 'White-label options', 'Multi-user team accounts'],
  },
];

export default function UpgradePage() {
  const router = useRouter();
  const { user, loading } = useApp();

  useEffect(() => {
    if (!loading && !user) router.push('/');
  }, [user, loading, router]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
    </div>
  );
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="text-gray-500 hover:text-gray-700 text-sm">← Dashboard</button>
          <span className="text-gray-300">/</span>
          <h1 className="text-lg font-bold text-gray-900">Upgrade plan</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">

        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold text-gray-900">Choose your plan</h2>
          <p className="text-gray-500 max-w-xl mx-auto">
            EUDR enforcement starts December 30, 2025. Choose the plan that fits your export volume.
          </p>
          {user.plan !== 'Free' && (
            <span className="inline-flex items-center rounded-full bg-green-50 border border-green-200 px-4 py-1 text-sm font-semibold text-green-700">
              Current plan: {user.plan}
            </span>
          )}
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {PLANS.map(plan => (
            <div key={plan.name}
              className={`bg-white rounded-2xl border-2 overflow-hidden ${plan.highlight ? 'border-green-600 shadow-lg shadow-green-100' : 'border-gray-200'}`}>
              {plan.highlight && (
                <div className="bg-green-600 text-white text-center py-1.5 text-xs font-bold uppercase tracking-widest">
                  Most popular
                </div>
              )}
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900">{plan.name}</h3>
                <p className="text-xs text-gray-500 mt-0.5 mb-4">{plan.desc}</p>
                <div className="flex items-end gap-1 mb-5">
                  <span className="text-3xl font-black text-gray-900">{plan.price}</span>
                  <span className="text-sm text-gray-400 mb-1">{plan.period}</span>
                </div>
                <button
                  onClick={() => alert(`To upgrade to ${plan.name}, contact us at support@naturexpress.in`)}
                  className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    plan.highlight
                      ? 'bg-green-700 text-white hover:bg-green-800'
                      : plan.name === 'Enterprise'
                      ? 'bg-gray-900 text-white hover:bg-gray-800'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  {plan.name === 'Enterprise' ? 'Contact sales' : `Get ${plan.name}`}
                </button>
                <ul className="mt-5 space-y-2">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle size={14} className="text-green-600 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-base font-bold text-gray-900 mb-4">Common questions</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { q: 'What is EUDR?', a: 'The EU Deforestation Regulation requires exporters to prove products were not grown on deforested land after December 31, 2020.' },
              { q: 'When is it mandatory?', a: 'December 30, 2025 for large companies. June 30, 2026 for SMEs.' },
              { q: 'Can I cancel anytime?', a: 'Yes — plans are monthly and you can cancel or downgrade at any time.' },
              { q: 'What counts as a shipment?', a: 'Each batch shipped to an EU country with a unique DDS counts as one shipment.' },
            ].map(item => (
              <div key={item.q} className="rounded-xl bg-gray-50 p-4">
                <p className="text-sm font-semibold text-gray-900 mb-1">{item.q}</p>
                <p className="text-sm text-gray-600">{item.a}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-gray-500">
          Questions? Email us at{' '}
          <a href="mailto:support@naturexpress.in" className="text-green-700 font-medium hover:underline">
            support@naturexpress.in
          </a>
        </p>

      </main>
    </div>
  );
}
