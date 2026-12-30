'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, X, Calculator } from '@phosphor-icons/react';

export default function ComparisonSection() {
  const [shipmentsPerMonth, setShipmentsPerMonth] = useState(8);

  const manualHours = shipmentsPerMonth * 18;
  const manualCostInr = shipmentsPerMonth * 35000;
  const nxHours = Math.max(1, Math.round(shipmentsPerMonth * 0.25));
  const nxPlanLabel = shipmentsPerMonth <= 5 ? 'Pro Annual' : 'Enterprise';
  const nxCostInr = shipmentsPerMonth <= 5 ? 7417 : 25000;
  const savingsInr = Math.max(0, manualCostInr - nxCostInr);

  return (
    <section className="bg-[#f7f7f4] py-16 sm:py-24 border-b border-[#e5e4de]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0f4c3a] mb-2">
            Why Exporters Switch
          </p>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold text-[#0d1411] tracking-tight mb-3">
            Stop paying consultants ₹35,000 per shipment.
          </h2>
          <p className="text-base text-slate-600">
            Slide to match your monthly EU export volume and see the immediate time and cost impact.
          </p>
        </div>

        {/* Interactive ROI Simulator */}
        <div className="bg-white border border-[#e5e4de] rounded-3xl p-6 sm:p-8 shadow-xs mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#e5e4de]">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="nx-roi-slider" className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <Calculator size={15} weight="duotone" className="text-[#0f4c3a]" />
                  Monthly EU Shipments
                </label>
                <span className="text-lg font-extrabold text-[#0f4c3a] tabular-nums">
                  {shipmentsPerMonth} shipment{shipmentsPerMonth > 1 ? 's' : ''}/mo
                </span>
              </div>
              <input
                id="nx-roi-slider"
                type="range"
                min={1}
                max={30}
                value={shipmentsPerMonth}
                onChange={(e) => setShipmentsPerMonth(Number(e.target.value))}
                className="w-full accent-[#0f4c3a] cursor-pointer"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 shrink-0 w-full md:w-auto">
              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#fafaf8] border border-[#e5e4de] min-w-0">
                <div className="text-[10px] font-bold uppercase text-slate-500">Hours Saved / Mo</div>
                <div className="text-lg sm:text-xl font-extrabold text-[#0d1411] tabular-nums mt-0.5 truncate">
                  {manualHours - nxHours} hrs
                </div>
              </div>
              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#eaf2ee] border border-[#cce0d6] min-w-0">
                <div className="text-[10px] font-bold uppercase text-[#0f4c3a]">Monthly Savings</div>
                <div className="text-lg sm:text-xl font-extrabold text-[#0f4c3a] tabular-nums mt-0.5 truncate">
                  ₹{savingsInr.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 p-3 sm:p-3.5 rounded-2xl bg-[#0d1411] text-white min-w-0">
                <div className="text-[10px] font-bold uppercase text-slate-400">Turnaround</div>
                <div className="text-lg sm:text-xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
                  ~4 mins
                </div>
              </div>
            </div>
          </div>

          {/* Side-by-Side Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
            <motion.div
              whileHover={{ y: -2 }}
              className="p-6 rounded-2xl bg-[#fafaf8] border border-[#e5e4de]"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Manual Spreadsheets &amp; Consultants
              </div>
              <div className="text-2xl font-extrabold text-slate-700 mb-4 tabular-nums">
                ₹{manualCostInr.toLocaleString('en-IN')}/mo · {manualHours} hrs
              </div>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {[
                  'Manual KML/Excel cleanup and broken ring errors',
                  'No pre-purchase screening before paying middlemen',
                  'False-positive port holds on shade-grown coffee',
                  'Scattered PDFs with no 5-year Article 12 audit trail',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <X size={16} weight="bold" className="text-rose-500 shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              className="p-6 rounded-2xl bg-[#0d1411] text-white border border-[#0f4c3a] shadow-lg"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                NatureXpress EUDR ({nxPlanLabel})
              </div>
              <div className="text-2xl font-extrabold text-white mb-4 tabular-nums">
                {shipmentsPerMonth <= 5 ? `₹${nxCostInr.toLocaleString('en-IN')}/mo` : `From ₹${nxCostInr.toLocaleString('en-IN')}/mo`} · {nxHours} hrs
              </div>
              <ul className="space-y-2.5 text-sm text-slate-200">
                {[
                  '1-Click Geo-Healer fixes KML, UTM & bow-tie polygons',
                  'Pre-Purchase Gate blocks risky lots before advance',
                  'ESA Sentinel-2 (10m) with shade-coffee calibration',
                  'TRACES NT XML, Buyer Passport & 5-Year Vault included',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check size={16} weight="bold" className="text-emerald-400 shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
