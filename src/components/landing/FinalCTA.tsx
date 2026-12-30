import Link from 'next/link';
import { ArrowRight, Phone, ShieldCheck, LockKey, GlobeHemisphereEast, Archive } from '@phosphor-icons/react/dist/ssr';

const TRUST_BADGES = [
  { icon: LockKey, label: 'AES-256 Encrypted' },
  { icon: ShieldCheck, label: 'GDPR Aligned' },
  { icon: Archive, label: '5-Year Audit Retention' },
  { icon: GlobeHemisphereEast, label: 'EU 2023/1115 & TRACES NT' },
];

export default function FinalCTA() {
  return (
    <section className="bg-[#f7f7f4] py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0d1411] text-white border border-white/10 rounded-3xl px-6 py-12 sm:px-12 sm:py-16 text-center shadow-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3">
            Get EUDR Ready
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-white tracking-tight mb-4 max-w-2xl mx-auto">
            Ship your next EU export batch with audit-ready traceability evidence.
          </h2>
          <p className="text-base text-slate-300 mb-8 max-w-xl mx-auto">
            Run a complimentary 5-plot Pre-Purchase Satellite Check on your own farm
            coordinates—no credit card required. Need help with a large supplier network? Speak directly with our team.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5 mb-5">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0f4c3a] hover:bg-[#13634c] text-white font-bold text-sm sm:text-base shadow-lg transition-all hover:-translate-y-0.5"
            >
              Start Free Compliance Check
              <ArrowRight size={16} weight="bold" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm sm:text-base border border-white/15 transition-colors"
            >
              <Phone size={16} weight="duotone" className="text-emerald-400" />
              Schedule a Walkthrough
            </Link>
          </div>

          <p className="text-xs text-slate-400 mb-8">
            Direct founder &amp; sales desk:{' '}
            <a
              href="tel:+918077170715"
              className="font-semibold text-white hover:text-emerald-300 underline underline-offset-2"
            >
              +91 80771 70715
            </a>{' '}
            ·{' '}
            <a
              href="mailto:sales@naturexpress.in"
              className="font-semibold text-white hover:text-emerald-300 underline underline-offset-2"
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300"
                >
                  <BadgeIcon size={15} weight="duotone" className="text-emerald-400" />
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
