'use client';

import { useState } from 'react';
import { Plus, Minus } from '@phosphor-icons/react';
import { LANDING_FAQS } from './faqData';

export default function FAQSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-[#f7f7f4] py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-3">
            Frequently Asked Questions
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-3">
            Questions Indian exporters ask us
          </h2>
          <p className="text-base text-slate-600">
            Clear answers on EUDR rules, TRACES NT filing, geolocation, and billing.
          </p>
        </div>

        <div className="bg-white border border-[#e5e4de] rounded-2xl divide-y divide-[#e5e4de] px-5 sm:px-8">
          {LANDING_FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f4c3a] rounded-md"
                >
                  <span className="font-[family-name:var(--font-outfit)] text-sm sm:text-base font-bold text-[#0d1411]">
                    {item.q}
                  </span>
                  <span className="w-7 h-7 rounded-full bg-[#f7f7f4] border border-[#e5e4de] flex items-center justify-center text-[#0f4c3a] shrink-0">
                    {isOpen ? <Minus size={16} weight="bold" /> : <Plus size={16} weight="bold" />}
                  </span>
                </button>
                {isOpen && (
                  <div id={panelId} className="pb-5 pr-8 text-sm text-slate-600 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
