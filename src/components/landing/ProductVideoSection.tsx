'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  X,
  ArrowRight,
  Sparkle,
  ShieldCheck,
  DeviceMobile,
  MonitorPlay,
} from '@phosphor-icons/react';

const DESKTOP_VIDEO_SRC = '/EUDR-Launch-V3-16x9.mp4';
const MOBILE_VIDEO_SRC = '/EUDR-Launch-V3-9x16.mp4';

/**
 * Returns true on mobile viewports (< 768px) after hydration so we mount ONLY
 * the exact matching aspect-ratio video (9:16 on phones, 16:9 on PC/tablet).
 */
export function useIsMobileVideo(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

/**
 * Shared cinematic lightbox modal triggered from Hero "Watch Product Film".
 * Zero bytes are fetched until the modal is opened.
 */
export function ProductVideoModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const isMobile = useIsMobileVideo();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const videoSrc = isMobile ? MOBILE_VIDEO_SRC : DESKTOP_VIDEO_SRC;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="NatureXpress EUDR Product Film"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full ${
              isMobile ? 'max-w-[360px]' : 'max-w-5xl'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video"
              className="absolute -top-11 right-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-sm border border-white/15 cursor-pointer transition-colors"
            >
              <X size={14} weight="bold" />
              Close
            </button>

            <div
              className={`w-full overflow-hidden rounded-2xl bg-black border border-white/15 shadow-[0_32px_80px_rgba(0,0,0,0.65)] ${
                isMobile ? 'aspect-[9/16] max-h-[80dvh] mx-auto' : 'aspect-video'
              }`}
            >
              <video
                key={videoSrc}
                src={videoSrc}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="w-full h-full object-contain bg-black"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Dedicated spotlight section showcasing the V3 Launch Film.
 * Click-to-play facade ensures 0 MB downloaded during initial page load.
 * Strictly mounts 9:16 video on mobile (< 768px) and 16:9 video on PC/tablet (>= 768px).
 */
export default function ProductVideoSection() {
  const isMobile = useIsMobileVideo();
  const [playing, setPlaying] = useState(false);

  const videoSrc = isMobile ? MOBILE_VIDEO_SRC : DESKTOP_VIDEO_SRC;

  return (
    <section
      id="product-film"
      className="relative bg-[#0b1612] text-white overflow-hidden border-b border-white/10"
    >
      {/* Subtle botanical glow accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/4 w-[520px] h-[520px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.16)_0%,transparent_70%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-1/4 w-[480px] h-[480px] rounded-full bg-[radial-gradient(circle,rgba(15,76,58,0.28)_0%,transparent_70%)] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 text-[11px] font-bold tracking-wider uppercase mb-4">
            <Sparkle size={13} weight="duotone" />
            Product Film · Launch V3
          </div>
          <h2 className="font-[family-name:var(--font-outfit)] text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white mb-3">
            See NatureXpress EUDR in Action
          </h2>
          <p className="text-sm sm:text-base text-emerald-100/75 leading-relaxed">
            From farm GPS capture to satellite deforestation screening, risk checks, and TRACES NT XML submission — built for real Indian export teams.
          </p>
        </div>

        {/* Responsive aspect-locked player frame */}
        <div
          className={`mx-auto ${
            isMobile ? 'max-w-[330px]' : 'max-w-5xl'
          }`}
        >
          <div
            className={`relative w-full overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-[#0f1f19] shadow-[0_28px_80px_rgba(0,0,0,0.55)] ${
              isMobile ? 'aspect-[9/16]' : 'aspect-video'
            }`}
          >
            {playing ? (
              <video
                key={videoSrc}
                src={videoSrc}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="w-full h-full object-contain bg-black"
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label={`Play NatureXpress EUDR ${isMobile ? 'vertical' : 'widescreen'} product video`}
                className="group absolute inset-0 w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,0.20)_0%,rgba(11,22,18,0.96)_72%)]"
              >
                {/* Decorative topographic lines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_70%_at_50%_50%,#000_30%,transparent_100%)]"
                />

                {/* Top pill indicator */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-100 backdrop-blur-xs">
                    {isMobile ? (
                      <>
                        <DeviceMobile size={13} weight="duotone" />
                        9:16 Mobile Cut
                      </>
                    ) : (
                      <>
                        <MonitorPlay size={13} weight="duotone" />
                        16:9 Widescreen Cut
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/25 text-[10.5px] font-bold text-emerald-200">
                    <ShieldCheck size={12} weight="duotone" />
                    HD
                  </span>
                </div>

                {/* Glowing Play Button */}
                <div className="relative mb-5">
                  <span className="absolute -inset-4 rounded-full bg-emerald-400/20 animate-ping" />
                  <span className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-emerald-500 text-[#071510] shadow-[0_12px_40px_rgba(16,185,129,0.5)] transition-transform duration-200 group-hover:scale-105">
                    <Play size={34} weight="fill" className="ml-1" />
                  </span>
                </div>

                <p className="relative font-[family-name:var(--font-outfit)] text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  Watch the Launch Film
                </p>
                <p className="relative mt-1.5 text-xs sm:text-sm text-emerald-100/70 max-w-sm">
                  Tap to play with sound — streams smoothly on desktop and mobile.
                </p>
              </button>
            )}
          </div>
        </div>

        {/* Bottom CTA strip */}
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#071510] font-extrabold text-sm transition-colors"
          >
            Test 5 Farm Plots Free
            <ArrowRight size={15} weight="bold" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition-colors"
          >
            Book a Live Walkthrough
          </Link>
        </div>
      </div>
    </section>
  );
}
