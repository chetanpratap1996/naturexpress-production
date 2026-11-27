import Link from 'next/link';
import { ArrowRight, Phone, ShieldCheck, Lock, Globe, Archive } from 'lucide-react';

const TRUST_BADGES = [
  { icon: Lock, label: 'AES-256 Encrypted' },
  { icon: ShieldCheck, label: 'GDPR Aligned' },
  { icon: Archive, label: '5-Year Audit Retention' },
  { icon: Globe, label: 'EU 2023/1115 & TRACES NT' },
];

export default function FinalCTA() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-6 py-12 sm:px-12 sm:py-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-700 mb-3">
            Get EUDR Ready
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-4 max-w-2xl mx-auto">
            Prepare your next EU export batch with audit-ready geolocation and DDS files.
          </h2>
          <p className="text-base text-slate-600 mb-8 max-w-xl mx-auto">
            Start free with up to 3 shipments and 50 farmers—no credit card required.
            Need help with a large supplier network? Speak directly with our team.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 mb-5">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm sm:text-base shadow-xs transition-colors"
            >
              Start Free Compliance Check
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 font-semibold text-sm sm:text-base border border-slate-300 transition-colors"
            >
              <Phone className="w-4 h-4 text-slate-600" />
              Schedule a Walkthrough
            </Link>
          </div>

          <p className="text-xs text-slate-600 mb-8">
            Direct founder &amp; sales desk:{' '}
            <a
              href="tel:+918077170715"
              className="font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2"
            >
              +91 80771 70715
            </a>{' '}
            ·{' '}
            <a
              href="mailto:sales@naturexpress.in"
              className="font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2"
            >
              sales@naturexpress.in
            </a>
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {TRUST_BADGES.map((badge) => {
              const BadgeIcon = badge.icon;
              return (
                <span
                  key={badge.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-600"
                >
                  <BadgeIcon className="w-3.5 h-3.5 text-slate-500" />
                  {badge.label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
