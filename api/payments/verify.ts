import crypto from 'node:crypto';

interface ApiRequest {
  method?: string;
  body?: Record<string, unknown>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
}

/**
 * Vercel Serverless Function: POST /api/payments/verify
 * Verifies Razorpay HMAC-SHA256 signature on the server using RAZORPAY_KEY_SECRET.
 * Never exposes payment secrets to the browser.
 */
export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ verified: false, error: 'Method not allowed' });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res.status(503).json({
      verified: false,
      configured: false,
      error: 'Razorpay server credentials are not configured. Use Cash on Delivery or Test Mode.',
    });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (
    typeof razorpay_order_id !== 'string' ||
    typeof razorpay_payment_id !== 'string' ||
    typeof razorpay_signature !== 'string' ||
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    return res.status(400).json({ verified: false, error: 'Missing payment verification parameters.' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(razorpay_signature, 'utf8');

  const isValid =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isValid) {
    return res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
  }

  return res.status(200).json({
    verified: true,
    paymentId: razorpay_payment_id,
    orderId: razorpay_order_id,
    verifiedAt: new Date().toISOString(),
  });
}
