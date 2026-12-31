'use client';

import { use, useMemo } from 'react';
import PassportView from '@/components/PassportView';
import {
  SHARK_BRAND,
  buildSharkPassportData,
  getSharkShipmentById,
} from '@/lib/demoTenants/shark';

export default function SharkPassportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const shipment = useMemo(() => getSharkShipmentById(id), [id]);
  const passportData = useMemo(
    () => (shipment ? buildSharkPassportData(shipment) : null),
    [shipment]
  );

  if (!shipment || !passportData) {
    return (
      <div style={{ padding: 32, maxWidth: 520, margin: '48px auto', textAlign: 'center', background: '#fff', border: '1px solid #dde5ee', borderRadius: 16 }}>
        <h1 style={{ margin: '0 0 8px', fontSize: 18, fontWeight: 800, color: SHARK_BRAND.primary }}>Sample Passport Not Found</h1>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
          This illustrative consignment ID does not exist in the Shark Certification preview dataset.
        </p>
        <a
          href="/shark/shipments"
          style={{ display: 'inline-block', padding: '9px 16px', borderRadius: 9, background: SHARK_BRAND.primary, color: '#fff', fontSize: 12.5, fontWeight: 700, textDecoration: 'none' }}
        >
          ← Back to Shipments
        </a>
      </div>
    );
  }

  return (
    <PassportView
      data={passportData}
      token={shipment.reference_number}
      brand={{
        name: SHARK_BRAND.name,
        logoUrl: SHARK_BRAND.logoUrl,
        primary: SHARK_BRAND.primary,
        accent: SHARK_BRAND.accent,
        accentTint: SHARK_BRAND.accentTint,
        accentBorder: SHARK_BRAND.accentBorder,
        canvas: SHARK_BRAND.canvas,
        isWhiteLabel: true,
        hideDemoUpsell: true,
        sampleNotice: `Illustrative ${shipment.verticalLabel} (${shipment.origin_region}) coordinates & baseline screening for the Shark Certification preview walkthrough — not a live compliance filing or EU-issued certificate.`,
        originCountryCode: shipment.origin_country_code,
        originLabel: `${shipment.origin_country} · ${shipment.origin_risk_tier}`,
        massBalanceSubtitle: shipment.mass_balance_subtitle,
        backHref: '/shark/shipments',
        backLabel: '← Back to Shipments',
      }}
    />
  );
}
