'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

interface ShellContextType {
  railCollapsed: boolean;
  toggleRail: () => void;
  setRailCollapsed: (next: boolean) => void;
  inboxOpen: boolean;
  setInboxOpen: (next: boolean) => void;
  toggleInbox: () => void;
}

const ShellContext = createContext<ShellContextType | undefined>(undefined);

const STORAGE_KEY = 'nx_rail_collapsed';

export function ShellProvider({ children }: { children: React.ReactNode }) {
  // SSR-safe: always start expanded on server & initial hydration, then sync from localStorage
  const [railCollapsed, setRailCollapsedState] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '1' || saved === 'true') {
        setRailCollapsedState(true);
      }
    } catch {
      // Ignore storage errors (private mode / blocked storage)
    }
  }, []);

  const setRailCollapsed = useCallback((next: boolean) => {
    setRailCollapsedState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleRail = useCallback(() => {
    setRailCollapsedState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleInbox = useCallback(() => {
    setInboxOpen((prev) => !prev);
  }, []);

  return (
    <ShellContext.Provider
      value={{
        railCollapsed,
        toggleRail,
        setRailCollapsed,
        inboxOpen,
        setInboxOpen,
        toggleInbox,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error('useShell must be used inside ShellProvider');
  }
  return ctx;
}
