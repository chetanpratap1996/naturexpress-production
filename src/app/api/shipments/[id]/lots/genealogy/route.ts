import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/apiAuth';
import { traceLotAncestry, type LotEdge, type LotNode } from '@/lib/lotGenealogy';

export const dynamic = 'force-dynamic';

/**
 * N-Tier Split/Merge Lot Genealogy DAG Verification Endpoint.
 * Traces backward from a target export lot/container to all originating farm plots
 * and enforces anti-double-counting mass balance across curing houses.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    if ('errorResponse' in auth) return auth.errorResponse;
    const { user, supabase } = auth;
    const { id: shipmentId } = await params;

    const { targetLotId, nodes, edges } = (await req.json()) as {
      targetLotId?: string;
      nodes?: LotNode[];
      edges?: LotEdge[];
    };

    // If caller supplies explicit DAG nodes/edges, validate directly; otherwise load from DB
    let dagNodes = nodes;
    let dagEdges = edges;

    if (!dagNodes || !dagEdges) {
      const [{ data: lots }, { data: dbEdges }] = await Promise.all([
        supabase
          .from('shipment_lots')
          .select('id, lot_code, farmer_id, green_coffee_kg, curing_house, shipment_farmers(satellite_status)')
          .eq('shipment_id', shipmentId)
          .eq('user_id', user.id),
        supabase
          .from('lot_genealogy_edges')
          .select('parent_lot_id, child_lot_id, input_raw_kg, output_converted_kg, conversion_factor')
          .eq('user_id', user.id),
      ]);

      dagNodes = (lots ?? []).map((l: Record<string, unknown>) => {
        const farmerRel = l.shipment_farmers as { satellite_status?: string } | null;
        return {
          id: String(l.id),
          lotCode: String(l.lot_code),
          stage: l.curing_house ? 'curing_parchment' : 'farm_harvest',
          farmerId: l.farmer_id ? String(l.farmer_id) : null,
          plotVerified: farmerRel ? farmerRel.satellite_status === 'compliant' : false,
          totalOutputKg: Number(l.green_coffee_kg || 0),
        };
      });

      dagEdges = (dbEdges ?? []).map((e: Record<string, unknown>) => ({
        parentLotId: String(e.parent_lot_id),
        childLotId: String(e.child_lot_id),
        inputRawKg: Number(e.input_raw_kg || 0),
        outputConvertedKg: Number(e.output_converted_kg || 0),
        conversionFactor: Number(e.conversion_factor || 1),
      }));
    }

    if (!dagNodes || dagNodes.length === 0) {
      return NextResponse.json({ error: 'No lots found to trace' }, { status: 404 });
    }

    const resolvedTarget = targetLotId || dagNodes[0].id;
    const report = traceLotAncestry(dagNodes, dagEdges || [], resolvedTarget);

    return NextResponse.json({
      shipmentId,
      report,
    });
  } catch (err) {
    console.error('[api/shipments/lots/genealogy] Error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lot genealogy trace failed' },
      { status: 500 }
    );
  }
}
