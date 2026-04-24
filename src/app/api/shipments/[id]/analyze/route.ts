import { NextResponse } from 'next/server';
import { analyzeAndScoreShipment } from '@/lib/shipmentScorer';
import { createClient } from '@supabase/supabase-js';

// Simple user auth helper using the Authorization header
async function authenticate(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return null;
  
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: authHeader } } }
  );
  
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  
  return user;
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } | Promise<{ id: string }> }
) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = params instanceof Promise ? await params : params;
    const shipmentId = resolvedParams.id;

    if (!shipmentId) {
      return NextResponse.json({ error: 'Shipment ID is required' }, { status: 400 });
    }

    const aiResult = await analyzeAndScoreShipment(shipmentId, user.id);
    
    return NextResponse.json(aiResult);
  } catch (error: any) {
    console.error('Error analyzing shipment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to analyze shipment' },
      { status: 500 }
    );
  }
}
