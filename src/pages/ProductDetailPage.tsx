import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Heart,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  ZoomIn,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { submitCustomerReview } from '../services/storefrontService';
import { CloudinaryUpload } from '../components/CloudinaryUpload';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { formatPrice, formatTimestamp, getTodayIsoDate, getTomorrowIsoDate } from '../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    products,
    deliveryZones,
    approvedReviews,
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
  const [variantIdx, setVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [pincodeInput, setPincodeInput] = useState(selectedPincode);
  const [deliveryDate, setDeliveryDate] = useState(getTodayIsoDate());
  const [selectedSlot, setSelectedSlot] = useState('');
  const [personalisationText, setPersonalisationText] = useState('');
  const [personalisationPhotos, setPersonalisationPhotos] = useState<string[]>([]);
  const [giftMessage, setGiftMessage] = useState('');
  const [recipientName, setRecipientName] = useState('');

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewImages, setReviewImages] = useState<string[]>([]);
  const [submittingReview, setSubmittingReview] = useState(false);

  const zone = useMemo(
    () => deliveryZones.find((z) => z.pincode === pincodeInput.trim()) || null,
    [deliveryZones, pincodeInput]
  );

  const productReviews = useMemo(
    () => approvedReviews.filter((r) => r.productId === product?.id),
    [approvedReviews, product?.id]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.published && p.id !== product.id && p.categorySlug === product.categorySlug)
      .slice(0, 4);
  }, [products, product]);

  const frequentlyBought = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.published && p.id !== product.id && p.categorySlug !== product.categorySlug && p.isBestseller)
      .slice(0, 3);
  }, [products, product]);

  const availableSlots = useMemo(() => {
    if (!product || !zone || !zone.serviceable) return [];
    const base = zone.slots || [];
    if (!product.midnightEligible) {
      return base.filter((s) => !s.toLowerCase().includes('midnight'));
    }
    return base;
  }, [zone, product]);

  if (!product) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-semibold text-[#18211C]">Gift Not Found</h1>
        <p className="text-sm text-[#5A645E]">This item may have been moved or retired from our seasonal collection.</p>
        <Link
          to="/category/all"
          className="inline-block px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg"
        >
          Explore All Gifts
        </Link>
      </div>
    );
  }

  const activeVariant = product.variants?.[variantIdx];
  const unitPrice = Math.max(0, product.price + (activeVariant?.priceDelta || 0));
  const unitOriginal = Math.max(unitPrice, (product.originalPrice || product.price) + (activeVariant?.priceDelta || 0));
  const wishlisted = isWishlisted(product.id);

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedPincode(pincodeInput.trim());
    if (zone?.serviceable) {
      showToast(`Deliverable to ${zone.city} (${zone.pincode})`);
    } else {
      showToast('This PIN code is not configured as serviceable yet.', 'error');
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
    variantLabel: activeVariant?.label,
    categorySlug: product.categorySlug,
    sameDayEligible: product.sameDayEligible,
    midnightEligible: product.midnightEligible,
    personalisationText: personalisationText.trim() || undefined,
    personalisationPhotoUrl: personalisationPhotos[0] || undefined,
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
    sku: product.sku,
    description: product.shortDescription,
    image: product.images,
    offers: {
      '@type': 'Offer',
      price: unitPrice,
      priceCurrency: 'INR',
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: Math.max(1, product.reviewCount),
    },
  };

  return (
    <div className="bg-white">
      <SeoHead
        title={product.seoTitle || product.title}
        description={product.seoDescription || product.shortDescription}
        image={product.images[0]}
        jsonLd={productSchema}
      />

      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav className="text-xs text-[#5A645E] flex items-center gap-2 mb-6 flex-wrap">
          <Link to="/" className="hover:text-[#1F4E3D]">Home</Link>
          <span>/</span>
          <Link to={`/category/${product.categorySlug}`} className="hover:text-[#1F4E3D] capitalize">
            {product.categorySlug.replace(/-/g, ' ')}
          </Link>
          <span>/</span>
          <span className="text-[#18211C] truncate max-w-xs">{product.title}</span>
        </nav>

        {/* Contiguous Gallery + Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-3">
            <div
              onClick={() => setZoomOpen(true)}
              className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] cursor-zoom-in group"
            >
              <ResilientImage
                src={product.images[activeImageIdx] || product.images[0]}
                alt={product.title}
                width={1080}
                priority
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/90 text-[#18211C] text-xs px-3 py-1.5 rounded-lg border border-[#E7E2DA]">
                <ZoomIn className="w-3.5 h-3.5" />
                Zoom
              </span>
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                      idx === activeImageIdx ? 'border-[#1F4E3D]' : 'border-[#E7E2DA]'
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
                <span className="font-mono-tabular">SKU: {product.sku}</span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 text-[#18211C] font-medium">
                    <Star className="w-3.5 h-3.5 text-[#C88A2B] fill-[#C88A2B]" />
                    {product.rating.toFixed(1)} · {product.reviewCount} reviews
                  </span>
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
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18211C] leading-tight">
                {product.title}
              </h1>

              <p className="text-sm text-[#5A645E] leading-relaxed">{product.shortDescription}</p>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-2xl sm:text-3xl font-semibold text-[#18211C] tabular-nums">
                  {formatPrice(unitPrice, currency)}
                </span>
                {unitOriginal > unitPrice && (
                  <>
                    <span className="text-base text-[#5A645E] line-through tabular-nums">
                      {formatPrice(unitOriginal, currency)}
                    </span>
                    <span className="text-xs font-semibold text-[#A63D55]">
                      Save {Math.round(((unitOriginal - unitPrice) / unitOriginal) * 100)}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#5A645E]">
                Inclusive of freshness packaging · {product.inStock ? `In stock (${product.stock} available)` : 'Currently unavailable'}
              </p>
            </div>

            {/* Variants / Sizes */}
            {product.variants && product.variants.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-[#18211C]">Choose Size / Variant</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => setVariantIdx(idx)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        idx === variantIdx
                          ? 'border-[#1F4E3D] bg-[#EFF5F2] text-[#1F4E3D]'
                          : 'border-[#E7E2DA] bg-white text-[#18211C] hover:border-[#1F4E3D]/50'
                      }`}
                    >
                      <p className="text-xs font-semibold">{v.label}</p>
                      <p className="text-xs text-[#5A645E] mt-0.5 tabular-nums">
                        {formatPrice(Math.max(0, product.price + v.priceDelta), currency)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery PIN Checker & Slot Preview */}
            <div className="p-4 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#18211C]">
                <MapPin className="w-4 h-4 text-[#1F4E3D]" />
                Check Delivery Eligibility &amp; Schedule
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
                  Check PIN
                </button>
              </form>

              {zone && zone.serviceable ? (
                <div className="space-y-3">
                  <p className="text-xs text-[#1F4E3D] flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Serviceable in {zone.city}, {zone.state} · Delivery fee{' '}
                    {formatPrice(zone.deliveryFee, currency)} (Free above{' '}
                    {formatPrice(zone.freeDeliveryAbove || 1499, currency)})
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#5A645E] mb-1">Preferred Delivery Date</label>
                      <input
                        type="date"
                        min={product.sameDayEligible && zone.sameDayEligible ? getTodayIsoDate() : getTomorrowIsoDate()}
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#E7E2DA] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#5A645E] mb-1">Time Slot</label>
                      <select
                        value={selectedSlot || availableSlots[0] || ''}
                        onChange={(e) => setSelectedSlot(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-white border border-[#E7E2DA] rounded-lg"
                      >
                        {availableSlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#A63D55] flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  PIN code {pincodeInput} is not configured yet. Try 110001 (Delhi), 400001 (Mumbai), or 560001 (Bengaluru).
                </p>
              )}
            </div>

            {/* Personalisation & Gift Message */}
            <div className="space-y-3.5 border-t border-[#F4F1EC] pt-4">
              {product.personalisable && (
                <div>
                  <label className="block text-xs font-semibold text-[#18211C] mb-1">
                    Personalisation Text / Cake Inscription / Monogram (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={personalisationText}
                    onChange={(e) => setPersonalisationText(e.target.value)}
                    placeholder="e.g. Happy Birthday Aarav! or Initials: A.S."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                  />
                </div>
              )}

              {product.requiresPhotoUpload && (
                <CloudinaryUpload
                  value={personalisationPhotos}
                  onChange={setPersonalisationPhotos}
                  folder="petal-and-crumb/personalisation"
                  label="Upload Custom Photo for Printing"
                  helperText="High-resolution JPG or PNG recommended for crisp printing."
                />
              )}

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
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Complimentary Gift Card Note</label>
                  <input
                    type="text"
                    maxLength={180}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Write a heartfelt message..."
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Quantity & Primary Purchase CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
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

            {/* Highlights & Description */}
            <div className="space-y-5 pt-4 border-t border-[#F4F1EC]">
              {product.highlights && product.highlights.length > 0 && (
                <div className="space-y-2">
                  <h2 className="text-sm font-semibold text-[#18211C] font-sans">Atelier Highlights</h2>
                  <ul className="space-y-1.5 text-sm text-[#5A645E]">
                    {product.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-[#18211C] font-sans">About This Gift</h2>
                <p className="text-sm text-[#5A645E] leading-relaxed">{product.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] text-xs">
                <div>
                  <span className="text-[#5A645E] block">Category</span>
                  <span className="font-medium text-[#18211C] capitalize">{product.categorySlug.replace(/-/g, ' ')}</span>
                </div>
                <div>
                  <span className="text-[#5A645E] block">Approx. Weight / Size</span>
                  <span className="font-medium text-[#18211C]">{activeVariant?.weight || product.weight || 'Standard'}</span>
                </div>
                <div>
                  <span className="text-[#5A645E] block">Same-Day Eligible</span>
                  <span className="font-medium text-[#18211C]">{product.sameDayEligible ? 'Yes' : 'Scheduled Only'}</span>
                </div>
                <div>
                  <span className="text-[#5A645E] block">Midnight Delivery</span>
                  <span className="font-medium text-[#18211C]">{product.midnightEligible ? 'Available' : 'Daytime Slots'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {frequentlyBought.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E7E2DA]">
            <h2 className="font-display text-3xl font-semibold text-[#18211C] mb-6">
              Frequently Paired Together
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {frequentlyBought.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#E7E2DA]">
            <h2 className="font-display text-3xl font-semibold text-[#18211C] mb-6">
              Similar Gifts You May Love
            </h2>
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
                Be the first to share your thoughts on this creation.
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
                Reviews are published after moderation. Verified purchase tags are assigned solely after order verification.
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
                placeholder="Share how the gift looked, tasted, or arrived..."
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

      {/* Image Lightbox Modal */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div className="max-w-4xl w-full max-h-[90vh] overflow-hidden rounded-xl bg-white">
            <ResilientImage
              src={product.images[activeImageIdx] || product.images[0]}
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
