import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { inferHsCodeFromProduct, getCountryBenchmark } from '@/lib/eudrCatalog';

export const dynamic = 'force-dynamic';

type ErpSource = 'tally_prime' | 'zoho_books' | 'sap_erp' | 'icegate_shipping_bill' | 'generic_json';

interface NormalizedErpShipment {
  source: ErpSource;
  invoiceNumber: string;
  shipmentName: string;
  productType: string;
  hsCode: string;
  netMassKg: number;
  buyerName: string;
  buyerCountry: string;
  buyerEori?: string;
  containerNumber?: string;
}

function parseTallyXml(xml: string): NormalizedErpShipment {
  const tag = (name: string) => {
    const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
    return m ? m[1].trim() : '';
  };
  const invoiceNumber = tag('VOUCHERNUMBER') || `TALLY-${Date.now()}`;
  const productType = tag('STOCKITEMNAME') || 'Coffee';
  const netMassKg = parseFloat(tag('ACTUALQTY').replace(/[^0-9.]/g, '')) || 1000;
  const buyerName = tag('PARTYLEDGERNAME') || 'EU Importer';
  const hsCode = tag('HSNCODE') || inferHsCodeFromProduct(productType);

  return {
    source: 'tally_prime',
    invoiceNumber,
    shipmentName: `Tally Export ${invoiceNumber}`,
    productType,
    hsCode,
    netMassKg,
    buyerName,
    buyerCountry: 'DE',
  };
}

/**
 * Native ERP & Customs Sync Endpoint (TallyPrime XML, Zoho Books, SAP, ICEGATE Shipping Bill).
 * Maps external commercial/customs payloads directly into a NatureXpress EUDR Shipment.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;

    const body = await req.json();
    const source: ErpSource = body.source || 'generic_json';

    let normalized: NormalizedErpShipment;
    if (source === 'tally_prime' && typeof body.xmlPayload === 'string') {
      normalized = parseTallyXml(body.xmlPayload);
    } else {
      const productType = String(body.productType || body.commodity || 'Coffee');
      const invoiceNumber = String(body.invoiceNumber || body.shippingBillNo || `ERP-${Date.now()}`);
      normalized = {
        source,
        invoiceNumber,
        shipmentName: String(body.shipmentName || `${source.toUpperCase()} ${invoiceNumber}`),
        productType,
        hsCode: String(body.hsCode || inferHsCodeFromProduct(productType)),
        netMassKg: Number(body.netMassKg || body.netWeight || 1000),
        buyerName: String(body.buyerName || body.consigneeName || 'EU Importer'),
        buyerCountry: String(body.buyerCountry || 'DE'),
        buyerEori: body.buyerEori ? String(body.buyerEori) : undefined,
        containerNumber: body.containerNumber ? String(body.containerNumber) : undefined,
      };
    }

    const benchmark = getCountryBenchmark('IN');

    const { data: created, error } = await supabase
      .from('shipments')
      .insert({
        user_id: user.id,
        shipment_name: normalized.shipmentName,
        product_type: normalized.productType,
        destination_country: normalized.buyerCountry,
        farmer_count: 0,
        total_land_area: 0,
        status: 'draft',
        payment_status: 'unpaid',
        amount_paid: 0,
        compliance_score: 0,
        risk_level: benchmark.tier,
      })
      .select('id, shipment_name, product_type, destination_country, status')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      imported: true,
      source: normalized.source,
      normalized,
      shipment: created,
    });
  } catch (err) {
    console.error('[api/integrations/erp-import] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'ERP import failed' },
      { status: 500 }
    );
  }
}
