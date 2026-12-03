import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  injectWSSecurityIntoSoapEnvelope,
  parseTracesSoapResponse,
} from '@/lib/tracesSoapClient';
import { sealAuditBundleInDb } from '@/lib/auditLocker';

export const dynamic = 'force-dynamic';

/**
 * Direct EU TRACES NT EUDR Operator API bridge (Acceptance / Production).
 * Uses OASIS WS-Security UsernameToken + PasswordDigest inside SOAP 1.1 Header.
 * Non-EU Indian exporters without an EU entity use the Buyer Handoff Passport instead.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const { ddsId, environment = 'acceptance' } = (await req.json()) as {
      ddsId?: string;
      environment?: 'acceptance' | 'production';
    };

    if (!ddsId) {
      return NextResponse.json({ error: 'ddsId is required' }, { status: 400 });
    }

    const { data: dds, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select('id,user_id,shipment_id,reference_number,hs_code,net_mass_kg,xml_content,geojson_payload,passport_token,status')
      .eq('id', ddsId)
      .eq('user_id', user.id)
      .single();

    if (ddsErr || !dds) {
      return NextResponse.json({ error: 'DDS record not found' }, { status: 404 });
    }

    if (!dds.xml_content) {
      return NextResponse.json({ error: 'DDS XML payload is empty' }, { status: 400 });
    }

    // Enforce TRACES NT 25 MB payload limit check before sending
    const payloadBytes = Buffer.byteLength(dds.xml_content, 'utf-8');
    if (payloadBytes > 24.5 * 1024 * 1024) {
      return NextResponse.json(
        {
          submitted: false,
          mode: 'payload_too_large',
          error: `DDS payload (${(payloadBytes / (1024 * 1024)).toFixed(2)} MB) exceeds TRACES NT 25 MB limit. Split into smaller batches or run GeoJSON simplification.`,
        },
        { status: 413 }
      );
    }

    const tracesUser = process.env.TRACES_USERNAME;
    const tracesKey = process.env.TRACES_WEB_SERVICE_KEY;
    const endpoint =
      environment === 'production'
        ? process.env.TRACES_PRODUCTION_URL || 'https://webgate.ec.europa.eu/tracesnt/ws/EUDRSubmissionServiceV1'
        : process.env.TRACES_ACCEPTANCE_URL || 'https://webgate.acceptance.ec.europa.eu/tracesnt/ws/EUDRSubmissionServiceV1';

    if (!tracesUser || !tracesKey) {
      return NextResponse.json({
        submitted: false,
        mode: 'buyer_handoff_required',
        message:
          'EU TRACES NT Web Service credentials (TRACES_USERNAME / TRACES_WEB_SERVICE_KEY) are not configured on this server. Share the Buyer Compliance Passport or XML/GeoJSON with your EU-established importer to file in TRACES NT.',
        passportUrl: dds.passport_token ? `/passport/${dds.passport_token}` : null,
      });
    }

    const signedSoapEnvelope = injectWSSecurityIntoSoapEnvelope(dds.xml_content, tracesUser, tracesKey);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: '"http://ec.europa.eu/sanco/tracesnt/eudr/submission/v1/submitDds"',
      },
      body: signedSoapEnvelope,
      signal: AbortSignal.timeout(30_000),
    });

    const responseText = await res.text();
    const parsed = parseTracesSoapResponse(responseText);

    if (!res.ok || !parsed.success) {
      return NextResponse.json(
        {
          submitted: false,
          mode: 'traces_rejected',
          status: res.status,
          faultCode: parsed.faultCode,
          error: parsed.faultString || `TRACES NT (${environment}) returned HTTP ${res.status}`,
          actionableHint: parsed.actionableHint,
          details: responseText.slice(0, 600),
        },
        { status: 502 }
      );
    }

    const nowIso = new Date().toISOString();
    const sealed = await sealAuditBundleInDb(supabase, {
      ddsId: dds.id,
      shipmentId: dds.shipment_id || dds.id,
      userId: user.id,
      referenceNumber: dds.reference_number,
      tracesReferenceNumber: parsed.tracesReferenceNumber || parsed.ddsIdentifier || null,
      geojson: dds.geojson_payload || null,
      farmersEvidence: [],
      massBalanceSummary: { hsCode: dds.hs_code, netMassKg: dds.net_mass_kg },
    });

    const updatePayload: Record<string, unknown> = {
      status: 'Submitted',
      updated_at: nowIso,
      traces_submitted_at: nowIso,
      audit_bundle_hash: sealed.sha256Hash,
    };
    if (parsed.tracesReferenceNumber || parsed.ddsIdentifier) {
      updatePayload.traces_reference_number = parsed.tracesReferenceNumber || parsed.ddsIdentifier;
    }

    const { error: updateErr } = await supabase
      .from('dds_submissions')
      .update(updatePayload)
      .eq('id', ddsId);

    if (updateErr && (updateErr.message?.includes('traces_') || updateErr.message?.includes('audit_bundle_hash'))) {
      await supabase
        .from('dds_submissions')
        .update({ status: 'Submitted', updated_at: nowIso })
        .eq('id', ddsId);
    }

    return NextResponse.json({
      submitted: true,
      environment,
      referenceNumber: dds.reference_number,
      tracesReferenceNumber: parsed.tracesReferenceNumber || null,
      verificationNumber: parsed.verificationNumber || null,
      ddsIdentifier: parsed.ddsIdentifier || null,
      tracesStatus: parsed.status,
      auditSealHash: sealed.sha256Hash,
    });
  } catch (err) {
    console.error('[api/traces/submit] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'TRACES submission failed' },
      { status: 500 }
    );
  }
}
