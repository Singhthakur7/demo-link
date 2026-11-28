import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { ResilientImage } from './ResilientImage';

export function CartDrawer() {
  const navigate = useNavigate();
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDiscount,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    currency,
    settings,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const remainingForFreeShipping = Math.max(0, settings.freeDeliveryThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col shadow-2xl z-10">
        <div className="px-5 py-4 border-b border-[#E7E2DA] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#18211C]">
              Your Gifting Bag ({cartCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag"
            className="p-2 text-[#5A645E] hover:text-[#18211C] rounded-lg hover:bg-[#FAF9F7]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery threshold indicator */}
        {cart.length > 0 && (
          <div className="px-5 py-3 bg-[#EFF5F2] border-b border-[#DCE8E1] text-xs text-[#1F4E3D]">
            {remainingForFreeShipping === 0 ? (
              <span>You have unlocked complimentary standard delivery.</span>
            ) : (
              <span>
                Add <strong>{formatPrice(remainingForFreeShipping, currency)}</strong> more for complimentary standard delivery.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#F4F1EC]">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <ShoppingBag className="w-10 h-10 text-[#5A645E]/50 mx-auto" strokeWidth={1.5} />
              <div className="space-y-1">
                <p className="font-display text-2xl font-semibold text-[#18211C]">Your bag is empty</p>
                <p className="text-sm text-[#5A645E]">
                  Explore hand-tied bouquets, eggless cakes, and keepsake hampers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/category/flowers');
                }}
                className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Explore Bestsellers
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.key} className="py-4 flex gap-3.5">
                <Link
                  to={`/product/${item.slug}`}
                  onClick={() => setCartDrawerOpen(false)}
                  className="w-20 h-20 rounded-lg overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] shrink-0"
                >
                  <ResilientImage src={item.image} alt={item.title} width={200} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="text-sm font-medium text-[#18211C] line-clamp-2 hover:text-[#1F4E3D]"
                    >
                      {item.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.title}`}
                      className="text-[#5A645E] hover:text-[#A63D55] p-1 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.variantLabel && (
                    <p className="text-xs text-[#5A645E] mt-0.5">{item.variantLabel}</p>
                  )}
                  {item.personalisationText && (
                    <p className="text-xs text-[#1F4E3D] mt-0.5 truncate">
                      Personalisation: {item.personalisationText}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E7E2DA] rounded-md">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#18211C] hover:bg-[#FAF9F7]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#18211C] hover:bg-[#FAF9F7]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#18211C] tabular-nums">
                      {formatPrice(item.price * item.quantity, currency)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E7E2DA] bg-[#FAF9F7] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5A645E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#18211C]">
                  {formatPrice(cartSubtotal, currency)}
                </span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-[#1F4E3D]">
                  <span>Coupon Discount</span>
                  <span className="tabular-nums font-medium">-{formatPrice(cartDiscount, currency)}</span>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="py-2.5 text-sm font-medium border border-[#E7E2DA] bg-white text-[#18211C] rounded-lg hover:bg-[#FAF9F7]"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
