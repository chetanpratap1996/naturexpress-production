'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  MagnifyingGlass,
  SquaresFour,
  ShieldCheck,
  Package,
  UploadSimple,
  MapTrifold,
  FileText,
  FolderOpen,
  UsersThree,
  Warehouse,
  DeviceMobile,
  GearSix,
  Plus,
  X,
  ArrowElbowDownLeft,
} from '@phosphor-icons/react';

interface PaletteItem {
  id: string;
  label: string;
  group: 'Actions' | 'Navigation' | 'Shipments';
  href: string;
  icon: React.ReactNode;
}

export default function CommandPalette() {
  const router = useRouter();
  const { shipments } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => {
          const next = !o;
          if (next) {
            setActiveIndex(0);
            setQuery('');
          }
          return next;
        });
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onOpenEvent = () => {
      setActiveIndex(0);
      setQuery('');
      setOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('nx:open-palette', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('nx:open-palette', onOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items: PaletteItem[] = useMemo(() => {
    const base: PaletteItem[] = [
      { id: 'act-ship', label: 'New Shipment', group: 'Actions', href: '/shipments/new', icon: <Plus size={16} weight="bold" /> },
      { id: 'act-imp', label: 'Import Farms (Excel / CSV / GeoJSON)', group: 'Actions', href: '/shipments/import', icon: <UploadSimple size={16} weight="duotone" /> },
      { id: 'act-dds', label: 'New EU Filing (DDS)', group: 'Actions', href: '/dds/new', icon: <FileText size={16} weight="duotone" /> },
      { id: 'act-pre', label: 'Run Pre-Purchase Screener', group: 'Actions', href: '/pre-purchase', icon: <ShieldCheck size={16} weight="duotone" /> },
      { id: 'nav-ov', label: 'Overview Dashboard', group: 'Navigation', href: '/dashboard', icon: <SquaresFour size={16} weight="duotone" /> },
      { id: 'nav-sh', label: 'All Shipments', group: 'Navigation', href: '/shipments/list', icon: <Package size={16} weight="duotone" /> },
      { id: 'nav-fm', label: 'Farms & Map', group: 'Navigation', href: '/farmers', icon: <MapTrifold size={16} weight="duotone" /> },
      { id: 'nav-dd', label: 'EU Filings (DDS)', group: 'Navigation', href: '/dds', icon: <FileText size={16} weight="duotone" /> },
      { id: 'nav-dc', label: 'Document Vault', group: 'Navigation', href: '/documents', icon: <FolderOpen size={16} weight="duotone" /> },
      { id: 'nav-sp', label: 'Suppliers', group: 'Navigation', href: '/suppliers', icon: <UsersThree size={16} weight="duotone" /> },
      { id: 'nav-ag', label: 'Aggregators & Silos', group: 'Navigation', href: '/aggregators', icon: <Warehouse size={16} weight="duotone" /> },
      { id: 'nav-fc', label: 'Field Capture PWA', group: 'Navigation', href: '/field-capture', icon: <DeviceMobile size={16} weight="duotone" /> },
      { id: 'nav-st', label: 'Settings & EORI', group: 'Navigation', href: '/settings', icon: <GearSix size={16} weight="duotone" /> },
    ];
    const shipItems: PaletteItem[] = (shipments || []).slice(0, 8).map((s) => ({
      id: `ship-${s.id}`,
      label: `${s.shipment_name || 'Shipment'} (${s.product_type || 'EUDR'} · ${s.destination_country || 'EU'})`,
      group: 'Shipments',
      href: `/shipments/${s.id}`,
      icon: <Package size={16} weight="duotone" />,
    }));
    return [...base, ...shipItems];
  }, [shipments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`);
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const selectItem = (item: PaletteItem) => {
    setOpen(false);
    setQuery('');
    router.push(item.href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      selectItem(filtered[activeIndex]);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump command palette"
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 24, 21, 0.48)',
        backdropFilter: 'blur(3px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: 'max(10vh, calc(24px + env(safe-area-inset-top, 0px)))',
        paddingLeft: 14,
        paddingRight: 14,
        paddingBottom: 'env(safe-area-inset-bottom, 16px)',
      }}
    >
      <div
        className="nx-scale-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 560,
          background: '#ffffff',
          borderRadius: 16,
          border: '1px solid #e5e4de',
          boxShadow: '0 24px 60px rgba(20, 24, 21, 0.22)',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderBottom: '1px solid #f2f1ec' }}>
          <MagnifyingGlass size={18} weight="bold" color="#5c635e" />
          <input
            ref={inputRef}
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to shipment, page, or action…"
            aria-label="Search commands, pages, and shipments"
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#141815', background: 'transparent', minWidth: 0 }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close quick jump"
            style={{
              background: '#f4f3ee',
              border: '1px solid #e5e4de',
              borderRadius: 7,
              width: 30,
              height: 30,
              cursor: 'pointer',
              color: '#5c635e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={14} weight="bold" />
          </button>
        </div>

        <div ref={listRef} role="listbox" style={{ maxHeight: 'min(360px, 55dvh)', overflowY: 'auto', padding: 8 }}>
          {filtered.length === 0 ? (
            <p style={{ textAlign: 'center', fontSize: 13, color: '#7a827c', padding: '28px 12px', margin: 0 }}>
              No matching commands for &ldquo;{query}&rdquo;
            </p>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-idx={idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectItem(item)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: 'none',
                    background: isSelected ? '#eaf2ee' : 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: 13,
                    color: isSelected ? '#0f4c3a' : '#141815',
                    transition: 'background 0.1s',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span style={{ color: isSelected ? '#0f4c3a' : '#5c635e', flexShrink: 0, display: 'flex' }}>{item.icon}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: isSelected ? 700 : 500 }}>
                      {item.label}
                    </span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: isSelected ? '#0f4c3a' : '#7a827c', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {item.group}
                    </span>
                    {isSelected && <ArrowElbowDownLeft size={12} weight="bold" color="#0f4c3a" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div style={{ padding: '8px 14px', borderTop: '1px solid #f2f1ec', background: '#fafaf8', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: '#7a827c' }}>
          <span>↑↓ Navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
