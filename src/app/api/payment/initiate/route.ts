// PhonePe Payment Initiation Route - FIXED VERSION
// Path: app/api/payment/initiate/route.ts
// 
// ✅ CHANGES MADE:
// Line 58: redirectUrl now points to shipment page (not API callback)
// Line 59: redirectMode changed from 'POST' to 'REDIRECT'
// Line 61: callbackUrl simplified (removed query params)

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const { amount, userId, shipmentId, mobileNumber } = await request.json();

    // ── Validate input ──────────────────────────────────────────
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount. Must be a positive number in rupees.' },
        { status: 400 }
      );
    }
    if (!userId) {
      return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    }
    if (!shipmentId) {
      return NextResponse.json({ error: 'shipmentId is required.' }, { status: 400 });
    }

    // ── Load env vars ───────────────────────────────────────────
    const merchantId  = process.env.PHONEPE_MERCHANT_ID!;
    const saltKey     = process.env.PHONEPE_SALT_KEY!;
    const saltIndex   = process.env.PHONEPE_SALT_INDEX!;
    const hostUrl     = process.env.PHONEPE_HOST_URL!;
    const baseUrl     = process.env.NEXT_PUBLIC_BASE_URL!;

    if (!merchantId || !saltKey || !saltIndex || !hostUrl || !baseUrl) {
      console.error('Missing PhonePe environment variables');
      return NextResponse.json(
        { error: 'Payment gateway not configured. Contact support.' },
        { status: 500 }
      );
    }

    // ── Generate unique merchantTransactionId ───────────────────
    // Max 38 chars, alphanumeric + hyphen/underscore only
    const merchantTransactionId = `TXN-${uuidv4().replace(/-/g, '').substring(0, 30)}`;
    const merchantUserId        = `MUID-${String(userId).substring(0, 30)}`;

    // ── Amount must be in paise (₹1 = 100 paise) ───────────────
    const amountInPaise = Math.round(amount * 100);

    // ── Build PhonePe payload ───────────────────────────────────
    const payload: Record<string, any> = {
      merchantId,
      merchantTransactionId,
      merchantUserId,
      amount:          amountInPaise,
      
      // ✅ FIXED: Redirect user to shipment page after payment (not API route)
      redirectUrl:     `${baseUrl}/shipments/${encodeURIComponent(shipmentId)}?payment=success&txnId=${merchantTransactionId}`,
      
      // ✅ FIXED: Changed from 'POST' to 'REDIRECT' for browser redirect
      redirectMode:    'REDIRECT',
      
      // Server-to-Server callback for backend to update payment status
      callbackUrl:     `${baseUrl}/api/payment/callback`,
      
      paymentInstrument: {
        type: 'PAY_PAGE',
      },
    };

    // Optional: pre-fill customer mobile on PhonePe page
    if (mobileNumber) {
      payload.mobileNumber = String(mobileNumber).replace(/\D/g, '').substring(0, 10);
    }

    // ── Encode payload to Base64 ────────────────────────────────
    const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64');

    // ── Compute X-VERIFY checksum ───────────────────────────────
    // Formula: SHA256(base64Payload + "/pg/v1/pay" + saltKey) + "###" + saltIndex
    const stringToHash  = payloadBase64 + '/pg/v1/pay' + saltKey;
    const sha256Hash    = crypto.createHash('sha256').update(stringToHash).digest('hex');
    const xVerify       = `${sha256Hash}###${saltIndex}`;

    // ── Call PhonePe API ────────────────────────────────────────
    const phonePeResponse = await fetch(`${hostUrl}/pg/v1/pay`, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY':     xVerify,
        'accept':       'application/json',
      },
      body: JSON.stringify({ request: payloadBase64 }),
    });

    const phonePeData = await phonePeResponse.json();

    // ── Handle PhonePe response ─────────────────────────────────
    if (
      phonePeData.success &&
      phonePeData.data?.instrumentResponse?.redirectInfo?.url
    ) {
      return NextResponse.json({
        success:       true,
        redirectUrl:   phonePeData.data.instrumentResponse.redirectInfo.url,
        transactionId: merchantTransactionId,
      });
    }

    // PhonePe returned an error
    console.error('PhonePe initiation failed:', phonePeData);
    return NextResponse.json(
      {
        error:   phonePeData.message || 'Payment initiation failed',
        code:    phonePeData.code    || 'UNKNOWN_ERROR',
        success: false,
      },
      { status: 502 }
    );

  } catch (error: any) {
    console.error('PhonePe initiate route error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error', success: false },
      { status: 500 }
    );
  }
}
