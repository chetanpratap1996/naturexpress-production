// Razorpay payment integration service

export interface RazorpayOrderData {
  amount: number; // in paise (₹19,999 = 1999900 paise)
  currency: string;
  receipt: string;
  notes?: {
    shipmentId?: string;
    companyName?: string;
    [key: string]: any;
  };
}

export interface RazorpayPaymentResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

// Create Razorpay order (server-side)
export async function createRazorpayOrder(data: RazorpayOrderData): Promise<any> {
  try {
    const response = await fetch('/api/razorpay/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error('Failed to create Razorpay order');
    }

    return await response.json();
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    throw error;
  }
}

// Verify payment signature (server-side)
export async function verifyRazorpayPayment(paymentData: RazorpayPaymentResult): Promise<boolean> {
  try {
    const response = await fetch('/api/razorpay/verify-payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentData),
    });

    if (!response.ok) {
      throw new Error('Payment verification failed');
    }

    const result = await response.json();
    return result.verified;
  } catch (error) {
    console.error('Error verifying payment:', error);
    return false;
  }
}

// Open Razorpay checkout modal (client-side)
export function openRazorpayCheckout(
  orderId: string,
  amount: number,
  onSuccess: (response: RazorpayPaymentResult) => void,
  onFailure: (error: any) => void
) {
  const options = {
    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    amount: amount,
    currency: 'INR',
    name: 'NatureXpress',
    description: 'EUDR Compliance Package',
    order_id: orderId,
    handler: function (response: RazorpayPaymentResult) {
      onSuccess(response);
    },
    prefill: {
      name: '',
      email: '',
      contact: '',
    },
    notes: {
      purpose: 'EUDR Compliance Package',
    },
    theme: {
      color: '#16a34a', // Green color matching your brand
    },
    modal: {
      ondismiss: function() {
        onFailure(new Error('Payment cancelled by user'));
      }
    }
  };

  // @ts-ignore - Razorpay is loaded via script tag
  const razorpay = new window.Razorpay(options);
  razorpay.open();
}

// Load Razorpay script
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    // Check if already loaded
    if (typeof window !== 'undefined' && (window as any).Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}