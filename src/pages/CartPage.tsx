import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { formatPrice } from '../utils/format';

export function CartPage() {
  const navigate = useNavigate();
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    appliedCoupon,
    coupons,
    applyCoupon,
    removeCoupon,
    updateCartQuantity,
    removeFromCart,
    currency,
    selectedZone,
    settings,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const deliveryFee =
    appliedCoupon?.type === 'free_delivery'
      ? 0
      : cartSubtotal >= (selectedZone?.freeDeliveryAbove || settings.freeDeliveryThreshold)
        ? 0
        : selectedZone?.deliveryFee ?? settings.defaultDeliveryFee;

  const taxableBase = Math.max(0, cartSubtotal - cartDiscount);
  const tax = Math.round((taxableBase * settings.taxRatePercent) / 100);
  const grandTotal = taxableBase + deliveryFee + tax;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
  };

  return (
    <div className="bg-white min-h-[70vh] py-10">
      <SeoHead title="Shopping Bag" description="Review your curated gifts, apply coupons, and schedule delivery." />

      <div className="max-w-[1200px] mx-auto px-4 lg:px-6">
        <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C] mb-8">
          Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
        </h1>

        {cart.length === 0 ? (
          <div className="py-16 text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-2xl space-y-4">
            <ShoppingBag className="w-12 h-12 text-[#5A645E]/50 mx-auto" strokeWidth={1.5} />
            <h2 className="font-display text-2xl font-semibold text-[#18211C]">Your gifting bag is empty</h2>
            <p className="text-sm text-[#5A645E]">Add flowers, artisanal cakes, plants, or keepsake hampers to begin.</p>
            <Link
              to="/category/all"
              className="inline-block px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
            >
              Browse Gifts
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 divide-y divide-[#E7E2DA] border border-[#E7E2DA] rounded-xl bg-white">
              {cart.map((item) => (
                <div key={item.key} className="p-5 flex flex-col sm:flex-row gap-4">
                  <Link
                    to={`/product/${item.slug}`}
                    className="w-28 h-24 rounded-lg overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] shrink-0"
                  >
                    <ResilientImage src={item.image} alt={item.title} width={280} />
                  </Link>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        className="text-base font-semibold text-[#18211C] hover:text-[#1F4E3D]"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label="Remove item"
                        className="text-[#5A645E] hover:text-[#A63D55] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {item.variantLabel && <p className="text-xs text-[#5A645E]">Option: {item.variantLabel}</p>}
                    {item.personalisationText && (
                      <p className="text-xs text-[#1F4E3D]">Personalisation: {item.personalisationText}</p>
                    )}
                    {item.giftMessage && (
                      <p className="text-xs text-[#5A645E]">Card Note: &ldquo;{item.giftMessage}&rdquo;</p>
                    )}
                    {item.personalisationPhotoUrl && (
                      <p className="text-xs text-[#1F4E3D]">Custom photo uploaded</p>
                    )}

                    <div className="pt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E7E2DA] rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-[#FAF9F7]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-[#FAF9F7]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-base font-semibold text-[#18211C] tabular-nums">
                        {formatPrice(item.price * item.quantity, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary & Coupons */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="p-5 bg-[#FAF9F7] border border-[#E7E2DA] rounded-xl space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#18211C]">Order Summary</h2>

                {/* Coupon Form */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter coupon code"
                      className="flex-1 px-3 py-2 text-xs uppercase bg-white border border-[#E7E2DA] rounded-lg font-mono-tabular focus:border-[#1F4E3D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-[#18211C] text-white rounded-lg hover:bg-[#1F4E3D]"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <div className="flex items-center justify-between text-xs bg-[#EFF5F2] text-[#1F4E3D] px-3 py-2 rounded-lg">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Tag className="w-3.5 h-3.5" />
                        {appliedCoupon.code} applied
                      </span>
                      <button type="button" onClick={removeCoupon} aria-label="Remove coupon">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {couponFeedback && !appliedCoupon && (
                    <p className={`text-xs ${couponFeedback.ok ? 'text-[#1F4E3D]' : 'text-[#A63D55]'}`}>
                      {couponFeedback.text}
                    </p>
                  )}
                </form>

                {/* Available Active Coupons */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[#5A645E]">Available Offers</p>
                  <div className="flex flex-wrap gap-1.5">
                    {coupons
                      .filter((c) => c.active)
                      .slice(0, 4)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            const res = applyCoupon(c.code);
                            setCouponFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="px-2.5 py-1 text-[11px] font-mono-tabular bg-white border border-[#E7E2DA] rounded text-[#18211C] hover:border-[#1F4E3D]"
                        >
                          {c.code}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="border-t border-[#E7E2DA] pt-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5A645E]">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#18211C]">{formatPrice(cartSubtotal, currency)}</span>
                  </div>
                  {cartDiscount > 0 && (
                    <div className="flex justify-between text-[#1F4E3D]">
                      <span>Coupon Discount</span>
                      <span className="tabular-nums">-{formatPrice(cartDiscount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5A645E]">
                    <span>Estimated Delivery</span>
                    <span className="tabular-nums text-[#18211C]">
                      {deliveryFee === 0 ? 'Complimentary' : formatPrice(deliveryFee, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5A645E]">
                    <span>GST ({settings.taxRatePercent}%)</span>
                    <span className="tabular-nums text-[#18211C]">{formatPrice(tax, currency)}</span>
                  </div>
                  <div className="border-t border-[#E7E2DA] pt-3 flex justify-between text-base font-semibold text-[#18211C]">
                    <span>Grand Total</span>
                    <span className="tabular-nums">{formatPrice(grandTotal, currency)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/checkout')}
                  className="w-full py-3 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] transition-colors"
                >
                  Proceed to Checkout
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
