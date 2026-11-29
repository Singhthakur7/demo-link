import { Link } from 'react-router-dom';
import { Check, Heart, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { ResilientImage } from './ResilientImage';

export function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    currency,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useStore();

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const wishlisted = isWishlisted(product.id);
  const hasDiscount = product.originalPrice > product.price && product.discountPercent > 0;

  const handleAdd = () => {
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] || '',
      price: product.price,
      originalPrice: product.originalPrice || product.price,
      quantity: 1,
      categorySlug: product.categorySlug,
      sameDayEligible: product.sameDayEligible,
      midnightEligible: product.midnightEligible,
    });
    setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={() => setQuickViewProduct(null)} />
      <div className="relative bg-white border border-[#E7E2DA] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl z-10 grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-3 right-3 z-20 p-2 bg-white/95 rounded-full border border-[#E7E2DA] text-[#18211C] hover:bg-[#FAF9F7]"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] md:aspect-auto bg-[#F4F1EC]">
          <ResilientImage src={product.images[0]} alt={product.title} />
        </div>

        <div className="p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#1F4E3D]">{product.categoryName || 'Decorations'}</p>

            <h2 className="font-display text-2xl font-semibold text-[#18211C] leading-snug">
              {product.title}
            </h2>

            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-xl font-semibold text-[#18211C] tabular-nums">
                {formatPrice(product.price, currency)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-sm text-[#5A645E] line-through tabular-nums">
                    {formatPrice(product.originalPrice, currency)}
                  </span>
                  <span className="text-xs font-semibold text-[#A63D55]">
                    {product.discountPercent}% OFF
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <p className="text-sm text-[#5A645E] leading-relaxed line-clamp-3">{product.description}</p>
            )}

            {product.inclusions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-semibold text-[#18211C]">What&apos;s Included</p>
                <ul className="space-y-1 text-xs text-[#5A645E]">
                  {product.inclusions.slice(0, 4).map((inc, idx) => (
                    <li key={`${inc}-${idx}`} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1F4E3D] shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{inc}</span>
                    </li>
                  ))}
                  {product.inclusions.length > 4 && (
                    <li className="text-[11px] text-[#1F4E3D] font-medium pl-5">
                      +{product.inclusions.length - 4} more inclusions
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#F4F1EC]">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAdd}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                {product.inStock ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`px-3.5 py-2.5 border rounded-lg ${
                  wishlisted
                    ? 'border-[#A63D55] text-[#A63D55] bg-[#FBF1F3]'
                    : 'border-[#E7E2DA] text-[#5A645E] hover:text-[#A63D55]'
                }`}
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>
            <Link
              to={`/product/${product.slug}`}
              onClick={() => setQuickViewProduct(null)}
              className="block text-center text-xs font-medium text-[#1F4E3D] hover:underline py-1"
            >
              View Full Product Details &amp; Gallery
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
