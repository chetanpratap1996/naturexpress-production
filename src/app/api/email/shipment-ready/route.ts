import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, companyName, shipmentName, farmerCount, compliantCount, shipmentId } = body;

    if (!to || !companyName || !shipmentName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { sendShipmentReadyEmail } = await import('@/lib/emailService');

    const result = await sendShipmentReadyEmail({
      to,
      companyName,
      shipmentName,
      farmerCount,
      compliantCount,
      shipmentId,
    });

    if (result.success) {
      return NextResponse.json({ success: true, data: result.data });
    } else {
      return NextResponse.json(
        { error: 'Failed to send email', details: result.error },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Email API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}