'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { List, X, ArrowRight, ShieldCheck, Broadcast } from '@phosphor-icons/react';
import BrandLogo from '@/components/BrandLogo';
import { playTap } from '@/lib/microFeedback';

const NAV_LINKS = [
  { label: 'Platform', href: '#platform' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Deliverables', href: '#deliverables' },
  { label: 'Free GeoJSON Fixer', href: '/tools/geojson-fixer' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Contact', href: '/contact' },
];

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Live regulatory status strip */}
      <div className="bg-[#0d1411] text-slate-200 px-4 py-2 text-center border-b border-white/10">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Broadcast size={14} weight="duotone" className="shrink-0" />
            EU Deforestation Regulation (2023/1115) · Avoid Port Holds &amp; 4% Penalties
          </span>
          <span className="hidden sm:inline text-white/20">|</span>
          <Link
            href="/signup"
            className="font-semibold text-white hover:text-emerald-300 underline underline-offset-2 transition-colors"
          >
            Test 5 farm plots free →
          </Link>
        </div>
      </div>

      {/* Sticky glass navbar */}
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 ${
          scrolled
            ? 'bg-white/90 backdrop-blur-xl border-b border-[#e5e4de] shadow-[0_4px_24px_rgba(15,76,58,0.06)]'
            : 'bg-[#f7f7f4]/90 backdrop-blur-md border-b border-[#e5e4de]/70'
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c3a] rounded-md">
            <BrandLogo />
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-4 xl:gap-7 min-w-0">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-slate-600 hover:text-[#0f4c3a] whitespace-nowrap transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-[#0f4c3a] hover:after:w-full after:transition-all after:duration-200"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="px-3.5 xl:px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-[#e5e4de] rounded-xl whitespace-nowrap transition-colors"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="group inline-flex items-center gap-1.5 px-3.5 xl:px-4 py-2 text-sm font-bold text-white bg-[#0f4c3a] hover:bg-[#0b3b2d] rounded-xl shadow-[0_2px_10px_rgba(15,76,58,0.25)] whitespace-nowrap transition-all hover:-translate-y-0.5"
            >
              Start Free
              <ArrowRight size={15} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <Link
              href="/signup"
              className="px-3 py-1.5 text-xs font-bold text-white bg-[#0f4c3a] hover:bg-[#0b3b2d] rounded-lg transition-colors"
            >
              Start Free
            </Link>
            <button
              type="button"
              onClick={() => { setMobileOpen((prev) => !prev); playTap(); }}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className="min-h-[42px] min-w-[42px] flex items-center justify-center p-2 rounded-lg border border-[#e5e4de] bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {mobileOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div id="mobile-nav-drawer" className="lg:hidden bg-white border-t border-[#e5e4de] px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-[#f7f7f4] hover:text-[#0f4c3a]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#e5e4de] flex gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl border border-[#e5e4de] text-sm font-semibold text-slate-700"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2.5 rounded-xl bg-[#0f4c3a] text-white text-sm font-bold flex items-center justify-center gap-1"
              >
                <ShieldCheck size={16} weight="duotone" /> Start Free
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
