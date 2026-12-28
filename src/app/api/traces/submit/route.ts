import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import {
  buildSubmitDdsV4SOAPEnvelope,
  extractV4PayloadFromDdsXml,
  injectWSSecurityIntoSoapEnvelope,
  parseTracesSoapResponse,
  TRACES_SOAP_ACTIONS,
  validateSubmitDdsV4Payload,
  validateTracesEnvironment,
} from '@/lib/tracesSoapClient';
import { resolveTracesAuthForUser } from '@/lib/tracesCredentials';
import { sealAuditBundleInDb } from '@/lib/auditLocker';
import { checkRateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

/**
 * Direct EU TRACES NT EUDRDueDiligenceStatementServiceV4 bridge (Acceptance / Production).
 * Resolves credentials per-operator from encrypted DB storage first, then optional server env.
 * Non-EU Indian exporters without an EU entity use the Buyer Compliance Passport instead.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const rl = checkRateLimit(`traces-submit:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many TRACES submission requests. Please retry shortly.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = (await req.json()) as {
      ddsId?: string;
      environment?: string;
    };
    const ddsId = body.ddsId;
    const environment = validateTracesEnvironment(body.environment ?? 'acceptance');

    if (!ddsId) {
      return NextResponse.json({ error: 'ddsId is required' }, { status: 400 });
    }
    if (!environment) {
      return NextResponse.json(
        { error: 'environment must be "acceptance" or "production"' },
        { status: 400 }
      );
    }

    const { data: dds, error: ddsErr } = await supabase
      .from('dds_submissions')
      .select(
        'id,user_id,shipment_id,reference_number,hs_code,net_mass_kg,xml_content,geojson_payload,passport_token,status'
      )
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

    const resolved = await resolveTracesAuthForUser(supabase, user.id, environment);
    if (!resolved) {
      return NextResponse.json({
        submitted: false,
        mode: 'buyer_handoff_required',
        message:
          'EU TRACES NT Web Service credentials are not configured for this account. Add your EU Operator credentials in Settings -> TRACES NT, or share the Buyer Compliance Passport with your EU-established importer.',
        passportUrl: dds.passport_token ? `/passport/${dds.passport_token}` : null,
      });
    }

    const isRawSoap =
      dds.xml_content.includes('<soapenv:Envelope') || dds.xml_content.includes('<soap:Envelope');

    let signedSoapEnvelope: string;
    if (isRawSoap) {
      signedSoapEnvelope = injectWSSecurityIntoSoapEnvelope(
        dds.xml_content,
        resolved.auth.username,
        resolved.auth.webServiceKey,
        resolved.auth.webServiceClientId,
        resolved.auth.operatorAccessIdentifier,
        resolved.operatorRole
      );
    } else {
      const payload = extractV4PayloadFromDdsXml(dds.xml_content, resolved.operatorRole);
      const check = validateSubmitDdsV4Payload(payload);
      if (!check.valid) {
        return NextResponse.json(
          {
            submitted: false,
            mode: 'validation_failed',
            error: 'DDS payload failed TRACES NT V4 XSD pre-flight validation.',
            validationErrors: check.errors,
          },
          { status: 400 }
        );
      }
      signedSoapEnvelope = buildSubmitDdsV4SOAPEnvelope(payload, resolved.auth);
    }

    const res = await fetch(resolved.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        SOAPAction: `"${TRACES_SOAP_ACTIONS.submitDds}"`,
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
          environment,
          credentialSource: resolved.source,
          soapOperation: 'submitDds',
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
    const { data: realFarmers } = dds.shipment_id
      ? await supabase
          .from('shipment_farmers')
          .select(
            'id, satellite_status, deforestation_detected, satellite_evidence, gps_latitude, gps_longitude, land_area_hectares'
          )
          .eq('shipment_id', dds.shipment_id)
          .is('deleted_at', null)
      : { data: [] };

    const sealed = await sealAuditBundleInDb(supabase, {
      ddsId: dds.id,
      shipmentId: dds.shipment_id || dds.id,
      userId: user.id,
      referenceNumber: dds.reference_number,
      tracesReferenceNumber: parsed.tracesReferenceNumber || parsed.ddsUuid || parsed.ddsIdentifier || null,
      geojson: dds.geojson_payload || null,
      farmersEvidence: realFarmers ?? [],
      massBalanceSummary: { hsCode: dds.hs_code, netMassKg: dds.net_mass_kg },
    });

    const updatePayload: Record<string, unknown> = {
      status: 'Submitted',
      updated_at: nowIso,
      traces_submitted_at: nowIso,
      audit_bundle_hash: sealed.sha256Hash,
    };
    if (parsed.ddsUuid) updatePayload.traces_uuid = parsed.ddsUuid;
    if (parsed.tracesReferenceNumber) {
      updatePayload.traces_reference_number = parsed.tracesReferenceNumber;
    } else if (parsed.ddsUuid && !updatePayload.traces_reference_number) {
      updatePayload.traces_reference_number = parsed.ddsUuid;
    }
    if (parsed.verificationNumber) {
      updatePayload.traces_verification_number = parsed.verificationNumber;
    }
    if (parsed.status) updatePayload.traces_status = parsed.status;

    const { error: updateErr } = await supabase
      .from('dds_submissions')
      .update(updatePayload)
      .eq('id', ddsId);

    if (
      updateErr &&
      (updateErr.message?.includes('traces_') || updateErr.message?.includes('audit_bundle_hash'))
    ) {
      await supabase
        .from('dds_submissions')
        .update({ status: 'Submitted', updated_at: nowIso })
        .eq('id', ddsId);
    }

    return NextResponse.json({
      submitted: true,
      environment,
      credentialSource: resolved.source,
      operatorRole: resolved.operatorRole,
      soapOperation: 'submitDds',
      referenceNumber: dds.reference_number,
      ddsUuid: parsed.ddsUuid || null,
      tracesReferenceNumber: parsed.tracesReferenceNumber || null,
      verificationNumber: parsed.verificationNumber || null,
      ddsIdentifier: parsed.ddsIdentifier || null,
      tracesStatus: parsed.status,
      nextStep:
        parsed.ddsUuid && !parsed.tracesReferenceNumber
          ? 'Call POST /api/traces/status with this ddsId to retrieve the official referenceNumber and verificationNumber.'
          : undefined,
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
