'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';
import { AppProvider } from '@/lib/AppContext';
import Navbar from '@/components/Navbar';
import CommandPalette from '@/components/CommandPalette';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  return (
    <AppProvider>
      <div style={{ display: 'flex', width: '100%', height: '100dvh', overflow: 'hidden' }}>
        <Navbar />
        <main ref={mainRef} className="nx-main-content">
          {children}
        </main>
        <CommandPalette />
        <Toaster richColors position="top-right" closeButton />
      </div>
      <style>{`
        .nx-main-content {
          flex: 1;
          height: 100dvh;
          overflow-y: auto;
          overflow-x: hidden;
          margin-left: 220px;
          min-width: 0;
          background: #f7f7f4;
          display: flex;
          flex-direction: column;
          -webkit-overflow-scrolling: touch;
        }
        @media (max-width: 1023px) {
          .nx-main-content {
            margin-left: 0 !important;
            padding-top: 56px !important;
          }
        }
      `}</style>
    </AppProvider>
  );
}
