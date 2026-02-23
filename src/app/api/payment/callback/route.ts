// PhonePe Payment Callback + Verification Route
// Path:     /api/payment/callback/route.ts
//
// PhonePe calls this URL via POST after payment (S2S callback).
// Browser also redirects here after payment completes.
// Both cases are handled below.

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// ── Shared status-check helper ──────────────────────────────────
async function verifyPaymentWithPhonePe(
  merchantTransactionId: string
): Promise<{ success: boolean; responseCode: string; paymentState: string; amount?: number }> {
  const merchantId = process.env.PHONEPE_MERCHANT_ID!;
  const saltKey    = process.env.PHONEPE_SALT_KEY!;
  const saltIndex  = process.env.PHONEPE_SALT_INDEX!;
  const hostUrl    = process.env.PHONEPE_HOST_URL!;

  // Formula: SHA256("/pg/v1/status/{merchantId}/{merchantTransactionId}" + saltKey) + "###" + saltIndex
  const statusEndpoint = `/pg/v1/status/${merchantId}/${merchantTransactionId}`;
  const stringToHash   = statusEndpoint + saltKey;
  const sha256Hash     = crypto.createHash('sha256').update(stringToHash).digest('hex');
  const xVerify        = `${sha256Hash}###${saltIndex}`;

  const response = await fetch(`${hostUrl}${statusEndpoint}`, {
    method:  'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-VERIFY':     xVerify,
      'X-MERCHANT-ID': merchantId,
      'accept':       'application/json',
    },
  });

  const data = await response.json();

  return {
    success:      data.success === true && data.data?.responseCode === 'SUCCESS',
    responseCode: data.data?.responseCode ?? 'UNKNOWN',
    paymentState: data.data?.paymentState ?? 'UNKNOWN',
    amount:       data.data?.amount,
  };
}

// ── POST — called by PhonePe S2S callback AND browser redirect ──
export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const merchantTransactionId = searchParams.get('txnId');
    const shipmentId            = searchParams.get('shipmentId');
    const baseUrl               = process.env.NEXT_PUBLIC_BASE_URL!;

    if (!merchantTransactionId) {
      return NextResponse.redirect(`${baseUrl}/payment-failed?reason=missing_txn_id`);
    }

    // ── Verify payment status with PhonePe ──────────────────────
    const verification = await verifyPaymentWithPhonePe(merchantTransactionId);

    if (verification.success) {
      // ── PAYMENT SUCCESS ─────────────────────────────────────
      // TODO: Update your Supabase DB here, for example:
      // await supabase
      //   .from('transactions')
      //   .update({ status: 'SUCCESS', amount: verification.amount })
      //   .eq('merchant_transaction_id', merchantTransactionId);
      //
      // await supabase
      //   .from('shipments')
      //   .update({ payment_status: 'paid' })
      //   .eq('id', shipmentId);

      return NextResponse.redirect(
        `${baseUrl}/payment-success?txnId=${merchantTransactionId}&shipmentId=${shipmentId ?? ''}`
      );
    } else {
      // ── PAYMENT FAILED / PENDING ────────────────────────────
      // TODO: Update your Supabase DB here:
      // await supabase
      //   .from('transactions')
      //   .update({ status: verification.paymentState })
      //   .eq('merchant_transaction_id', merchantTransactionId);

      console.warn(
        `PhonePe payment not successful. TxnId: ${merchantTransactionId}, Code: ${verification.responseCode}, State: ${verification.paymentState}`
      );

      return NextResponse.redirect(
        `${baseUrl}/payment-failed?txnId=${merchantTransactionId}&reason=${verification.responseCode}`
      );
    }
  } catch (error: any) {
    console.error('PhonePe callback POST error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_BASE_URL}/payment-failed?reason=server_error`
    );
  }
}

// ── GET — fallback in case browser redirects via GET ────────────
export async function GET(request: NextRequest) {
  return POST(request);
}
