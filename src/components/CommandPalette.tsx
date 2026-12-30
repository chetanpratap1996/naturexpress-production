'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/AppContext';
import {
  HOME_ITEM,
  NAV_GROUPS,
  ADMINISTRATION_ITEMS,
  PALETTE_ACTIONS,
  type NavIconKey,
} from '@/lib/navigation';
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
  Handshake,
  RocketLaunch,
  BellRinging,
  Pulse,
  X,
  ArrowElbowDownLeft,
} from '@phosphor-icons/react';

interface PaletteItem {
  id: string;
  label: string;
  group: 'Actions' | 'Navigation' | 'Administration' | 'Shipments';
  href: string;
  keywords: string[];
  icon: React.ReactNode;
}

function renderIcon(key: NavIconKey) {
  switch (key) {
    case 'home': return <SquaresFour size={16} weight="duotone" />;
    case 'shield': return <ShieldCheck size={16} weight="duotone" />;
    case 'package': return <Package size={16} weight="duotone" />;
    case 'upload': return <UploadSimple size={16} weight="duotone" />;
    case 'map': return <MapTrifold size={16} weight="duotone" />;
    case 'file': return <FileText size={16} weight="duotone" />;
    case 'folder': return <FolderOpen size={16} weight="duotone" />;
    case 'handshake': return <Handshake size={16} weight="duotone" />;
    case 'warehouse': return <Warehouse size={16} weight="duotone" />;
    case 'mobile': return <DeviceMobile size={16} weight="duotone" />;
    case 'users': return <UsersThree size={16} weight="duotone" />;
    case 'gear': return <GearSix size={16} weight="duotone" />;
    case 'rocket': return <RocketLaunch size={16} weight="duotone" />;
    case 'bell': return <BellRinging size={16} weight="duotone" />;
    case 'pulse': return <Pulse size={16} weight="duotone" />;
  }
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
    const actionItems: PaletteItem[] = PALETTE_ACTIONS.map((a) => ({
      id: a.id,
      label: a.label,
      group: 'Actions',
      href: a.href,
      keywords: a.keywords,
      icon: renderIcon(a.iconKey),
    }));

    const navItems: PaletteItem[] = [HOME_ITEM, ...NAV_GROUPS.flatMap((g) => g.items)].map((n) => ({
      id: `nav-${n.href}`,
      label: n.badge ? `${n.label} (${n.badge})` : n.label,
      group: 'Navigation',
      href: n.href,
      keywords: n.keywords,
      icon: renderIcon(n.iconKey),
    }));

    const adminItems: PaletteItem[] = ADMINISTRATION_ITEMS.map((n) => ({
      id: `adm-${n.href}`,
      label: n.label,
      group: 'Administration',
      href: n.href,
      keywords: n.keywords,
      icon: renderIcon(n.iconKey),
    }));

    const shipItems: PaletteItem[] = (shipments || []).slice(0, 8).map((s) => ({
      id: `ship-${s.id}`,
      label: `${s.shipment_name || 'Shipment'} (${s.product_type || 'EUDR'} · ${s.destination_country || 'EU'})`,
      group: 'Shipments',
      href: `/shipments/${s.id}`,
      keywords: [s.shipment_name || '', s.product_type || '', s.destination_country || '', 'shipment'],
      icon: <Package size={16} weight="duotone" />,
    }));

    return [...actionItems, ...navItems, ...adminItems, ...shipItems];
  }, [shipments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q) ||
        i.keywords.some((k) => k.toLowerCase().includes(q))
    );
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

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      selectItem(filtered[activeIndex]);
    }
  };

  if (!open) return null;

  const grouped = filtered.reduce<Record<string, Array<{ item: PaletteItem; idx: number }>>>((acc, item, idx) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push({ item, idx });
    return acc;
  }, {});

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump Command Palette"
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(20, 24, 21, 0.45)',
        backdropFilter: 'blur(3px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '12vh 16px 24px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 540,
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e5e4de',
          boxShadow: '0 24px 64px rgba(20, 24, 21, 0.22)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '70vh',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 14px',
            borderBottom: '1px solid #e5e4de',
          }}
        >
          <MagnifyingGlass size={18} weight="bold" color="#5c635e" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search pages, shipments, DDS, pre-purchase, or import..."
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 14,
              color: '#141815',
              background: 'transparent',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close search"
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              border: '1px solid #e5e4de',
              background: '#f4f3ee',
              color: '#5c635e',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={14} weight="bold" />
          </button>
        </div>

        <div ref={listRef} style={{ flex: 1, overflowY: 'auto', padding: '8px 8px 12px' }}>
          {filtered.length === 0 ? (
            <p style={{ margin: '28px 0', textAlign: 'center', fontSize: 13, color: '#7a827c' }}>
              No matching pages or shipments found.
            </p>
          ) : (
            Object.entries(grouped).map(([groupName, entries]) => (
              <div key={groupName} style={{ marginBottom: 8 }}>
                <p
                  style={{
                    margin: '6px 10px 4px',
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: '#7a827c',
                  }}
                >
                  {groupName}
                </p>
                {entries.map(({ item, idx }) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-idx={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 10px',
                        borderRadius: 8,
                        border: 'none',
                        background: isActive ? '#eaf2ee' : 'transparent',
                        color: isActive ? '#0f4c3a' : '#26302a',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: 13,
                        fontWeight: isActive ? 700 : 500,
                        fontFamily: 'inherit',
                      }}
                    >
                      <span style={{ color: isActive ? '#0f4c3a' : '#5c635e', display: 'flex', flexShrink: 0 }}>
                        {item.icon}
                      </span>
                      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                      {isActive && <ArrowElbowDownLeft size={14} weight="bold" color="#0f4c3a" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 14px',
            borderTop: '1px solid #e5e4de',
            background: '#fafaf8',
            fontSize: 11,
            color: '#7a827c',
          }}
        >
          <span>Use ↑↓ arrows to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
