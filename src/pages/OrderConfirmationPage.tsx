import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { CheckCircle2, Printer, Truck } from 'lucide-react';
import { db } from '../firebase';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

export function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { currency } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    getDoc(doc(db, 'orders', orderId))
      .then((snap) => {
        if (snap.exists()) setOrder(snap.data() as Order);
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#5A645E]">
        Loading your order receipt...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#18211C]">Order Not Found</h1>
        <Link to="/account" className="inline-block px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg">
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F7] min-h-[75vh] py-12 px-4">
      <SeoHead title={`Order ${order.orderNumber} Confirmed`} description="Your Petal & Crumb order receipt and tracking timeline." />

      <div className="max-w-3xl mx-auto bg-white border border-[#E7E2DA] rounded-2xl p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F4F1EC] pb-6">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F4E3D]">
              <CheckCircle2 className="w-4 h-4" />
              Order Placed Successfully
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18211C]">
              Order #{order.orderNumber}
            </h1>
            <p className="text-xs text-[#5A645E]">
              Status: <strong className="text-[#18211C]">{order.orderStatus}</strong> · Payment:{' '}
              <strong className="text-[#18211C]">{order.paymentStatus}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E7E2DA] rounded-lg hover:bg-[#FAF9F7] self-start"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#5A645E]">Delivery Destination</p>
            <p className="font-semibold text-[#18211C]">{order.deliveryAddress.recipientName}</p>
            <p className="text-[#5A645E]">
              {order.deliveryAddress.apartment ? `${order.deliveryAddress.apartment}, ` : ''}
              {order.deliveryAddress.street}
            </p>
            <p className="text-[#5A645E]">
              {order.deliveryAddress.city}, {order.deliveryAddress.state} · {order.deliveryAddress.pincode}
            </p>
            <p className="text-xs text-[#5A645E]">Phone: {order.deliveryAddress.recipientPhone}</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#5A645E]">Scheduled Delivery Slot</p>
            <p className="font-semibold text-[#18211C] flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-[#1F4E3D]" />
              {order.deliveryDate}
            </p>
            <p className="text-[#5A645E]">{order.deliverySlot}</p>
            {order.giftMessage && (
              <p className="text-xs text-[#1F4E3D] pt-2">
                Card Message: &ldquo;{order.giftMessage}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#F4F1EC] pt-6 space-y-3">
          <h2 className="text-sm font-semibold text-[#18211C] font-sans">Items Ordered</h2>
          <div className="divide-y divide-[#F4F1EC]">
            {order.items.map((item) => (
              <div key={item.key} className="py-3 flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#18211C]">{item.title}</p>
                  <p className="text-xs text-[#5A645E]">
                    Qty {item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ''}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">
                  {formatPrice(item.price * item.quantity, currency)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-[#E7E2DA] pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5A645E]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPrice(order.subtotal, currency)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#1F4E3D]">
                <span>Discount</span>
                <span className="tabular-nums">-{formatPrice(order.discount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5A645E]">
              <span>Delivery</span>
              <span className="tabular-nums">{formatPrice(order.deliveryCharge, currency)}</span>
            </div>
            <div className="flex justify-between text-[#5A645E]">
              <span>Tax</span>
              <span className="tabular-nums">{formatPrice(order.tax, currency)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#18211C] pt-2 border-t border-[#F4F1EC]">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.total, currency)}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/account?tab=orders"
            className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
          >
            Track Order in Account
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 text-sm font-medium border border-[#E7E2DA] text-[#18211C] rounded-lg hover:bg-[#FAF9F7]"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
