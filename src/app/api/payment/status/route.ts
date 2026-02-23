// PhonePe Payment Status Check Route
// Path: /api/payment/status/route.ts
//
// Use this to manually poll payment status from the frontend
// (e.g. on /payment-success page to double-confirm before showing success UI)

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  try {
    const { searchParams }      = new URL(request.url);
    const merchantTransactionId = searchParams.get('txnId');

    if (!merchantTransactionId) {
      return NextResponse.json(
        { error: 'txnId query parameter is required.' },
        { status: 400 }
      );
    }

    const merchantId = process.env.PHONEPE_MERCHANT_ID!;
    const saltKey    = process.env.PHONEPE_SALT_KEY!;
    const saltIndex  = process.env.PHONEPE_SALT_INDEX!;
    const hostUrl    = process.env.PHONEPE_HOST_URL!;

    if (!merchantId || !saltKey || !saltIndex || !hostUrl) {
      return NextResponse.json(
        { error: 'Payment gateway not configured.' },
        { status: 500 }
      );
    }

    // ── Compute X-VERIFY checksum ───────────────────────────────
    // Formula: SHA256("/pg/v1/status/{merchantId}/{merchantTransactionId}" + saltKey) + "###" + saltIndex
    const statusEndpoint = `/pg/v1/status/${merchantId}/${merchantTransactionId}`;
    const stringToHash   = statusEndpoint + saltKey;
    const sha256Hash     = crypto.createHash('sha256').update(stringToHash).digest('hex');
    const xVerify        = `${sha256Hash}###${saltIndex}`;

    // ── Call PhonePe status API ─────────────────────────────────
    const response = await fetch(`${hostUrl}${statusEndpoint}`, {
      method:  'GET',
      headers: {
        'Content-Type':  'application/json',
        'X-VERIFY':      xVerify,
        'X-MERCHANT-ID': merchantId,
        'accept':        'application/json',
      },
    });

    const data = await response.json();

    // ── Normalise and return ────────────────────────────────────
    const responseCode  = data.data?.responseCode  ?? 'UNKNOWN';
    const paymentState  = data.data?.paymentState  ?? 'UNKNOWN';
    const isSuccess     = data.success === true && responseCode === 'SUCCESS';

    return NextResponse.json({
      success:       isSuccess,
      status:        isSuccess ? 'SUCCESS' : paymentState,
      responseCode,
      transactionId: merchantTransactionId,
      amount:        data.data?.amount,        // in paise
      message:       data.message ?? null,
      raw:           data,                     // full PhonePe response for debugging
    });

  } catch (error: any) {
    console.error('PhonePe status check error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error', success: false },
      { status: 500 }
    );
  }
}
