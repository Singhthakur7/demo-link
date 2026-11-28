import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { formatPrice } from '../utils/format';

export function WishlistPage() {
  const { wishlistIds, products, toggleWishlist, addToCart, currency } = useStore();

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="bg-white min-h-[70vh] py-10">
      <SeoHead title="Saved Wishlist" description="Your saved flowers, cakes, and gift hampers." />

      <div className="max-w-[1280px] mx-auto px-4 lg:px-6">
        <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C] mb-8">
          Saved Wishlist ({savedProducts.length})
        </h1>

        {savedProducts.length === 0 ? (
          <div className="py-16 text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-2xl space-y-4">
            <Heart className="w-11 h-11 text-[#5A645E]/50 mx-auto" strokeWidth={1.5} />
            <h2 className="font-display text-2xl font-semibold text-[#18211C]">No saved items yet</h2>
            <p className="text-sm text-[#5A645E]">Tap the heart icon on any gift to bookmark it for upcoming celebrations.</p>
            <Link
              to="/category/all"
              className="inline-block px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg"
            >
              Discover Gifts
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {savedProducts.map((product) => (
              <div key={product.id} className="bg-white border border-[#E7E2DA] rounded-xl overflow-hidden flex flex-col">
                <Link to={`/product/${product.slug}`} className="aspect-[4/3] bg-[#F4F1EC] block">
                  <ResilientImage src={product.images[0]} alt={product.title} width={480} />
                </Link>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <Link
                      to={`/product/${product.slug}`}
                      className="text-sm font-semibold text-[#18211C] line-clamp-2 hover:text-[#1F4E3D]"
                    >
                      {product.title}
                    </Link>
                    <p className="text-sm font-semibold text-[#18211C] mt-1 tabular-nums">
                      {formatPrice(product.price, currency)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() => {
                        addToCart({
                          productId: product.id,
                          slug: product.slug,
                          title: product.title,
                          image: product.images[0] || '',
                          price: product.price,
                          originalPrice: product.originalPrice,
                          quantity: 1,
                          variantLabel: product.variants?.[0]?.label,
                          categorySlug: product.categorySlug,
                          sameDayEligible: product.sameDayEligible,
                          midnightEligible: product.midnightEligible,
                        });
                        toggleWishlist(product.id);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-50"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label="Remove from wishlist"
                      className="px-3 py-2 border border-[#E7E2DA] text-[#5A645E] hover:text-[#A63D55] rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
