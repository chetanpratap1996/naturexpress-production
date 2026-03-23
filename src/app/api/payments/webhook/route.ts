// This endpoint has been replaced by Razorpay.
// Old PhonePe integration has been removed.
// New payment flow: POST /api/payments/create-order
import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'This payment endpoint is no longer active. Payment is handled via /api/payments/create-order.' },
    { status: 410 }
  );
}

export async function GET() {
  return NextResponse.json(
    { error: 'Gone' },
    { status: 410 }
  );
}
