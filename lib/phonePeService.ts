// PhonePe Payment Gateway integration service
// Official docs: https://developer.phonepe.com/payment-gateway

export interface PhonePeOrderData {
  amount: number;       // in rupees (e.g. 23599 for ₹23,599) — converted to paise internally
  userId: string;       // your logged-in user's ID
  shipmentId: string;   // your shipment/order reference
  mobileNumber?: string; // optional: pre-fill customer mobile on PhonePe page
}

export interface PhonePeInitiateResponse {
  success: boolean;
  redirectUrl: string;       // URL to redirect user to PhonePe payment page
  transactionId: string;     // merchantTransactionId — save this in your DB
  message?: string;
}

export interface PhonePeStatusResponse {
  success: boolean;
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'ERROR';
  transactionId: string;
  amount?: number;           // amount in paise as returned by PhonePe
  message?: string;
}

// ─────────────────────────────────────────────────────────────
// INITIATE PAYMENT
// Calls your backend: POST /api/payment/initiate
// Backend builds the payload, computes checksum, calls PhonePe
// Returns a redirect URL to send the user to PhonePe's pay page
// ─────────────────────────────────────────────────────────────
export async function initiatePhonePePayment(
  data: PhonePeOrderData
): Promise<PhonePeInitiateResponse> {
  try {
    const response = await fetch('/api/payment/initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: data.amount,
        userId: data.userId,
        shipmentId: data.shipmentId,
        mobileNumber: data.mobileNumber ?? '',
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Failed to initiate PhonePe payment');
    }

    const result = await response.json();

    if (!result.success || !result.redirectUrl) {
      throw new Error(result.error || 'Payment initiation failed — no redirect URL received');
    }

    return {
      success: true,
      redirectUrl: result.redirectUrl,
      transactionId: result.transactionId,
    };
  } catch (error) {
    console.error('Error initiating PhonePe payment:', error);
    throw error;
  }
}

// ─────────────────────────────────────────────────────────────
// CHECK PAYMENT STATUS
// Calls your backend: GET /api/payment/status?txnId=xxx
// Use this to manually verify status after callback, or for
// polling when S2S callback is not received
// ─────────────────────────────────────────────────────────────
export async function checkPhonePePaymentStatus(
  transactionId: string
): Promise<PhonePeStatusResponse> {
  try {
    const response = await fetch(
      `/api/payment/status?txnId=${encodeURIComponent(transactionId)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || 'Payment status check failed');
    }

    const result = await response.json();

    // PhonePe status API returns data.responseCode === 'SUCCESS' for success
    const responseCode = result?.data?.responseCode;
    const paymentState = result?.data?.paymentState;

    let status: PhonePeStatusResponse['status'] = 'ERROR';

    if (result.success && responseCode === 'SUCCESS') {
      status = 'SUCCESS';
    } else if (paymentState === 'PENDING' || responseCode === 'PAYMENT_PENDING') {
      status = 'PENDING';
    } else if (!result.success || responseCode === 'PAYMENT_ERROR' || responseCode === 'AUTHORIZATION_FAILED') {
      status = 'FAILED';
    }

    return {
      success: status === 'SUCCESS',
      status,
      transactionId,
      amount: result?.data?.amount,
      message: result?.message,
    };
  } catch (error) {
    console.error('Error checking PhonePe payment status:', error);
    return {
      success: false,
      status: 'ERROR',
      transactionId,
      message: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ─────────────────────────────────────────────────────────────
// REDIRECT TO PHONEPE
// Main entry point — call this from your payment button's
// onClick handler.
// PhonePe uses a redirect flow.
// ─────────────────────────────────────────────────────────────
export async function redirectToPhonePe(
  data: PhonePeOrderData,
  onFailure: (error: Error) => void
): Promise<void> {
  try {
    const result = await initiatePhonePePayment(data);

    if (result.success && result.redirectUrl) {
      // Save transactionId in sessionStorage so the success/failure
      // page can reference it after redirect
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('phonepe_txn_id', result.transactionId);
        sessionStorage.setItem('phonepe_shipment_id', data.shipmentId);
      }

      // Redirect user to PhonePe hosted payment page
      window.location.href = result.redirectUrl;
    } else {
      throw new Error('No redirect URL received from PhonePe');
    }
  } catch (error) {
    console.error('PhonePe redirect error:', error);
    onFailure(error instanceof Error ? error : new Error('PhonePe payment initiation failed'));
  }
}

// ─────────────────────────────────────────────────────────────
// RETRIEVE SAVED TRANSACTION IDs (from sessionStorage)
// Call this on your /payment-success or /payment-failed pages
// ─────────────────────────────────────────────────────────────
export function getSavedTransactionIds(): {
  transactionId: string | null;
  shipmentId: string | null;
} {
  if (typeof window === 'undefined') {
    return { transactionId: null, shipmentId: null };
  }
  return {
    transactionId: sessionStorage.getItem('phonepe_txn_id'),
    shipmentId: sessionStorage.getItem('phonepe_shipment_id'),
  };
}

// ─────────────────────────────────────────────────────────────
// CLEAR SAVED TRANSACTION IDs (call after success/failure)
// ─────────────────────────────────────────────────────────────
export function clearSavedTransactionIds(): void {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('phonepe_txn_id');
    sessionStorage.removeItem('phonepe_shipment_id');
  }
}
