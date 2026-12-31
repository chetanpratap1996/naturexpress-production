'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  SquaresFour,
  ShieldCheck,
  Package,
  FileText,
  GlobeHemisphereWest,
  Pulse,
  MapTrifold,
  Handshake,
  FolderLock,
  SealCheck,
  CloudArrowUp,
  DeviceMobileCamera,
  CaretRight,
  CaretDoubleLeft,
  CaretDoubleRight,
  List,
  X,
  MagnifyingGlass,
  BellRinging,
} from '@phosphor-icons/react';
import {
  SHARK_BRAND,
  SHARK_ACTION_INBOX,
  SHARK_SHIPMENTS,
  SHARK_PLOTS,
} from '@/lib/demoTenants/shark';

type IconKey =
  | 'home'
  | 'shield'
  | 'package'
  | 'file'
  | 'globe'
  | 'pulse'
  | 'map'
  | 'handshake'
  | 'folder'
  | 'passport'
  | 'upload'
  | 'mobile';

interface SharkNavItem {
  href: string;
  label: string;
  badge?: string;
  icon: IconKey;
  matchExact?: boolean;
  matchPrefix?: string;
  keywords: string;
}

interface SharkNavGroup {
  title: string;
  items: SharkNavItem[];
}

const HOME_ITEM: SharkNavItem = {
  href: '/shark',
  label: 'Overview',
  icon: 'home',
  matchExact: true,
  keywords: 'home overview dashboard summary kpi',
};

const SHARK_NAV_GROUPS: SharkNavGroup[] = [
  {
    title: 'Operations',
    items: [
      {
        href: '/shark/pre-purchase',
        label: 'Pre-Purchase Check',
        icon: 'shield',
        matchPrefix: '/shark/pre-purchase',
        keywords: 'pre purchase check screener risk before buying',
      },
      {
        href: '/shark/shipments',
        label: 'Shipments',
        icon: 'package',
        matchPrefix: '/shark/shipments',
        keywords: 'shipments consignments export batches',
      },
      {
        href: '/shark/dds',
        label: 'Due Diligence',
        badge: 'DDS',
        icon: 'file',
        matchPrefix: '/shark/dds',
        keywords: 'dds due diligence traces xml filing',
      },
      {
        href: '/shark/re-export',
        label: 'Re-Export Desk',
        badge: 'EU',
        icon: 'globe',
        matchPrefix: '/shark/re-export',
        keywords: 're-export rotterdam antwerp hamburg y188 y196 c716 taric split',
      },
      {
        href: '/shark/autonomous',
        label: 'Autopilot & Watch',
        icon: 'pulse',
        matchPrefix: '/shark/autonomous',
        keywords: 'autopilot watchtower orbital sentinel sar monitoring alerts',
      },
    ],
  },
  {
    title: 'Traceability & Data',
    items: [
      {
        href: '/shark/import',
        label: 'Import & Intake',
        badge: 'XLS',
        icon: 'upload',
        matchPrefix: '/shark/import',
        keywords: 'import upload excel csv kml geojson shapefile auto heal duplicate smart paste',
      },
      {
        href: '/shark/farmers',
        label: 'Farms & Map',
        badge: 'MAP',
        icon: 'map',
        matchPrefix: '/shark/farmers',
        keywords: 'farms farmers plots satellite leaflet map polygon gps',
      },
      {
        href: '/shark/field-capture',
        label: 'Field Capture',
        badge: 'PWA',
        icon: 'mobile',
        matchPrefix: '/shark/field-capture',
        keywords: 'field capture pwa offline gps walk collect invite link supplier portal whatsapp',
      },
      {
        href: '/shark/suppliers',
        label: 'Suppliers & Centres',
        icon: 'handshake',
        matchPrefix: '/shark/suppliers',
        keywords: 'suppliers silos sawmills rubber dealers cooperatives wet mill',
      },
      {
        href: '/shark/passport/shk-ship-soy',
        label: 'EU Passport',
        badge: 'PDF',
        icon: 'passport',
        matchPrefix: '/shark/passport',
        keywords: 'passport pdf qr geojson buyer handoff certificate',
      },
    ],
  },
  {
    title: 'Records',
    items: [
      {
        href: '/shark/documents',
        label: 'Document Vault',
        icon: 'folder',
        matchPrefix: '/shark/documents',
        keywords: 'documents vault archive legality 5-year art 12 certificates',
      },
    ],
  },
];

const ALL_NAV_ITEMS: SharkNavItem[] = [
  HOME_ITEM,
  ...SHARK_NAV_GROUPS.flatMap((g) => g.items),
];

function isItemActive(pathname: string, item: SharkNavItem): boolean {
  if (item.matchExact) return pathname === item.href;
  if (item.matchPrefix) return pathname === item.matchPrefix || pathname.startsWith(`${item.matchPrefix}/`);
  return pathname === item.href;
}

function renderIcon(icon: IconKey, size = 17, active = false) {
  const weight = active ? 'fill' : 'duotone';
  switch (icon) {
    case 'home': return <SquaresFour size={size} weight={weight} />;
    case 'shield': return <ShieldCheck size={size} weight={weight} />;
    case 'package': return <Package size={size} weight={weight} />;
    case 'file': return <FileText size={size} weight={weight} />;
    case 'globe': return <GlobeHemisphereWest size={size} weight={weight} />;
    case 'pulse': return <Pulse size={size} weight={active ? 'bold' : 'duotone'} />;
    case 'map': return <MapTrifold size={size} weight={weight} />;
    case 'handshake': return <Handshake size={size} weight={weight} />;
    case 'folder': return <FolderLock size={size} weight={weight} />;
    case 'passport': return <SealCheck size={size} weight={weight} />;
    case 'upload': return <CloudArrowUp size={size} weight={weight} />;
    case 'mobile': return <DeviceMobileCamera size={size} weight={weight} />;
  }
}

export default function SharkShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mainRef = useRef<HTMLElement>(null);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [drawerOpenPath, setDrawerOpenPath] = useState<string | null>(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  const drawerOpen = drawerOpenPath === pathname;
  const setDrawerOpen = (open: boolean) => setDrawerOpenPath(open ? pathname : null);

  const handleExpandRail = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth <= 1023) {
      setDrawerOpen(true);
    } else {
      setRailCollapsed(false);
    }
  };

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        setPaletteQuery('');
      } else if (e.key === 'Escape') {
        setDrawerOpenPath(null);
        setInboxOpen(false);
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navigate = (href: string) => {
    setDrawerOpenPath(null);
    setInboxOpen(false);
    setPaletteOpen(false);
    router.push(href);
  };

  const paletteResults = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const pages = ALL_NAV_ITEMS.filter(
      (i) => !q || i.label.toLowerCase().includes(q) || i.keywords.includes(q)
    ).map((i) => ({ key: `pg-${i.href}`, label: i.label, sub: 'Page', href: i.href }));

    const ships = SHARK_SHIPMENTS.filter(
      (s) =>
        !q ||
        s.reference_number.toLowerCase().includes(q) ||
        s.verticalLabel.toLowerCase().includes(q) ||
        s.origin_region.toLowerCase().includes(q) ||
        s.buyer_name.toLowerCase().includes(q)
    ).map((s) => ({
      key: `sh-${s.id}`,
      label: `${s.reference_number} · ${s.verticalLabel}`,
      sub: `Passport · ${s.buyer_name} (${s.buyer_country})`,
      href: `/shark/passport/${s.id}`,
    }));

    const plots = SHARK_PLOTS.filter(
      (p) =>
        q.length >= 2 &&
        (p.farmer_name.toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q))
    ).map((p) => ({
      key: `pl-${p.id}`,
      label: p.farmer_name,
      sub: `Plot · ${p.district}, ${p.country}`,
      href: `/shark/farmers?plot=${p.id}`,
    }));

    return [...pages, ...ships, ...plots].slice(0, 10);
  }, [paletteQuery]);

  const primary = SHARK_BRAND.primary;
  const accent = SHARK_BRAND.accent;
  const accentTint = SHARK_BRAND.accentTint;
  const accentBorder = SHARK_BRAND.accentBorder;

  const renderNavBtn = (item: SharkNavItem, compact: boolean, isDrawer = false) => {
    const active = isItemActive(pathname, item);
    if (compact) {
      return (
        <button
          key={item.href}
          type="button"
          title={item.label}
          aria-label={item.label}
          aria-current={active ? 'page' : undefined}
          onClick={() => navigate(item.href)}
          className={`shark-icon-btn ${active ? 'is-active' : ''}`}
          style={{
            background: active ? accentTint : 'transparent',
            color: active ? accent : '#4a5d73',
            boxShadow: active ? `inset 0 0 0 1px ${accentBorder}` : 'none',
          }}
        >
          {renderIcon(item.icon, 19, active)}
        </button>
      );
    }

    return (
      <button
        key={item.href}
        type="button"
        aria-current={active ? 'page' : undefined}
        onClick={() => navigate(item.href)}
        className={`shark-nav-btn ${active ? 'is-active' : ''}`}
        style={{
          height: isDrawer ? 42 : undefined,
          background: active ? accentTint : 'transparent',
          color: active ? primary : '#2e3f52',
          fontWeight: active ? 700 : 500,
          borderLeft: `3px solid ${active ? accent : 'transparent'}`,
        }}
      >
        <span
          className="shark-nav-icon-wrap"
          style={{
            background: active ? '#fff' : '#f1f5f9',
            color: active ? accent : '#4a5d73',
            boxShadow: active ? '0 1px 2px rgba(11,37,69,0.08)' : 'none',
          }}
        >
          {renderIcon(item.icon, 15, active)}
        </span>
        <span className="shark-sidebar-text shark-nav-label">{item.label}</span>
        {item.badge && (
          <span
            className="shark-sidebar-text shark-nav-badge"
            style={{
              background: active ? '#fff' : '#f1f5f9',
              color: active ? accent : '#5c6e82',
              border: `1px solid ${active ? accentBorder : '#e2e8f0'}`,
            }}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      <div
        className="shark-shell-root"
        data-rail={railCollapsed ? 'collapsed' : 'expanded'}
        style={{
          display: 'flex',
          width: '100%',
          height: '100dvh',
          overflow: 'hidden',
          ['--nx-rail-width' as string]: railCollapsed ? '68px' : '248px',
          ['--nx-primary' as string]: primary,
          ['--nx-primary-hover' as string]: SHARK_BRAND.primaryHover,
          ['--nx-primary-tint' as string]: accentTint,
          ['--nx-primary-border' as string]: accentBorder,
          ['--nx-canvas' as string]: SHARK_BRAND.canvas,
        }}
      >
        {/* ── Desktop / Tablet Sidebar Rail ── */}
        <aside className="shark-sidebar" aria-label="Shark Certification navigation">
          {/* Header with real logo */}
          <div className={`shark-sidebar-header ${railCollapsed ? 'is-collapsed' : ''}`}>
            <button
              type="button"
              onClick={() => navigate('/shark')}
              aria-label={SHARK_BRAND.name}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: railCollapsed ? 'center' : 'flex-start',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                minWidth: 0,
              }}
            >
              {railCollapsed ? (
                <div className="shark-monogram">{SHARK_BRAND.monogram}</div>
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={SHARK_BRAND.logoUrl || '/images/shark-logo.png'}
                  alt={SHARK_BRAND.name}
                  className="shark-sidebar-text"
                  style={{ height: 34, width: 'auto', maxWidth: 162, objectFit: 'contain', display: 'block' }}
                />
              )}
            </button>

            {!railCollapsed && (
              <button
                type="button"
                className="shark-collapse-btn"
                onClick={() => setRailCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <CaretDoubleLeft size={13} weight="bold" />
              </button>
            )}
          </div>

          {/* Top Controls: Single Expand button (collapsed/tablet only) + Ctrl+K Search */}
          <div className={`shark-controls ${railCollapsed ? 'is-collapsed' : ''}`}>
            <button
              type="button"
              className={railCollapsed ? 'shark-expand-btn is-visible' : 'shark-expand-btn shark-tablet-only-expand'}
              onClick={handleExpandRail}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <CaretDoubleRight size={15} weight="bold" />
            </button>

            <button
              type="button"
              className={`shark-search-btn ${railCollapsed ? 'is-collapsed' : ''}`}
              onClick={() => { setPaletteOpen(true); setPaletteQuery(''); }}
              title="Find anything (Ctrl+K)"
              aria-label="Find anything"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <MagnifyingGlass size={15} weight="duotone" color={accent} />
                {!railCollapsed && <span className="shark-sidebar-text">Find anything...</span>}
              </span>
              {!railCollapsed && (
                <kbd className="shark-sidebar-text shark-kbd">Ctrl+K</kbd>
              )}
            </button>
          </div>

          {/* Navigation — evenly distributed, zero cut-off, distinct icons */}
          <nav className={`shark-nav ${railCollapsed ? 'is-collapsed' : ''}`}>
            {renderNavBtn(HOME_ITEM, railCollapsed)}

            {SHARK_NAV_GROUPS.map((group) => (
              <div key={group.title} className={`shark-nav-group ${railCollapsed ? 'is-collapsed' : ''}`}>
                {!railCollapsed && (
                  <div className="shark-sidebar-text shark-group-label">{group.title}</div>
                )}
                {group.items.map((item) => renderNavBtn(item, railCollapsed))}
              </div>
            ))}
          </nav>

          {/* Clean single bottom utility bar — Action Inbox only (no duplicate expand buttons) */}
          <div className={`shark-rail-footer ${railCollapsed ? 'is-collapsed' : ''}`}>
            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              title="Action Inbox"
              aria-label="Action Inbox"
              className={`shark-inbox-btn ${railCollapsed ? 'is-collapsed' : ''}`}
              style={{ background: inboxOpen ? accentTint : '#f8fafc' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <BellRinging size={16} weight="duotone" color={accent} />
                {!railCollapsed && <span className="shark-sidebar-text">Action Inbox</span>}
              </span>
              {!railCollapsed && (
                <span className="shark-sidebar-text shark-inbox-count">{SHARK_ACTION_INBOX.length}</span>
              )}
              {railCollapsed && (
                <span className="shark-inbox-dot">{SHARK_ACTION_INBOX.length}</span>
              )}
            </button>
          </div>
        </aside>

        {/* ── Mobile Topbar ── */}
        <header className="shark-mobile-topbar">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            style={{ width: 38, height: 38, borderRadius: 8, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <List size={20} weight="bold" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/shark')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: 'none', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SHARK_BRAND.logoUrl || '/images/shark-logo.png'} alt={SHARK_BRAND.name} style={{ height: 24, width: 'auto', display: 'block', objectFit: 'contain' }} />
          </button>
          <button
            type="button"
            onClick={() => setInboxOpen(true)}
            aria-label="Open Action Inbox"
            style={{ position: 'relative', width: 38, height: 38, borderRadius: 8, border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <BellRinging size={18} weight="duotone" />
            <span style={{ position: 'absolute', top: 4, right: 4, width: 14, height: 14, borderRadius: 99, background: accent, fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {SHARK_ACTION_INBOX.length}
            </span>
          </button>
        </header>

        {/* ── Mobile / Tablet Slide-Out Navigation Drawer ── */}
        {drawerOpen && (
          <div className="shark-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
            <div className="shark-drawer" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', background: '#fff', borderBottom: `2px solid ${accent}` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={SHARK_BRAND.logoUrl || '/images/shark-logo.png'} alt={SHARK_BRAND.name} style={{ height: 32, width: 'auto', display: 'block', objectFit: 'contain' }} />
                <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close menu" style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #d9e2ec', background: '#f8fafc', color: primary, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <X size={16} weight="bold" />
                </button>
              </div>
              <nav style={{ padding: '10px 10px', flex: 1, overflowY: 'auto' }}>
                {renderNavBtn(HOME_ITEM, false, true)}
                {SHARK_NAV_GROUPS.map((group) => (
                  <div key={group.title} style={{ marginTop: 12 }}>
                    <div className="shark-group-label">{group.title}</div>
                    {group.items.map((item) => renderNavBtn(item, false, true))}
                  </div>
                ))}
              </nav>
              <div style={{ padding: '12px 16px', borderTop: '1px solid #e1e8f0', fontSize: 11, color: '#64748b' }}>
                {SHARK_BRAND.footerNote}
              </div>
            </div>
          </div>
        )}

        {/* ── Action Inbox Slide-Over Drawer ── */}
        {inboxOpen && (
          <div className="shark-drawer-backdrop" style={{ justifyContent: 'flex-end' }} onClick={() => setInboxOpen(false)}>
            <div className="shark-drawer" style={{ width: 'min(360px, 92vw)' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid #e2e8f0' }}>
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: primary }}>Action Inbox</div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>{SHARK_ACTION_INBOX.length} sample items requiring review</div>
                </div>
                <button type="button" onClick={() => setInboxOpen(false)} aria-label="Close inbox" style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <X size={15} weight="bold" />
                </button>
              </div>
              <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', flex: 1 }}>
                {SHARK_ACTION_INBOX.map((item) => {
                  const badgeBg = item.severity === 'high' ? '#ffedd5' : item.severity === 'medium' ? '#dbeafe' : accentTint;
                  const badgeColor = item.severity === 'high' ? '#c2410c' : item.severity === 'medium' ? '#1d4ed8' : accent;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.href)}
                      style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 12, border: '1px solid #dde5ee', background: '#f8fafc', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 99, background: badgeBg, color: badgeColor }}>
                          {item.tag}
                        </span>
                        <CaretRight size={12} weight="bold" color={accent} />
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: primary }}>{item.title}</div>
                      <div style={{ fontSize: 11.5, color: '#526273', lineHeight: 1.4 }}>{item.detail}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── Ctrl+K Command Palette ── */}
        {paletteOpen && (
          <div className="shark-drawer-backdrop" style={{ alignItems: 'flex-start', justifyContent: 'center', paddingTop: '12vh' }} onClick={() => setPaletteOpen(false)}>
            <div style={{ width: 'min(540px, 92vw)', background: '#fff', borderRadius: 16, boxShadow: '0 24px 60px rgba(11,37,69,0.32)', overflow: 'hidden', border: '1px solid #dde5ee' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid #e2e8f0' }}>
                <MagnifyingGlass size={18} weight="duotone" color={accent} />
                <input
                  autoFocus
                  type="text"
                  value={paletteQuery}
                  onChange={(e) => setPaletteQuery(e.target.value)}
                  placeholder="Jump to page, shipment, DDS, vertical, or plot..."
                  style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14, color: '#0f172a', background: 'transparent' }}
                />
                <button type="button" onClick={() => setPaletteOpen(false)} style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '3px 7px', cursor: 'pointer' }}>
                  ESC
                </button>
              </div>
              <div style={{ maxHeight: 340, overflowY: 'auto', padding: 8 }}>
                {paletteResults.map((res) => (
                  <button
                    key={res.key}
                    type="button"
                    onClick={() => navigate(res.href)}
                    style={{ width: '100%', textAlign: 'left', padding: '9px 12px', borderRadius: 9, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{res.label}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{res.sub}</div>
                    </div>
                    <CaretRight size={12} weight="bold" color="#94a3b8" />
                  </button>
                ))}
                {paletteResults.length === 0 && (
                  <div style={{ padding: 24, textAlign: 'center', fontSize: 12.5, color: '#64748b' }}>
                    No matching Shark preview item found.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── Main Content Area ── */}
        <main ref={mainRef} className="shark-main-content">
          <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
          <footer
            className="shark-preview-footer"
            style={{
              marginTop: 'auto',
              padding: '14px 24px',
              borderTop: '1px solid #dde5ee',
              background: '#fff',
              color: '#526273',
              fontSize: 11.5,
              fontWeight: 500,
              textAlign: 'center',
              letterSpacing: '0.01em',
            }}
          >
            {SHARK_BRAND.footerNote}
          </footer>
        </main>

        {/* ── Mobile Bottom Nav (5 slots) ── */}
        <nav className="shark-mobile-bottom-nav" aria-label="Mobile quick navigation">
          {[
            { label: 'Overview', icon: 'home' as IconKey, onClick: () => navigate('/shark'), active: pathname === '/shark' },
            { label: 'Shipments', icon: 'package' as IconKey, onClick: () => navigate('/shark/shipments'), active: pathname.startsWith('/shark/shipments') },
            { label: 'Map', icon: 'map' as IconKey, onClick: () => navigate('/shark/farmers'), active: pathname.startsWith('/shark/farmers') },
            { label: 'DDS', icon: 'file' as IconKey, onClick: () => navigate('/shark/dds'), active: pathname.startsWith('/shark/dds') },
            { label: 'More', icon: 'shield' as IconKey, onClick: () => setDrawerOpen(true), active: drawerOpen },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={tab.onClick}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                padding: '6px 4px',
                border: 'none',
                background: 'transparent',
                color: tab.active ? accent : '#64748b',
                fontSize: 10,
                fontWeight: tab.active ? 700 : 500,
                cursor: 'pointer',
                minHeight: 52,
              }}
            >
              {renderIcon(tab.icon, 20, tab.active)}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <style>{`
        .shark-sidebar {
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: var(--nx-rail-width, 248px);
          background: #ffffff;
          border-right: 1px solid #dfe7ef;
          display: flex;
          flex-direction: column;
          z-index: 30;
          transition: width 0.18s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 1px 0 0 rgba(11, 37, 69, 0.03);
        }
        .shark-sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 58px;
          padding: 0 14px;
          border-bottom: 2px solid ${accent};
          background: #ffffff;
          flex-shrink: 0;
          gap: 8px;
        }
        .shark-sidebar-header.is-collapsed {
          justify-content: center;
          padding: 0;
        }
        .shark-monogram {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: ${primary};
          color: #fff;
          font-weight: 800;
          font-size: 13px;
          letter-spacing: 0.04em;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(11, 37, 69, 0.18);
        }
        .shark-collapse-btn {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          border: 1px solid #dce4ed;
          background: #f8fafc;
          color: ${primary};
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }
        .shark-collapse-btn:hover { background: ${accentTint}; border-color: ${accentBorder}; color: ${accent}; }

        .shark-controls {
          padding: 10px 12px 6px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex-shrink: 0;
        }
        .shark-controls.is-collapsed {
          padding: 10px 0 6px;
          align-items: center;
        }
        .shark-expand-btn {
          display: none;
          width: 40px;
          height: 36px;
          border-radius: 9px;
          border: 1px solid ${accentBorder};
          background: ${accentTint};
          color: ${accent};
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .shark-expand-btn.is-visible { display: flex; }

        .shark-search-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 36px;
          padding: 0 10px;
          border-radius: 9px;
          border: 1px solid #dce4ed;
          background: #f8fafc;
          color: #64748b;
          font-size: 12px;
          cursor: pointer;
        }
        .shark-search-btn:hover { border-color: ${accentBorder}; background: #fff; }
        .shark-search-btn.is-collapsed {
          width: 40px;
          height: 36px;
          padding: 0;
          justify-content: center;
        }
        .shark-kbd {
          font-size: 9.5px;
          font-weight: 700;
          padding: 2px 5px;
          border-radius: 4px;
          background: #fff;
          border: 1px solid #dce4ed;
          color: #475569;
        }

        .shark-nav {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 6px 10px 10px;
          overflow-y: auto;
          scrollbar-width: none;
        }
        .shark-nav::-webkit-scrollbar { display: none; }
        .shark-nav.is-collapsed {
          padding: 4px 0 8px;
          align-items: center;
          justify-content: space-evenly;
        }
        .shark-nav-group {
          display: flex;
          flex-direction: column;
          gap: 2px;
          margin-top: clamp(6px, 1.3vh, 14px);
        }
        .shark-nav-group.is-collapsed {
          align-items: center;
          gap: 4px;
          margin-top: 6px;
          padding-top: 6px;
          border-top: 1px solid #eef2f6;
          width: 44px;
        }
        .shark-group-label {
          font-size: 9.5px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #7c8d9f;
          padding: 0 10px 4px;
        }

        .shark-nav-btn {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 9px;
          height: clamp(31px, 4.4vh, 38px);
          padding: 0 9px;
          border-radius: 9px;
          border: none;
          font-size: 12.5px;
          line-height: 1;
          cursor: pointer;
          text-align: left;
          transition: background 0.14s, color 0.14s;
        }
        .shark-nav-btn:not(.is-active):hover {
          background: #f3f6fa !important;
        }
        .shark-nav-icon-wrap {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background 0.14s, color 0.14s;
        }
        .shark-nav-label {
          flex: 1;
          min-width: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .shark-nav-badge {
          font-size: 9px;
          font-weight: 800;
          padding: 2px 5.5px;
          border-radius: 5px;
          letter-spacing: 0.03em;
          flex-shrink: 0;
        }

        .shark-icon-btn {
          width: 40px;
          height: 36px;
          border-radius: 9px;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background 0.14s, color 0.14s;
        }
        .shark-icon-btn:not(.is-active):hover {
          background: #f1f5f9 !important;
          color: ${primary} !important;
        }

        .shark-rail-footer {
          border-top: 1px solid #e6edf3;
          padding: 10px 12px 12px;
          flex-shrink: 0;
        }
        .shark-rail-footer.is-collapsed {
          padding: 10px 0 12px;
          display: flex;
          justify-content: center;
        }
        .shark-inbox-btn {
          width: 100%;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 12px;
          border-radius: 10px;
          border: 1px solid #dce4ed;
          color: ${primary};
          font-size: 12.5px;
          font-weight: 700;
          cursor: pointer;
          position: relative;
        }
        .shark-inbox-btn:hover { border-color: ${accentBorder}; background: ${accentTint} !important; }
        .shark-inbox-btn.is-collapsed {
          width: 40px;
          height: 40px;
          padding: 0;
          justify-content: center;
        }
        .shark-inbox-count {
          font-size: 10px;
          font-weight: 800;
          padding: 2px 7px;
          border-radius: 99px;
          background: ${accent};
          color: #fff;
        }
        .shark-inbox-dot {
          position: absolute;
          top: -4px;
          right: -4px;
          width: 16px;
          height: 16px;
          border-radius: 99px;
          background: ${accent};
          color: #fff;
          font-size: 9px;
          font-weight: 800;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #fff;
        }

        .shark-main-content {
          flex: 1;
          height: 100dvh;
          overflow-y: auto;
          overflow-x: hidden;
          margin-left: var(--nx-rail-width, 248px);
          min-width: 0;
          background: ${SHARK_BRAND.canvas};
          display: flex;
          flex-direction: column;
          transition: margin-left 0.18s cubic-bezier(0.16, 1, 0.3, 1);
          -webkit-overflow-scrolling: touch;
        }
        .shark-mobile-topbar, .shark-mobile-bottom-nav { display: none; }
        .shark-drawer-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(11, 37, 69, 0.45);
          z-index: 60;
          display: flex;
        }
        .shark-drawer {
          width: min(290px, 84vw);
          height: 100%;
          background: #fff;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 50px rgba(11, 37, 69, 0.28);
        }

        @media (min-width: 768px) and (max-width: 1023px) {
          .shark-sidebar { width: 68px !important; }
          .shark-sidebar-text, .shark-collapse-btn { display: none !important; }
          .shark-sidebar-header { justify-content: center !important; padding: 0 !important; }
          .shark-controls { padding: 10px 0 6px !important; align-items: center !important; }
          .shark-tablet-only-expand { display: flex !important; }
          .shark-search-btn { width: 40px !important; padding: 0 !important; justify-content: center !important; }
          .shark-nav { padding: 4px 0 8px !important; align-items: center !important; }
          .shark-nav-group { align-items: center !important; width: 44px !important; border-top: 1px solid #eef2f6; padding-top: 6px; }
          .shark-nav-btn { width: 40px !important; height: 36px !important; padding: 0 !important; justify-content: center !important; border-left: none !important; border-radius: 9px !important; }
          .shark-nav-icon-wrap { background: transparent !important; box-shadow: none !important; }
          .shark-rail-footer { padding: 10px 0 12px !important; display: flex !important; justify-content: center !important; }
          .shark-inbox-btn { width: 40px !important; height: 40px !important; padding: 0 !important; justify-content: center !important; }
          .shark-main-content { margin-left: 68px !important; }
        }
        @media (max-width: 767px) {
          .shark-sidebar { display: none !important; }
          .shark-mobile-topbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: calc(56px + env(safe-area-inset-top, 0px));
            padding: env(safe-area-inset-top, 0px) 12px 0;
            background: ${primary};
            color: #fff;
            z-index: 40;
            box-shadow: 0 2px 10px rgba(11, 37, 69, 0.2);
          }
          .shark-main-content {
            margin-left: 0 !important;
            padding-top: calc(56px + env(safe-area-inset-top, 0px)) !important;
            padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px)) !important;
          }
          .shark-mobile-bottom-nav {
            display: flex;
            align-items: stretch;
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            height: calc(60px + env(safe-area-inset-bottom, 0px));
            padding-bottom: env(safe-area-inset-bottom, 0px);
            background: #ffffff;
            border-top: 1px solid #dde5ee;
            z-index: 40;
          }
        }
        @media print {
          .shark-sidebar, .shark-mobile-topbar, .shark-mobile-bottom-nav, .shark-preview-footer { display: none !important; }
          .shark-main-content { margin-left: 0 !important; height: auto !important; overflow: visible !important; }
        }
      `}</style>
    </>
  );
}
