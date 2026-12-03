'use client';

import { motion } from 'motion/react';

const ITEMS = [
  'Coffee (Arabica & Robusta · HS 0901)',
  'Cocoa Beans & Paste (HS 1801)',
  'Soybean & Meal (HS 1201)',
  'Timber & Wood (HS 4403)',
  'Natural Rubber (HS 4001)',
  'TRACES NT XML Ready',
  'RFC 7946 GeoJSON (WGS 84)',
  'ESA Sentinel-2 (10m)',
  'EU Regulation 2023/1115',
  'Karnataka · Kerala · Tamil Nadu · Gujarat',
];

export default function CommoditiesStrip() {
  return (
    <section className="bg-[#0d1411] text-white border-b border-white/10 py-3.5 overflow-hidden">
      <div className="relative flex overflow-hidden">
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-6 whitespace-nowrap will-change-transform"
        >
          {[...ITEMS, ...ITEMS].map((item, idx) => (
            <span key={idx} className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              {item}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
