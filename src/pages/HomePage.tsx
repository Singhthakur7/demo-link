import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Star,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { subscribeNewsletter } from '../services/storefrontService';
import { formatPrice } from '../utils/format';

const PAGE_SIZE = 24;

function HomeLoadingSkeleton() {
  return (
    <div className="bg-white">
      <section className="bg-[#FAF9F7] border-b border-[#E7E2DA]">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
          <div className="rounded-2xl bg-[#EAE4DA] animate-pulse min-h-[380px] md:min-h-[460px]" />
        </div>
      </section>
      <section className="max-w-[1360px] mx-auto px-4 lg:px-6 py-12 space-y-6">
        <div className="h-8 w-56 bg-[#F4F1EC] rounded animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5">
              <div className="aspect-square rounded-xl bg-[#F4F1EC] animate-pulse" />
              <div className="h-4 w-3/4 mx-auto bg-[#F4F1EC] rounded animate-pulse" />
            </div>
          ))}
        </div>
      </section>
      <section className="max-w-[1360px] mx-auto px-4 lg:px-6 py-12 space-y-6">
        <div className="h-8 w-64 bg-[#F4F1EC] rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="rounded-xl border border-[#E7E2DA] overflow-hidden">
              <div className="aspect-[4/3] bg-[#F4F1EC] animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-1/3 bg-[#F4F1EC] rounded animate-pulse" />
                <div className="h-4 w-5/6 bg-[#F4F1EC] rounded animate-pulse" />
                <div className="h-5 w-1/2 bg-[#F4F1EC] rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export function HomePage() {
  const {
    products,
    categories,
    loadingCatalog,
    catalogError,
    reloadCatalog,
    approvedReviews,
    faqs,
    currency,
    settings,
    showToast,
  } = useStore();

  const [activeSlide, setActiveSlide] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const [catalogVisible, setCatalogVisible] = useState(PAGE_SIZE);

  // Hero featured items strictly from /all_products.json (distinct categories with images)
  const heroItems = useMemo(() => {
    const picked = [];
    const seenCats = new Set<string>();
    for (const p of products) {
      if (p.images.length > 0 && !seenCats.has(p.categorySlug)) {
        seenCats.add(p.categorySlug);
        picked.push(p);
        if (picked.length >= 5) break;
      }
    }
    if (picked.length < 5) {
      for (const p of products) {
        if (p.images.length > 0 && !picked.includes(p)) {
          picked.push(p);
          if (picked.length >= 5) break;
        }
      }
    }
    return picked;
  }, [products]);

  useEffect(() => {
    if (heroItems.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroItems.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroItems.length]);

  // Best Sellers strictly from /all_products.json
  const bestSellers = useMemo(() => {
    return products
      .filter((p) => p.images.length > 0)
      .slice(0, 8);
  }, [products]);

  // Trending Deals (items with mrp > price sorted by discount %)
  const trendingDeals = useMemo(() => {
    return [...products]
      .filter((p) => p.originalPrice > p.price && p.discountPercent > 0)
      .sort((a, b) => b.discountPercent - a.discountPercent)
      .slice(0, 8);
  }, [products]);

  // Top 4 dynamic category showcases strictly from /all_products.json
  const categoryShowcases = useMemo(() => {
    return categories.slice(0, 4).map((cat) => ({
      category: cat,
      items: products.filter((p) => p.categorySlug === cat.slug).slice(0, 4),
    }));
  }, [categories, products]);

  const enabledFaqs = useMemo(
    () => faqs.filter((f) => f.enabled).sort((a, b) => a.order - b.order),
    [faqs]
  );

  const faqSchema = useMemo(
    () =>
      enabledFaqs.length > 0
        ? {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: enabledFaqs.map((f) => ({
              '@type': 'Question',
              name: f.question,
              acceptedAnswer: { '@type': 'Answer', text: f.answer },
            })),
          }
        : undefined,
    [enabledFaqs]
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterEmail('');
      showToast('Subscribed! Thank you for joining our updates.');
    } catch {
      showToast('Could not subscribe right now.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  if (loadingCatalog) {
    return <HomeLoadingSkeleton />;
  }

  if (catalogError || products.length === 0) {
    return (
      <div className="bg-white min-h-[70vh] flex items-center justify-center px-4 py-20">
        <SeoHead title={settings.seoDefaultTitle} description={settings.seoDefaultDescription} />
        <div className="max-w-lg w-full text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-2xl p-8 space-y-4">
          <AlertCircle className="w-10 h-10 text-[#A63D55] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">
            Catalog Unavailable
          </h1>
          <p className="text-sm text-[#5A645E] leading-relaxed">
            {catalogError || 'No products were found in /all_products.json yet.'}
          </p>
          <button
            type="button"
            onClick={() => void reloadCatalog()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
          >
            <RefreshCw className="w-4 h-4" />
            Retry Loading Catalog
          </button>
        </div>
      </div>
    );
  }

  const currentHero = heroItems[activeSlide % Math.max(1, heroItems.length)] || heroItems[0];

  return (
    <div className="bg-white">
      <SeoHead
        title={settings.seoDefaultTitle}
        description={settings.seoDefaultDescription}
        image={currentHero?.images[0]}
        jsonLd={faqSchema}
      />

      {/* Hero Featured Product Slider (Strictly from /all_products.json) */}
      {currentHero && (
        <section className="relative bg-[#FAF9F7] border-b border-[#E7E2DA]">
          <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
            <div className="relative rounded-2xl overflow-hidden border border-[#E7E2DA] bg-[#18211C] min-h-[380px] md:min-h-[460px] lg:min-h-[520px] flex items-end">
              <ResilientImage
                src={currentHero.images[0]}
                alt={currentHero.title}
                width={1440}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />

              <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-3.5 text-white">
                  <p className="text-xs font-medium tracking-wider uppercase text-white/85">
                    Featured · {currentHero.categoryName}
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-semibold leading-[1.08] tracking-tight text-white">
                    {currentHero.title}
                  </h1>
                  {currentHero.shortDescription && (
                    <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl line-clamp-2">
                      {currentHero.shortDescription}
                    </p>
                  )}
                  <div className="flex items-baseline gap-3 text-white pt-1">
                    <span className="text-xl sm:text-2xl font-semibold tabular-nums">
                      {formatPrice(currentHero.price, currency)}
                    </span>
                    {currentHero.originalPrice > currentHero.price && (
                      <>
                        <span className="text-sm text-white/70 line-through tabular-nums">
                          {formatPrice(currentHero.originalPrice, currency)}
                        </span>
                        <span className="text-xs font-semibold bg-[#A63D55] text-white px-2 py-0.5 rounded">
                          {currentHero.discountPercent}% OFF
                        </span>
                      </>
                    )}
                  </div>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <Link
                      to={`/product/${currentHero.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-white text-[#18211C] rounded-lg hover:bg-[#FAF9F7] transition-colors"
                    >
                      View Product
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link
                      to={`/category/${currentHero.categorySlug}`}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium border border-white/40 text-white rounded-lg hover:bg-white/10 transition-colors"
                    >
                      Shop {currentHero.categoryName}
                    </Link>
                  </div>
                </div>

                {heroItems.length > 1 && (
                  <div className="flex items-center gap-2 self-start lg:self-end">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + heroItems.length) % heroItems.length)
                      }
                      aria-label="Previous featured item"
                      className="w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % heroItems.length)}
                      aria-label="Next featured item"
                      className="w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {heroItems.length > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                {heroItems.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Show featured product ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === activeSlide ? 'w-8 bg-[#1F4E3D]' : 'w-2 bg-[#D5CEC3]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Shop by Category (Dynamically Generated Strictly from /all_products.json) */}
      {categories.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-4 lg:px-6 py-12 lg:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                Shop by Category
              </h2>
              <p className="text-sm text-[#5A645E] mt-1">
                {categories.length} categories · {products.length.toLocaleString('en-IN')} live products
              </p>
            </div>
            <Link
              to="/category/all"
              className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              View all products
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {categories.slice(0, 12).map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="group flex flex-col items-center text-center gap-2.5 p-2 rounded-xl hover:bg-[#FAF9F7] transition-colors"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden border border-[#E7E2DA] bg-[#FAF9F7]">
                  <ResilientImage
                    src={cat.image}
                    alt={cat.name}
                    width={360}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div>
                  <span className="block text-sm font-medium text-[#18211C] group-hover:text-[#1F4E3D] transition-colors line-clamp-1">
                    {cat.name}
                  </span>
                  <span className="text-xs text-[#5A645E] tabular-nums">
                    {(cat.productCount || 0).toLocaleString('en-IN')} items
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12 lg:py-16">
          <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                  Best Sellers
                </h2>
                <p className="text-sm text-[#5A645E] mt-1">
                  Popular picks directly from our live catalog
                </p>
              </div>
              <Link
                to="/category/all"
                className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Explore all
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending Deals / Highest Savings */}
      {trendingDeals.length > 0 && (
        <section className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
          <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                  Trending Offers
                </h2>
                <p className="text-sm text-[#5A645E] mt-1">
                  Top discounts below MRP across our collections
                </p>
              </div>
              <Link
                to="/category/all?sort=discount"
                className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                View all deals
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {trendingDeals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Dynamic Category Showcases */}
      {categoryShowcases.map(({ category, items }, idx) =>
        items.length > 0 ? (
          <section
            key={category.id}
            className={`border-t border-[#F4F1EC] py-12 lg:py-16 ${
              idx % 2 === 0 ? 'bg-[#FAF9F7]' : 'bg-white'
            }`}
          >
            <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                <div>
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {category.name}
                  </h2>
                  <p className="text-sm text-[#5A645E] mt-1">
                    {(category.productCount || items.length).toLocaleString('en-IN')} products available
                  </p>
                </div>
                <Link
                  to={`/category/${category.slug}`}
                  className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  View all {category.name}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          </section>
        ) : null
      )}

      {/* Explore All Catalog (24 at a time Load More) */}
      <section className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
            <div>
              <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                Explore All Products
              </h2>
              <p className="text-sm text-[#5A645E] mt-1 tabular-nums">
                Showing {Math.min(catalogVisible, products.length).toLocaleString('en-IN')} of{' '}
                {products.length.toLocaleString('en-IN')} products
              </p>
            </div>
            <Link
              to="/category/all"
              className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              Filter &amp; search catalog
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, catalogVisible).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {catalogVisible < products.length && (
            <div className="text-center pt-8">
              <button
                type="button"
                onClick={() => setCatalogVisible((prev) => prev + PAGE_SIZE)}
                className="px-6 py-2.5 text-sm font-medium border border-[#1F4E3D] text-[#1F4E3D] rounded-lg hover:bg-[#EFF5F2] transition-colors"
              >
                Load More ({(products.length - catalogVisible).toLocaleString('en-IN')} remaining)
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Verified Customer Reviews (Only rendered when real approved reviews exist in Firestore) */}
      {approvedReviews.length > 0 && (
        <section className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12 lg:py-16">
          <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
            <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C] mb-8">
              Customer Reviews
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {approvedReviews.slice(0, 4).map((rev) => (
                <div
                  key={rev.id}
                  className="p-6 rounded-xl bg-white border border-[#E7E2DA] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-[#C88A2B]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-[#18211C] leading-relaxed">&ldquo;{rev.text}&rdquo;</p>
                  </div>
                  <div className="pt-3 border-t border-[#E7E2DA] text-xs">
                    <p className="font-semibold text-[#18211C]">{rev.userName}</p>
                    <p className="text-[#5A645E] mt-0.5 truncate">
                      {rev.productTitle || 'Verified Order'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQs (Only rendered when admin-created FAQs exist in Firestore) */}
      {enabledFaqs.length > 0 && (
        <section className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
          <div className="max-w-3xl mx-auto px-4 lg:px-6">
            <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C] text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#E7E2DA] bg-white border border-[#E7E2DA] rounded-xl">
              {enabledFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full flex items-center justify-between gap-4 text-left"
                    >
                      <span className="text-sm font-semibold text-[#18211C]">{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#5A645E] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="text-sm text-[#5A645E] leading-relaxed mt-3 pr-6">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter Signup */}
      <section className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
          <div className="rounded-2xl bg-[#EFF5F2] border border-[#DCE8E1] px-6 py-10 lg:px-14 lg:py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="max-w-xl space-y-1.5">
              <h2 className="font-display text-3xl font-semibold text-[#18211C]">
                Stay in the Loop
              </h2>
              <p className="text-sm text-[#5A645E]">
                Get notified about newly added decorations, celebration setups, and seasonal deals.
              </p>
            </div>
            <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="sm:w-72 px-4 py-2.5 text-sm bg-white border border-[#D4E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60 whitespace-nowrap"
              >
                {submittingNews ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
