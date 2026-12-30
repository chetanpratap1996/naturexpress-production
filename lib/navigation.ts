export type NavIconKey =
  | 'home'
  | 'shield'
  | 'package'
  | 'file'
  | 'map'
  | 'mobile'
  | 'handshake'
  | 'folder'
  | 'users'
  | 'gear'
  | 'rocket'
  | 'upload'
  | 'bell'
  | 'warehouse'
  | 'pulse';

export interface NavItem {
  href: string;
  label: string;
  badge?: string;
  iconKey: NavIconKey;
  matchPrefixes: string[];
  keywords: string[];
  /** Reserved for future DB-backed RBAC roles once exposed on UserProfileExtended */
  roles?: string[];
  id?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const HOME_ITEM: NavItem = {
  href: '/dashboard',
  label: 'Home',
  iconKey: 'home',
  matchPrefixes: ['/dashboard'],
  keywords: ['home', 'overview', 'dashboard', 'command centre', 'summary', 'today'],
};

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Operations',
    items: [
      {
        href: '/pre-purchase',
        label: 'Pre-Purchase Check',
        iconKey: 'shield',
        matchPrefixes: ['/pre-purchase'],
        keywords: ['pre-purchase', 'pre purchase', 'screener', 'check before buying', 'risk check', 'supplier check'],
      },
      {
        href: '/shipments/list',
        label: 'Shipments',
        iconKey: 'package',
        matchPrefixes: ['/shipments'],
        keywords: ['shipments', 'export', 'batches', 'consignments', 'orders'],
      },
      {
        href: '/dds',
        label: 'Due Diligence',
        badge: 'DDS',
        iconKey: 'file',
        matchPrefixes: ['/dds'],
        keywords: ['dds', 'due diligence', 'eu filing', 'eu filings', 'traces', 'xml', 'statement', 'reference'],
      },
      {
        href: '/dds/re-export',
        label: 'Re-Export Desk',
        badge: 'EU',
        iconKey: 'warehouse',
        matchPrefixes: ['/dds/re-export'],
        keywords: ['re-export', 'y188', 'y196', 'c716', 'c718', 'rotterdam', 'antwerp', 'allocation', 'split', 'taric'],
      },
      {
        href: '/autonomous',
        label: 'Autopilot & Watch',
        iconKey: 'pulse',
        matchPrefixes: ['/autonomous'],
        keywords: ['autonomous', 'autopilot', 'watchtower', 'canonical', 'automation', 'sweep', 'monitoring', 'pipeline'],
      },
    ],
  },
  {
    title: 'Traceability & Master Data',
    items: [
      {
        href: '/farmers',
        label: 'Farms & Map',
        iconKey: 'map',
        matchPrefixes: ['/farmers'],
        keywords: ['farms', 'farmers', 'map', 'plots', 'gps', 'polygons', 'geojson', 'import farms', 'kml'],
        id: 'nx-tour-supplier-btn',
      },
      {
        href: '/field-capture',
        label: 'Field Capture',
        iconKey: 'mobile',
        matchPrefixes: ['/field-capture'],
        keywords: ['field capture', 'walk farm', 'mobile', 'pwa', 'offline', 'gps capture'],
      },
      {
        href: '/suppliers',
        label: 'Suppliers & Centres',
        iconKey: 'handshake',
        matchPrefixes: ['/suppliers', '/aggregators'],
        keywords: ['suppliers', 'aggregators', 'collection centres', 'collection centers', 'silos', 'partners', 'network'],
      },
    ],
  },
  {
    title: 'Records & Governance',
    items: [
      {
        href: '/documents',
        label: 'Document Vault',
        iconKey: 'folder',
        matchPrefixes: ['/documents'],
        keywords: ['documents', 'vault', 'archive', 'evidence', 'proof', 'audit', 'certificates', '5-year'],
      },
    ],
  },
];

export const ADMINISTRATION_ITEMS: NavItem[] = [
  {
    href: '/team',
    label: 'Team',
    iconKey: 'users',
    matchPrefixes: ['/team'],
    keywords: ['team', 'members', 'invitations', 'users', 'staff'],
  },
  {
    href: '/settings',
    label: 'Company & EORI',
    iconKey: 'gear',
    matchPrefixes: ['/settings', '/profile'],
    keywords: ['settings', 'company', 'eori', 'profile', 'traces', 'credentials', 'integrations'],
  },
  {
    href: '/plans',
    label: 'Plan & Billing',
    iconKey: 'rocket',
    matchPrefixes: ['/plans', '/upgrade'],
    keywords: ['plans', 'billing', 'upgrade', 'pricing', 'subscription', 'quota'],
  },
];

export const PALETTE_ACTIONS: Array<{
  id: string;
  label: string;
  href: string;
  iconKey: NavIconKey;
  keywords: string[];
}> = [
  {
    id: 'act-ship',
    label: 'New Shipment',
    href: '/shipments/new',
    iconKey: 'package',
    keywords: ['new shipment', 'create shipment', 'batch', 'export'],
  },
  {
    id: 'act-imp',
    label: 'Add / Import Farms (Excel, CSV, KML, GeoJSON)',
    href: '/shipments/import',
    iconKey: 'upload',
    keywords: ['import farms', 'upload', 'excel', 'csv', 'kml', 'geojson', 'add farms'],
  },
  {
    id: 'act-dds',
    label: 'Prepare Due Diligence Statement (DDS)',
    href: '/dds/new',
    iconKey: 'file',
    keywords: ['prepare dds', 'new dds', 'eu filing', 'traces', 'statement'],
  },
  {
    id: 'act-pre',
    label: 'Run Pre-Purchase Check',
    href: '/pre-purchase',
    iconKey: 'shield',
    keywords: ['pre-purchase', 'screen', 'check before buying', 'risk'],
  },
  {
    id: 'act-agg',
    label: 'Collection Centres & Aggregators',
    href: '/aggregators',
    iconKey: 'warehouse',
    keywords: ['aggregators', 'silos', 'collection centres', 'centers'],
  },
];

export interface MobileTabItem {
  key: 'home' | 'shipments' | 'inbox' | 'farms' | 'more';
  label: string;
  href?: string;
  iconKey: NavIconKey;
}

export const MOBILE_BOTTOM_TABS: MobileTabItem[] = [
  { key: 'home', label: 'Home', href: '/dashboard', iconKey: 'home' },
  { key: 'shipments', label: 'Shipments', href: '/shipments/list', iconKey: 'package' },
  { key: 'inbox', label: 'Inbox', iconKey: 'bell' },
  { key: 'farms', label: 'Farms', href: '/farmers', iconKey: 'map' },
  { key: 'more', label: 'More', iconKey: 'users' },
];

export function isNavItemActive(pathname: string, item: Pick<NavItem, 'href' | 'matchPrefixes'>): boolean {
  if (item.href === '/dashboard') return pathname === '/dashboard';
  if (item.href === '/shipments/list') {
    return (
      pathname === '/shipments' ||
      pathname.startsWith('/shipments/list') ||
      (pathname.startsWith('/shipments/') && !pathname.startsWith('/shipments/import'))
    );
  }
  return item.matchPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`) || pathname.startsWith(p));
}

export function getSectionTitle(pathname: string): string {
  if (pathname === '/dashboard') return 'Home';
  if (pathname.startsWith('/pre-purchase')) return 'Pre-Purchase Check';
  if (pathname.startsWith('/shipments/import')) return 'Add Farms';
  if (pathname.startsWith('/shipments')) return 'Shipments';
  if (pathname.startsWith('/farmers')) return 'Farms & Map';
  if (pathname.startsWith('/field-capture')) return 'Field Capture';
  if (pathname.startsWith('/dds/re-export')) return 'Re-Export Desk';
  if (pathname.startsWith('/dds')) return 'Due Diligence';
  if (pathname.startsWith('/autonomous')) return 'Autopilot & Watch';
  if (pathname.startsWith('/documents')) return 'Document Vault';
  if (pathname.startsWith('/suppliers')) return 'Suppliers & Centres';
  if (pathname.startsWith('/aggregators')) return 'Collection Centres';
  if (pathname.startsWith('/team')) return 'Team';
  if (pathname.startsWith('/settings')) return 'Company & EORI';
  if (pathname.startsWith('/plans') || pathname.startsWith('/upgrade')) return 'Plan & Billing';
  if (pathname.startsWith('/profile')) return 'Profile';
  return 'NatureXpress';
}
