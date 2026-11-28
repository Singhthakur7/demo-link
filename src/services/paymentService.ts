import type { PaymentStatus } from '../types';

export type PaymentMethod = 'cod' | 'razorpay' | 'test_mode';

export interface PaymentVerificationResult {
  success: boolean;
  paymentStatus: PaymentStatus;
  message: string;
  transactionReference?: string;
}

/**
 * Payment provider abstraction.
 * Never falsely marks an order as 'Paid' from client-side state.
 * Online Razorpay confirmations must pass server-side HMAC verification via /api/payments/verify.
 */
export async function processCheckoutPayment(params: {
  method: PaymentMethod;
  amount: number;
  orderNumber: string;
  razorpayPayload?: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  };
}): Promise<PaymentVerificationResult> {
  if (params.method === 'cod') {
    return {
      success: true,
      paymentStatus: 'COD - Pay on Delivery',
      message: 'Cash on Delivery selected. Payment will be collected upon doorstep handover.',
    };
  }

  if (params.method === 'test_mode') {
    return {
      success: true,
      paymentStatus: 'Test Mode - Unverified',
      message:
        'Order recorded in explicitly labeled Test Mode (not marked as Paid). Configure server-side Razorpay keys for verified live payments.',
      transactionReference: `TEST-${params.orderNumber}`,
    };
  }

  // Razorpay server-side verification path
  if (!params.razorpayPayload) {
    return {
      success: false,
      paymentStatus: 'Payment Failed',
      message:
        'Razorpay live credentials are not configured on this server yet. Please choose Cash on Delivery or Test Mode.',
    };
  }

  try {
    const response = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params.razorpayPayload),
    });

    const result = await response.json();
    if (!response.ok || !result.verified) {
      return {
        success: false,
        paymentStatus: 'Payment Failed',
        message: result.error || 'Server payment signature verification failed.',
      };
    }

    return {
      success: true,
      paymentStatus: 'Paid',
      message: 'Payment signature verified securely by server.',
      transactionReference: result.paymentId,
    };
  } catch {
    return {
      success: false,
      paymentStatus: 'Payment Failed',
      message: 'Could not reach payment verification server. Please try Cash on Delivery or Test Mode.',
    };
  }
}
