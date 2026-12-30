'use client';

import Link from 'next/link';
import {
  Pulse,
  ShieldCheck,
  UploadSimple,
  FileText,
  ArrowRight,
  Clock,
} from '@phosphor-icons/react';

interface AutomationBriefProps {
  totalFarmers: number;
  compliantFarmers: number;
  draftShipments: number;
  pendingDds: number;
}

/**
 * Surfaces the real background automation engines already running in NatureXpress
 * (nightly satellite-verify cron, geometry auto-healer, auto-score & DDS draft,
 * and continuous Watchtower) using ONLY live counts — zero fabricated metrics.
 */
export default function AutomationBriefCard({
  totalFarmers,
  compliantFarmers,
  draftShipments,
  pendingDds,
}: AutomationBriefProps) {
  return (
    <section
      aria-label="Background automation status"
      style={{
        background: 'linear-gradient(135deg, #f4f9f6 0%, #ffffff 60%)',
        border: '1px solid #cce0d6',
        borderRadius: 14,
        padding: '13px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, minWidth: 220, flex: 1 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 9,
            background: '#0f4c3a',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: 1,
          }}
        >
          <Pulse size={18} weight="duotone" />
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 800, color: '#0f4c3a' }}>
              Autopilot &amp; Watchtower Active
            </p>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 10,
                fontWeight: 700,
                padding: '2px 7px',
                borderRadius: 99,
                background: '#eaf2ee',
                color: '#0f4c3a',
                border: '1px solid #cce0d6',
              }}
            >
              <Clock size={11} weight="bold" /> Daily auto-checks (02:00 UTC)
            </span>
          </div>
          <p style={{ margin: '3px 0 0', fontSize: 11.5, color: '#37413b', lineHeight: 1.4 }}>
            {totalFarmers > 0
              ? `Monitoring ${compliantFarmers}/${totalFarmers} verified plot${totalFarmers !== 1 ? 's' : ''} automatically · GPS rings auto-heal on import · ${draftShipments} draft batch${draftShipments !== 1 ? 'es' : ''} & ${pendingDds} pending DDS tracked.`
              : 'Drop any Excel, CSV, KML, or GeoJSON file — GPS healing, satellite screening, and DDS drafting run automatically in the background.'}
          </p>
        </div>
      </div>

      {/* Zero-click shortcut pills */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
        <Link
          href="/shipments/import"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '7px 11px',
            borderRadius: 8,
            background: '#ffffff',
            border: '1px solid #cce0d6',
            color: '#0f4c3a',
            fontSize: 11.5,
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <UploadSimple size={13} weight="bold" /> Drop File
        </Link>
        <Link
          href="/dds/new"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '7px 11px',
            borderRadius: 8,
            background: '#ffffff',
            border: '1px solid #cce0d6',
            color: '#0f4c3a',
            fontSize: 11.5,
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <FileText size={13} weight="duotone" /> Auto-Draft DDS
        </Link>
        <Link
          href="/autonomous"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '7px 11px',
            borderRadius: 8,
            background: '#0f4c3a',
            border: '1px solid #0f4c3a',
            color: '#ffffff',
            fontSize: 11.5,
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <ShieldCheck size={13} weight="duotone" /> Open Autopilot <ArrowRight size={12} weight="bold" />
        </Link>
      </div>
    </section>
  );
}
