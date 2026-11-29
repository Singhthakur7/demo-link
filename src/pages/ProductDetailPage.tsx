import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
  ZoomIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ResilientImage } from '../components/ResilientImage';
import { ProductCard } from '../components/ProductCard';
import { CloudinaryUpload } from '../components/CloudinaryUpload';
import { SeoHead } from '../components/SeoHead';
import { submitCustomerReview } from '../services/storefrontService';
import { formatPrice, formatTimestamp } from '../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    products,
    loadingCatalog,
    approvedReviews,
    deliveryZones,
    selectedPincode,
    setSelectedPincode,
    currency,
    addToCart,
    isWishlisted,
    toggleWishlist,
    showToast,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [pincodeInput, setPincodeInput] = useState(selectedPincode);
  const [giftMessage, setGiftMessage] = useState('');
  const [recipientName, setRecipientName] = useState('');

  // Touch swipe tracking for gallery
  const touchStartXRef = useRef<number | null>(null);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setQuantity(1);
  }, [slug]);

  useEffect(() => {
    setPincodeInput(selectedPincode);
  }, [selectedPincode]);

  const zone = useMemo(
    () => (pincodeInput.trim() ? deliveryZones.find((z) => z.pincode === pincodeInput.trim()) || null : null),
    [deliveryZones, pincodeInput]
  );

  const productReviews = useMemo(
    () => (product ? approvedReviews.filter((r) => r.productId === product.id) : []),
    [approvedReviews, product]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    const sameCat = [];
    for (let i = 0; i < products.length; i++) {
      const p = products[i];
      if (p.id !== product.id && p.categorySlug === product.categorySlug) {
        sameCat.push(p);
        if (sameCat.length >= 4) break;
      }
    }
    return sameCat;
  }, [products, product]);

  const images = product?.images ?? [];

  const goPrevImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const goNextImage = () => {
    if (images.length <= 1) return;
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goPrevImage();
      else goNextImage();
    }
  };

  if (loadingCatalog) {
    return (
      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-2xl bg-[#F4F1EC] animate-pulse" />
          <div className="flex gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="w-20 h-20 rounded-lg bg-[#F4F1EC] animate-pulse" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-6 space-y-4">
          <div className="h-4 w-32 bg-[#F4F1EC] rounded animate-pulse" />
          <div className="h-10 w-3/4 bg-[#F4F1EC] rounded animate-pulse" />
          <div className="h-8 w-44 bg-[#F4F1EC] rounded animate-pulse" />
          <div className="h-24 w-full bg-[#F4F1EC] rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#18211C]">Product Not Found</h1>
        <p className="text-sm text-[#5A645E]">
          This item could not be found in the current catalog.
        </p>
        <Link
          to="/category/all"
          className="inline-block px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg"
        >
          Explore All Products
        </Link>
      </div>
    );
  }

  const unitPrice = product.price;
  const unitOriginal = product.originalPrice > product.price ? product.originalPrice : product.price;
  const hasDiscount = unitOriginal > unitPrice;
  const discountPct = hasDiscount
    ? Math.round(((unitOriginal - unitPrice) / unitOriginal) * 100)
    : 0;
  const wishlisted = isWishlisted(product.id);

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pincodeInput.trim();
    if (!trimmed) return;
    setSelectedPincode(trimmed);
    if (deliveryZones.length === 0) {
      showToast(`Delivery PIN ${trimmed} saved for checkout.`);
    } else if (zone?.serviceable) {
      showToast(`Deliverable to ${zone.city} (${zone.pincode})`);
    } else {
      showToast('This PIN code is not in the configured delivery zone list yet.', 'info');
    }
  };

  const buildCartPayload = () => ({
    productId: product.id,
    slug: product.slug,
    title: product.title,
    image: product.images[0] || '',
    price: unitPrice,
    originalPrice: unitOriginal,
    quantity,
    categorySlug: product.categorySlug,
    sameDayEligible: product.sameDayEligible,
    midnightEligible: product.midnightEligible,
    giftMessage: giftMessage.trim() || undefined,
    recipientName: recipientName.trim() || undefined,
  });

  const handleAddToCart = () => {
    if (!product.inStock) return;
    addToCart(buildCartPayload());
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;
    addToCart(buildCartPayload());
    navigate('/checkout');
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl).catch(() => {});
      showToast('Product link copied to clipboard', 'info');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to write a review.', 'info');
      navigate('/login');
      return;
    }
    if (!user.emailVerified) {
      showToast('Please verify your email before submitting a review.', 'error');
      return;
    }
    if (reviewText.trim().length < 5) {
      showToast('Please write at least 5 characters.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitCustomerReview({
        productId: product.id,
        productTitle: product.title,
        userId: user.uid,
        userName: user.displayName || user.email?.split('@')[0] || 'Customer',
        rating: reviewRating,
        text: reviewText,
        imageUrl: reviewImages[0],
      });
      setReviewText('');
      setReviewImages([]);
      showToast('Thank you! Your review has been submitted for moderation.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    category: product.categoryName,
    description: product.description || product.shortDescription,
    image: product.images,
    offers: {
      '@type': 'Offer',
      price: unitPrice,
      priceCurrency: 'INR',
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <div className="bg-white">
      <SeoHead
        title={product.title}
        description={product.shortDescription || product.description}
        image={product.images[0]}
        jsonLd={productSchema}
      />

      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#5A645E] flex items-center gap-2 mb-6 flex-wrap">
          <Link to="/" className="hover:text-[#1F4E3D]">Home</Link>
          <span>/</span>
          <Link to={`/category/${product.categorySlug}`} className="hover:text-[#1F4E3D]">
            {product.categoryName || 'Decorations'}
          </Link>
          <span>/</span>
          <span className="text-[#18211C] truncate max-w-xs">{product.title}</span>
        </nav>

        {/* Gallery + Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Clickable & Swipeable Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-3">
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] group select-none"
            >
              <div
                onClick={() => setZoomOpen(true)}
                className="w-full h-full cursor-zoom-in"
              >
                <ResilientImage
                  src={images[activeImageIdx] || images[0]}
                  alt={product.title}
                  width={1080}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrevImage}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#18211C] border border-[#E7E2DA] flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goNextImage}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 text-[#18211C] border border-[#E7E2DA] flex items-center justify-center hover:bg-white transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-3 left-3 bg-black/65 text-white text-xs px-2.5 py-1 rounded-md tabular-nums">
                    {activeImageIdx + 1} / {images.length}
                  </span>
                </>
              )}

              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/90 text-[#18211C] text-xs px-3 py-1.5 rounded-lg border border-[#E7E2DA] hover:bg-white"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                Zoom
              </button>
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                      idx === activeImageIdx ? 'border-[#1F4E3D]' : 'border-[#E7E2DA] hover:border-[#1F4E3D]/50'
                    }`}
                  >
                    <ResilientImage src={img} alt={`${product.title} view ${idx + 1}`} width={200} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase Module */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2.5 border-b border-[#F4F1EC] pb-5">
              <div className="flex items-center justify-between gap-2 text-xs text-[#5A645E]">
                <Link
                  to={`/category/${product.categorySlug}`}
                  className="font-medium text-[#1F4E3D] hover:underline"
                >
                  {product.categoryName || 'Decorations'}
                </Link>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="inline-flex items-center gap-1 hover:text-[#1F4E3D]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18211C] leading-tight">
                {product.title}
              </h1>

              <div className="flex items-baseline gap-3 pt-1 flex-wrap">
                <span className="text-2xl sm:text-3xl font-semibold text-[#18211C] tabular-nums">
                  {formatPrice(unitPrice, currency)}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base text-[#5A645E] line-through tabular-nums">
                      {formatPrice(unitOriginal, currency)}
                    </span>
                    <span className="text-xs font-semibold bg-[#FBF1F3] text-[#A63D55] px-2.5 py-1 rounded">
                      {discountPct}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#5A645E]">
                Inclusive of all taxes · {product.inStock ? 'Available for booking & delivery' : 'Currently unavailable'}
              </p>
            </div>

            {/* Delivery PIN Code Check */}
            <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#18211C]">
                <MapPin className="w-4 h-4 text-[#1F4E3D]" />
                Delivery PIN Code
              </div>

              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  value={pincodeInput}
                  onChange={(e) => setPincodeInput(e.target.value)}
                  placeholder="Enter 6-digit PIN code"
                  maxLength={10}
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg font-mono-tabular focus:border-[#1F4E3D] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
                >
                  Apply PIN
                </button>
              </form>

              {zone && zone.serviceable && (
                <p className="text-xs text-[#1F4E3D] flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Serviceable in {zone.city}, {zone.state} · Delivery fee{' '}
                  {formatPrice(zone.deliveryFee, currency)}
                </p>
              )}
            </div>

            {/* Optional Recipient & Message Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Recipient Name (Optional)</label>
                <input
                  type="text"
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Recipient's name"
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Special Note / Message (Optional)</label>
                <input
                  type="text"
                  maxLength={180}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Add a message or request..."
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>
            </div>

            {/* Quantity & Primary Purchase CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center border border-[#E7E2DA] rounded-lg h-11">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3 h-full text-[#18211C] hover:bg-[#FAF9F7]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="px-3 h-full text-[#18211C] hover:bg-[#FAF9F7]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAddToCart}
                className="flex-1 min-w-[140px] h-11 inline-flex items-center justify-center gap-2 px-5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-50 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Bag
              </button>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleBuyNow}
                className="flex-1 min-w-[130px] h-11 px-5 text-sm font-medium border border-[#18211C] text-[#18211C] rounded-lg hover:bg-[#18211C] hover:text-white disabled:opacity-50 transition-colors"
              >
                Buy Now
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`h-11 w-11 flex items-center justify-center border rounded-lg transition-colors ${
                  wishlisted
                    ? 'border-[#A63D55] bg-[#FBF1F3] text-[#A63D55]'
                    : 'border-[#E7E2DA] text-[#5A645E] hover:text-[#A63D55]'
                }`}
              >
                <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* What's Included (inclusions) & Product Details (description) */}
            <div className="space-y-6 pt-5 border-t border-[#F4F1EC]">
              {product.inclusions.length > 0 && (
                <div className="space-y-3 p-5 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA]">
                  <h2 className="text-sm font-semibold text-[#18211C] font-sans">
                    What&apos;s Included
                  </h2>
                  <ul className="space-y-2 text-sm text-[#3B443F]">
                    {product.inclusions.map((inc, idx) => (
                      <li key={`${inc}-${idx}`} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {product.description && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#18211C] font-sans">Product Details</h2>
                  <p className="text-sm text-[#5A645E] leading-relaxed whitespace-pre-line">
                    {product.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Related Products (Same Category from /all_products.json) */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E7E2DA]">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-display text-3xl font-semibold text-[#18211C]">
                More in {product.categoryName}
              </h2>
              <Link
                to={`/category/${product.categorySlug}`}
                className="text-sm font-medium text-[#1F4E3D] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Customer Reviews & Submission */}
        <section className="mt-16 pt-12 border-t border-[#E7E2DA] grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-3xl font-semibold text-[#18211C]">
              Customer Reviews ({productReviews.length})
            </h2>
            {productReviews.length === 0 ? (
              <p className="text-sm text-[#5A645E]">
                Be the first to share your thoughts on this product.
              </p>
            ) : (
              <div className="space-y-4">
                {productReviews.map((rev) => (
                  <div key={rev.id} className="p-5 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#C88A2B]">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-[#5A645E]">{formatTimestamp(rev.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[#18211C] leading-relaxed">{rev.text}</p>
                    {rev.imageUrl && (
                      <div className="w-24 h-24 rounded-lg overflow-hidden border border-[#E7E2DA]">
                        <ResilientImage src={rev.imageUrl} alt="Customer review photo" width={200} />
                      </div>
                    )}
                    <p className="text-xs text-[#5A645E]">
                      <strong className="text-[#18211C]">{rev.userName}</strong>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 ml-2 text-[#1F4E3D]">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verified Purchase
                        </span>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="p-6 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] space-y-4">
              <h3 className="font-display text-2xl font-semibold text-[#18211C]">Write a Review</h3>
              <p className="text-xs text-[#5A645E]">
                Reviews are published after moderation.
              </p>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating ? 'text-[#C88A2B] fill-[#C88A2B]' : 'text-[#D5CEC3]'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={1000}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your experience with this product..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
              />

              <CloudinaryUpload
                value={reviewImages}
                onChange={setReviewImages}
                folder="petal-and-crumb/reviews"
                label="Attach photo (optional)"
              />

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : user ? 'Submit Review' : 'Sign In to Review'}
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Image Lightbox Modal with Prev/Next */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrevImage();
                }}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNextImage();
                }}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full max-h-[90vh] overflow-hidden rounded-xl bg-white"
          >
            <ResilientImage
              src={images[activeImageIdx] || images[0]}
              alt={product.title}
              width={1400}
              className="w-full h-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
