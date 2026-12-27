import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { runZeroTouchPipeline } from '@/lib/autonomousOrchestrator';
import { getCountryBenchmark } from '@/lib/eudrCatalog';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

async function dispatchWhatsAppAlert(to: string, message: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId || !to) return false;
  try {
    const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: message } }),
      signal: AbortSignal.timeout(8_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function escapeHtml(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function dispatchBuyerPassportEmail(to: string, shipmentName: string, passportPath: string, refNumber: string) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey || !to) return false;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://eudr.naturexpress.in';
  const safeName = escapeHtml(shipmentName);
  const safeRef = escapeHtml(refNumber);
  const safeUrl = escapeHtml(`${baseUrl}${passportPath}`);
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || 'compliance@naturexpress.in',
        to: [to],
        subject: `EUDR Compliance Passport Ready — ${shipmentName} (${refNumber})`,
        html: `<p>Your verified EUDR Due Diligence Passport for <strong>${safeName}</strong> (${safeRef}) is ready:</p><p><a href="${safeUrl}">${safeUrl}</a></p>`,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Zero-Touch Ingestion Webhook:
 * Accepts PO / Invoice / ERP / Email-parsed payload, creates shipment + plots,
 * runs the autonomous pipeline, and auto-dispatches WhatsApp remediation or EU Buyer Passport.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = (await req.json()) as {
      shipmentName?: string;
      productType?: string;
      destinationCountry?: string;
      netMassKg?: number;
      buyerEmail?: string;
      aggregatorPhone?: string;
      autoSubmitTraces?: boolean;
      plots?: Array<{
        farmer_name: string;
        gps_latitude: number;
        gps_longitude: number;
        land_area_hectares: number;
        geometry_geojson?: unknown;
      }>;
    };

    const productType = body.productType || 'Coffee';
    const dest = body.destinationCountry || 'Germany';
    const plots = Array.isArray(body.plots) ? body.plots : [];
    const totalArea = plots.reduce((s, p) => s + Number(p.land_area_hectares || 0), 0);
    const benchmark = getCountryBenchmark('IN');

    const { data: shipment, error: shipErr } = await supabase
      .from('shipments')
      .insert({
        user_id: user.id,
        shipment_name: body.shipmentName || `Auto-Ingest ${new Date().toISOString().split('T')[0]}`,
        product_type: productType,
        destination_country: dest,
        farmer_count: plots.length,
        total_land_area: totalArea,
        status: 'draft',
        payment_status: 'unpaid',
        amount_paid: 0,
        compliance_score: 0,
        risk_level: benchmark.tier,
      })
      .select('id, shipment_name')
      .single();

    if (shipErr || !shipment) {
      return NextResponse.json({ error: shipErr?.message || 'Failed to create shipment' }, { status: 500 });
    }

    if (plots.length > 0) {
      await supabase.from('shipment_farmers').insert(
        plots.map((p) => ({
          shipment_id: shipment.id,
          user_id: user.id,
          farmer_name: p.farmer_name,
          gps_latitude: p.gps_latitude,
          gps_longitude: p.gps_longitude,
          land_area_hectares: p.land_area_hectares,
          geometry_geojson: p.geometry_geojson ?? null,
          satellite_status: 'pending',
          deforestation_detected: false,
        }))
      );
    }

    const result = await runZeroTouchPipeline(supabase, {
      shipmentId: shipment.id,
      userId: user.id,
      autoSubmitTraces: body.autoSubmitTraces ?? true,
      targetNetMassKg: body.netMassKg,
    });

    let whatsappDispatched = false;
    let emailDispatched = false;

    if (result.outcome === 'remediation_required' && body.aggregatorPhone && result.remediationTasks.length > 0) {
      const msg = `NaturExpress Action Required (${shipment.shipment_name}):\n` +
        result.remediationTasks.map((t) => `• ${t.farmerName}: ${t.action}`).join('\n');
      whatsappDispatched = await dispatchWhatsAppAlert(body.aggregatorPhone, msg);
    } else if (result.passportUrl && result.referenceNumber && body.buyerEmail) {
      emailDispatched = await dispatchBuyerPassportEmail(
        body.buyerEmail,
        shipment.shipment_name,
        result.passportUrl,
        result.referenceNumber
      );
    }

    return NextResponse.json({
      ingested: true,
      whatsappDispatched,
      emailDispatched,
      ...result,
    });
  } catch (err) {
    console.error('[api/autonomous/ingest] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Zero-touch ingest failed' },
      { status: 500 }
    );
  }
}
