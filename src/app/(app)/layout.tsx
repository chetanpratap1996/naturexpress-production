'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';
import { AppProvider } from '@/lib/AppContext';
import { ShellProvider, useShell } from '@/lib/ShellContext';
import Navbar from '@/components/Navbar';
import CommandPalette from '@/components/CommandPalette';
import FloatingActionSystem from '@/components/FloatingActionSystem';

function AppLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const { railCollapsed, setInboxOpen } = useShell();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    setInboxOpen(false);
  }, [pathname, setInboxOpen]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <>
      <div
        className="nx-shell-root"
        data-rail={railCollapsed ? 'collapsed' : 'expanded'}
        style={{
          display: 'flex',
          width: '100%',
          height: '100dvh',
          overflow: 'hidden',
          ['--nx-rail-width' as string]: railCollapsed ? '68px' : '232px',
        }}
      >
        <Navbar />
        <main ref={mainRef} className="nx-main-content">
          {children}
        </main>
        <FloatingActionSystem />
        <CommandPalette />
        <Toaster
          richColors
          position="top-right"
          closeButton
          offset="calc(14px + env(safe-area-inset-top, 0px))"
        />
      </div>
      <style>{`
        .nx-main-content {
          flex: 1;
          height: 100dvh;
          overflow-y: auto;
          overflow-x: hidden;
          margin-left: var(--nx-rail-width, 232px);
          min-width: 0;
          background: #f7f7f4;
          display: flex;
          flex-direction: column;
          padding-bottom: 56px;
          scroll-padding-bottom: 72px;
          transition: margin-left 0.18s cubic-bezier(0.16, 1, 0.3, 1);
          -webkit-overflow-scrolling: touch;
        }
        /* Adaptive tablet icon rail (768px - 1023px) */
        @media (min-width: 768px) and (max-width: 1023px) {
          .nx-main-content {
            margin-left: 68px !important;
            padding-top: env(safe-area-inset-top, 0px) !important;
            padding-bottom: 56px !important;
          }
        }
        /* Mobile shell (< 768px): topbar + docked 5-slot bottom nav */
        @media (max-width: 767px) {
          .nx-main-content {
            margin-left: 0 !important;
            padding-top: calc(56px + env(safe-area-inset-top, 0px)) !important;
            padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px)) !important;
            scroll-padding-bottom: calc(108px + env(safe-area-inset-bottom, 0px)) !important;
          }
        }
      `}</style>
    </>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppProvider>
      <ShellProvider>
        <AppLayoutShell>{children}</AppLayoutShell>
      </ShellProvider>
    </AppProvider>
  );
}
