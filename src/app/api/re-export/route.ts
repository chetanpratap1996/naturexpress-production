// src/app/api/re-export/route.ts
// Authenticated persistence API for NatureXpress Re-Export Desk.
// Uses Supabase RLS (owner_user_id = auth.uid()) and atomic row-locked allocate_reexport_quantity RPC.

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { validateInboundDdsReference } from '@/lib/ddsReferenceValidator';
import { maskVerificationCode } from '@/lib/ddsChainerEngine';
import {
  decideCustomsCode,
  type CompanySize,
  type CustomsProcedure,
  type SupplyChainRole,
} from '@/lib/reExportRulesEngine';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { supabase } = auth;
  const [lotsRes, shipRes, allocRes, decRes] = await Promise.all([
    supabase.from('reexport_lots').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('reexport_shipments').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('reexport_allocations').select('*').order('created_at', { ascending: false }).limit(500),
    supabase.from('reexport_decisions').select('*').order('decided_at', { ascending: false }).limit(500),
  ]);

  if (lotsRes.error) {
    return NextResponse.json({ error: lotsRes.error.message }, { status: 500 });
  }

  return NextResponse.json({
    lots: lotsRes.data || [],
    shipments: shipRes.data || [],
    allocations: allocRes.data || [],
    decisions: decRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('errorResponse' in auth) return auth.errorResponse;

  const { supabase, user } = auth;
  const body = (await req.json()) as {
    action: 'create_lot' | 'allocate_split';
    lot?: {
      lotCode: string;
      commodity: string;
      hsCode: string;
      originCountry: string;
      supplierName?: string;
      referenceNumber: string;
      verificationNumber?: string;
      declaredKg: number;
      role?: SupplyChainRole;
      companySize?: CompanySize;
      entryPort?: string;
      receivedDate?: string;
    };
    split?: {
      sourceLotId: string;
      invoiceNo: string;
      buyerName: string;
      buyerEori?: string;
      destinationCountry: string;
      procedure: CustomsProcedure;
      role: SupplyChainRole;
      companySize: CompanySize;
      hsCode: string;
      allocatedKg: number;
      conversionFactor?: number;
      shipmentDate?: string;
      idempotencyKey?: string;
    };
  };

  if (body.action === 'create_lot' && body.lot) {
    const l = body.lot;
    const refCheck = validateInboundDdsReference({
      referenceNumber: l.referenceNumber,
      verificationNumber: l.verificationNumber,
    });
    if (!l.lotCode?.trim() || !l.referenceNumber?.trim() || !Number.isFinite(l.declaredKg) || l.declaredKg <= 0) {
      return NextResponse.json({ error: 'lotCode, referenceNumber, and positive declaredKg are required.' }, { status: 400 });
    }
    const { data, error } = await supabase
      .from('reexport_lots')
      .insert({
        owner_user_id: user.id,
        lot_code: l.lotCode.trim(),
        commodity: l.commodity || 'Green Coffee',
        hs_code: l.hsCode || '0901.11',
        origin_country: (l.originCountry || 'IN').toUpperCase().slice(0, 2),
        supplier_name: l.supplierName?.trim() || null,
        reference_number: refCheck.referenceNumber,
        verification_number_masked: l.verificationNumber ? maskVerificationCode(l.verificationNumber) : null,
        declared_kg: l.declaredKg,
        role_on_lot: l.role || 'first_operator',
        company_size: l.companySize || 'medium_large',
        entry_port: l.entryPort?.trim() || null,
        received_date: l.receivedDate || null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ lot: data, refValidation: refCheck }, { status: 201 });
  }

  if (body.action === 'allocate_split' && body.split) {
    const s = body.split;
    if (!s.sourceLotId || !s.invoiceNo?.trim() || !s.buyerName?.trim() || !Number.isFinite(s.allocatedKg) || s.allocatedKg <= 0) {
      return NextResponse.json({ error: 'Invalid split allocation payload.' }, { status: 400 });
    }

    const decision = decideCustomsCode({
      isAnnexICovered: true,
      procedure: s.procedure,
      role: s.role,
      companySize: s.companySize,
      hasUpstreamDdsReference: true,
    });

    // 1. Create shipment record
    const { data: shipment, error: shipErr } = await supabase
      .from('reexport_shipments')
      .insert({
        owner_user_id: user.id,
        invoice_no: s.invoiceNo.trim(),
        buyer_name: s.buyerName.trim(),
        buyer_eori: s.buyerEori?.trim().toUpperCase() || null,
        destination_country: s.destinationCountry.toUpperCase().slice(0, 2),
        customs_procedure: s.procedure,
        role_on_shipment: s.role,
        company_size: s.companySize,
        hs_code: s.hsCode || '0901.11',
        shipment_date: s.shipmentDate || null,
        status: decision.code === 'CANNOT_DECIDE' ? 'draft' : 'allocated',
      })
      .select()
      .single();

    if (shipErr || !shipment) {
      return NextResponse.json({ error: shipErr?.message || 'Failed to create shipment' }, { status: 400 });
    }

    // 2. Atomic row-locked allocation via RPC (prevents concurrent over-allocation!)
    const { data: allocationId, error: rpcErr } = await supabase.rpc('allocate_reexport_quantity', {
      p_source_lot_id: s.sourceLotId,
      p_shipment_id: shipment.id,
      p_allocated_kg: s.allocatedKg,
      p_conversion_factor: s.conversionFactor ?? 1,
      p_idempotency_key: s.idempotencyKey || `${s.sourceLotId}:${s.invoiceNo.trim()}`,
    });

    if (rpcErr) {
      // Clean up orphan draft shipment on blocked over-allocation
      await supabase.from('reexport_shipments').delete().eq('id', shipment.id);
      return NextResponse.json({ error: rpcErr.message }, { status: 409 });
    }

    // 3. Persist reproducible decision record linked to rule_version
    await supabase.from('reexport_decisions').insert({
      owner_user_id: user.id,
      shipment_id: shipment.id,
      rule_version: decision.ruleVersion,
      rule_id: decision.ruleId,
      taric_code: decision.code,
      inputs_json: {
        procedure: s.procedure,
        role: s.role,
        companySize: s.companySize,
        hsCode: s.hsCode,
      },
      explanation: decision.explanation,
      source_url: decision.sourceUrl,
    });

    return NextResponse.json({ shipment, allocationId, decision }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unsupported action. Use create_lot or allocate_split.' }, { status: 400 });
}
