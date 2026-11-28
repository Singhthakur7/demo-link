import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { currency, isWishlisted, toggleWishlist, addToCart, setQuickViewProduct, selectedZone } =
    useStore();
  const wishlisted = isWishlisted(product.id);

  const primaryTag = product.isBestseller
    ? 'Bestseller'
    : product.isNewArrival
      ? 'New Arrival'
      : product.discountPercent >= 15
        ? `${product.discountPercent}% Off`
        : null;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    addToCart({
      productId: product.id,
      slug: product.slug,
      title: product.title,
      image: product.images[0] || '',
      price: product.price,
      originalPrice: product.originalPrice || product.price,
      quantity: 1,
      variantLabel: product.variants?.[0]?.label,
      categorySlug: product.categorySlug,
      sameDayEligible: product.sameDayEligible,
      midnightEligible: product.midnightEligible,
    });
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E7E2DA] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-[#F4F1EC] overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ResilientImage
            src={product.images[0]}
            alt={product.title}
            width={640}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Subtle single editorial tag (never a pill cluster) */}
        {primaryTag && (
          <span className="absolute top-3 left-3 bg-white/92 backdrop-blur-xs text-[#18211C] text-[11px] font-medium tracking-wide px-2.5 py-1 rounded">
            {primaryTag}
          </span>
        )}

        {/* Wishlist & Quick view actions */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center bg-white/95 border border-[#E7E2DA] transition-colors ${
              wishlisted ? 'text-[#A63D55]' : 'text-[#5A645E] hover:text-[#A63D55]'
            }`}
          >
            <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setQuickViewProduct(product);
            }}
            aria-label={`Quick view ${product.title}`}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/95 border border-[#E7E2DA] text-[#5A645E] hover:text-[#1F4E3D] transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>

        {!product.inStock && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <span className="text-xs font-semibold tracking-wider uppercase text-[#18211C] bg-white px-3 py-1.5 border border-[#E7E2DA] rounded">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-1">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#5A645E] mb-1.5">
          <span className="truncate">{product.subcategoryName || product.categorySlug.replace(/-/g, ' ')}</span>
          <span className="inline-flex items-center gap-1 shrink-0 font-medium text-[#18211C] tabular-nums">
            <Star className="w-3.5 h-3.5 text-[#C88A2B] fill-[#C88A2B]" />
            {product.rating.toFixed(1)}
            <span className="text-[#5A645E] font-normal">({product.reviewCount})</span>
          </span>
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[15px] font-semibold text-[#18211C] leading-snug line-clamp-2 hover:text-[#1F4E3D] transition-colors mb-2"
        >
          {product.title}
        </Link>

        {/* Quiet delivery metadata line */}
        <p className="text-xs text-[#5A645E] mb-3">
          {product.sameDayEligible && selectedZone?.serviceable && selectedZone.sameDayEligible
            ? `Earliest: Today in ${selectedZone.city}`
            : product.sameDayEligible
              ? 'Same-day delivery available'
              : 'Scheduled doorstep delivery'}
          {product.personalisable ? ' · Personalisable' : ''}
        </p>

        <div className="mt-auto pt-3 border-t border-[#F4F1EC] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-[15px] font-semibold text-[#18211C] tabular-nums">
              {formatPrice(product.price, currency)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-[#5A645E] line-through tabular-nums">
                {formatPrice(product.originalPrice, currency)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!product.inStock}
            onClick={handleQuickAdd}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:bg-[#E7E2DA] disabled:text-[#5A645E] transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
