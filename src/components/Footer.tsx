'use client';

import React from 'react';
import Link from 'next/link';
import { Phone, LockKey, ShieldCheck, GlobeHemisphereEast, HardDrives } from '@phosphor-icons/react';
import { SUPPORT_HOURS } from '@/lib/support-hours';
import BrandLogo from '@/components/BrandLogo';

const PLATFORM_LINKS = [
  { label: 'Features', href: '/#platform' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Audit Deliverables', href: '/#deliverables' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Request Demo', href: '/contact' },
];

const COMPANY_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Refund Policy', href: '/refund' },
  { label: 'Contact', href: '/contact' },
];

const RESOURCE_LINKS = [
  { label: 'Free EUDR Pre-Check Tool', href: '/check' },
  { label: 'EUDR Re-Export Desk', href: '/re-export' },
  { label: 'Free TRACES GeoJSON Fixer', href: '/tools/geojson-fixer' },
  { label: 'Demo Buyer Passport', href: '/passport/demo' },
  { label: 'EUDR Benchmark & Research', href: '/research' },
  { label: 'Open Dirty GPS Dataset', href: '/research/dirty-gps-test' },
  { label: '50-Prompt AI Visibility Index', href: '/research/ai-visibility-index' },
  { label: 'Data Quality Standard v1.0', href: '/research/data-quality-standard' },
  { label: 'EUDR Compliance Guide', href: '/blog/eudr-compliance-indian-coffee-exporters-2026' },
  { label: 'Sample Audit Report (PDF)', href: '/sample_report.pdf', external: true },
  { label: 'Supplier Portal', href: '/supplier-portal' },
  { label: 'support@naturexpress.in', href: 'mailto:support@naturexpress.in', external: true },
];

const EUROPE_LINKS = [
  { label: 'Germany (DE)', href: '/de' },
  { label: 'Italy (IT)', href: '/it' },
  { label: 'Netherlands (NL)', href: '/nl' },
  { label: 'NL Re-Export Desk', href: '/re-export/netherlands' },
  { label: 'Belgium Re-Export Desk', href: '/re-export/belgium' },
];

const LINK_COLS = [
  { title: 'Platform', links: PLATFORM_LINKS },
  { title: 'Europe & Trade', links: EUROPE_LINKS },
  { title: 'Company', links: COMPANY_LINKS },
  { title: 'Resources', links: RESOURCE_LINKS },
];

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 pt-14 pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-[env(safe-area-inset-bottom,0px)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-200">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-4">
            <Link href="/" className="inline-block">
              <BrandLogo />
            </Link>

            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              EUDR compliance intelligence for Indian coffee, cocoa, soy, timber, and
              rubber exporters. Built for clean farm-to-customs traceability.
            </p>

            <div className="text-xs text-slate-500 leading-relaxed">
              <p className="font-semibold text-slate-700 uppercase tracking-wider mb-0.5">
                Pratwi Solutions Pvt. Ltd. (NatureXpress)
              </p>
              <p>Vijay Nagar, Indore, Madhya Pradesh 452010, India</p>
            </div>

            {/* Founder Direct Contact */}
            <div className="inline-flex flex-col gap-1 px-4 py-3 rounded-xl bg-[#f7f7f4] border border-[#e5e4de]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#0f4c3a]">
                Founder Direct Contact
              </span>
              <a
                href="tel:+918077170715"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#0d1411] hover:text-[#0f4c3a] transition-colors"
              >
                <Phone size={14} weight="duotone" className="text-[#0f4c3a]" />
                +91 80771 70715
              </a>
              <span className="text-[11px] text-slate-500">{SUPPORT_HOURS.short}</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600">
                <LockKey size={13} weight="duotone" /> AES-256
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600">
                <ShieldCheck size={13} weight="duotone" /> GDPR
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-600">
                <GlobeHemisphereEast size={13} weight="duotone" /> EU 2023/1115
              </span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
            {LINK_COLS.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-4">
                  {col.title}
                </p>
                <ul className="space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {'external' in link && link.external ? (
                        <a
                          href={link.href}
                          target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                          rel={link.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                          className="text-sm text-slate-600 hover:text-[#0f4c3a] transition-colors"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-sm text-slate-600 hover:text-[#0f4c3a] transition-colors"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 Pratwi Solutions Private Limited. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <LockKey size={14} weight="duotone" className="text-slate-400" />
              Data encrypted end-to-end
            </span>
            <span className="inline-flex items-center gap-1.5">
              <HardDrives size={14} weight="duotone" className="text-slate-400" />
              Hosted on secure cloud infrastructure
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
