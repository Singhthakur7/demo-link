import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, X } from 'lucide-react';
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

  const [variantIdx, setVariantIdx] = useState(0);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const variant = product.variants?.[variantIdx];
  const computedPrice = Math.max(0, product.price + (variant?.priceDelta || 0));
  const wishlisted = isWishlisted(product.id);

  const handleAdd = () => {
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] || '',
      price: computedPrice,
      originalPrice: product.originalPrice + (variant?.priceDelta || 0),
      quantity: 1,
      variantLabel: variant?.label,
      categorySlug: product.categorySlug,
      sameDayEligible: product.sameDayEligible,
      midnightEligible: product.midnightEligible,
    });
    setQuickViewProduct(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={() => setQuickViewProduct(null)} />
      <div className="relative bg-white border border-[#E7E2DA] rounded-xl max-w-3xl w-full overflow-hidden shadow-2xl z-10 grid grid-cols-1 md:grid-cols-2">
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
            <div className="flex items-center gap-2 text-xs text-[#5A645E]">
              <span>{product.sku}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#18211C] font-medium">
                <Star className="w-3.5 h-3.5 text-[#C88A2B] fill-[#C88A2B]" />
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>

            <h2 className="font-display text-2xl font-semibold text-[#18211C] leading-snug">
              {product.title}
            </h2>

            <div className="flex items-baseline gap-2.5">
              <span className="text-xl font-semibold text-[#18211C] tabular-nums">
                {formatPrice(computedPrice, currency)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-sm text-[#5A645E] line-through tabular-nums">
                  {formatPrice(product.originalPrice + (variant?.priceDelta || 0), currency)}
                </span>
              )}
            </div>

            <p className="text-sm text-[#5A645E] leading-relaxed">{product.shortDescription}</p>

            {product.variants && product.variants.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-medium text-[#18211C]">Select Option</p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => setVariantIdx(idx)}
                      className={`px-3 py-1.5 text-xs border rounded-lg transition-colors ${
                        idx === variantIdx
                          ? 'border-[#1F4E3D] bg-[#EFF5F2] text-[#1F4E3D] font-medium'
                          : 'border-[#E7E2DA] text-[#18211C] hover:border-[#1F4E3D]/50'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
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
              View Full Product Details &amp; Delivery Slots
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
