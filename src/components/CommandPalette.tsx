'use client';

import { useEffect, useState, useMemo } from 'react';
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('nx:open-palette', onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('nx:open-palette', onOpenEvent);
    };
  }, []);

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

  if (!open) return null;

  return (
    <div
      onClick={() => setOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '12vh',
        paddingLeft: 16,
        paddingRight: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 540,
          background: '#fff',
          borderRadius: 16,
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid #f1f5f9' }}>
          <MagnifyingGlass size={18} weight="duotone" color="#64748b" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to shipment, page, or action…"
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#0f172a', background: 'transparent' }}
          />
          <button
            onClick={() => setOpen(false)}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: 6, padding: '4px 6px', cursor: 'pointer', color: '#64748b', display: 'flex' }}
          >
            <X size={14} weight="bold" />
          </button>
        </div>
        <div style={{ maxHeight: 360, overflowY: 'auto', padding: 8 }}>
          {filtered.length === 0 ? (
            <p style={{ textAlign: 'center', fontSize: 13, color: '#94a3b8', padding: '24px 12px', margin: 0 }}>
              No matching commands
            </p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                  router.push(item.href);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 13,
                  color: '#0f172a',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ color: '#1a56db', flexShrink: 0, display: 'flex' }}>{item.icon}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                    {item.label}
                  </span>
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', flexShrink: 0 }}>
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
