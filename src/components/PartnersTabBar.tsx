'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Handshake, Warehouse } from '@phosphor-icons/react';

export default function PartnersTabBar() {
  const pathname = usePathname();
  const isAggregators = pathname.startsWith('/aggregators');

  const tabStyle = (active: boolean): React.CSSProperties => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    padding: '7px 14px',
    borderRadius: 8,
    fontSize: 12.5,
    fontWeight: active ? 700 : 500,
    textDecoration: 'none',
    background: active ? '#eaf2ee' : 'transparent',
    color: active ? '#0f4c3a' : '#5c635e',
    border: active ? '1px solid #cce0d6' : '1px solid transparent',
    whiteSpace: 'nowrap',
  });

  return (
    <nav
      aria-label="Partners sections"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: 4,
        background: '#ffffff',
        border: '1px solid #e5e4de',
        borderRadius: 11,
        marginBottom: 14,
        width: 'fit-content',
      }}
    >
      <Link href="/suppliers" style={tabStyle(!isAggregators)}>
        <Handshake size={15} weight="duotone" />
        Suppliers
      </Link>
      <Link href="/aggregators" style={tabStyle(isAggregators)}>
        <Warehouse size={15} weight="duotone" />
        Collection Centres
      </Link>
    </nav>
  );
}
