import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flower2,
  Gift,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import { subscribeNewsletter } from '../services/storefrontService';
import type { HomepageSection, Product } from '../types';
import {
  IMG_FLORAL_ARRANGEMENT,
  IMG_GIFT_HAMPER,
  IMG_HERO_CAKE,
  IMG_HERO_ROSES,
  IMG_INDOOR_PLANT,
  IMG_TRUFFLE_CAKE,
} from '../data/seedCatalog';

const OCCASIONS = [
  { name: 'Birthday', image: IMG_HERO_CAKE, link: '/category/all?occasion=Birthday' },
  { name: 'Anniversary', image: IMG_HERO_ROSES, link: '/category/all?occasion=Anniversary' },
  { name: 'Wedding', image: IMG_FLORAL_ARRANGEMENT, link: '/category/all?occasion=Wedding' },
  { name: 'Housewarming', image: IMG_INDOOR_PLANT, link: '/category/all?occasion=Housewarming' },
  { name: 'Festival & Diwali', image: IMG_GIFT_HAMPER, link: '/category/all?occasion=Festival' },
  { name: 'Congratulations', image: IMG_TRUFFLE_CAKE, link: '/category/all?occasion=Congratulations' },
  { name: 'Thank You', image: IMG_FLORAL_ARRANGEMENT, link: '/category/all?occasion=Thank%20You' },
  { name: 'Corporate', image: IMG_GIFT_HAMPER, link: '/page/corporate-gifting' },
];

const RECIPIENTS = [
  { label: 'Gifts for Her', sub: 'Roses, pearls & velvet cakes', link: '/category/all?recipient=Her' },
  { label: 'Gifts for Him', sub: 'Espresso trunks & dark truffles', link: '/category/all?recipient=Him' },
  { label: 'Gifts for Kids', sub: 'Photo cakes, bento & decor', link: '/category/all?recipient=Kids' },
  { label: 'Gifts for Parents', sub: 'Orchid vases & indoor plants', link: '/category/all?recipient=Parents' },
  { label: 'For Your Partner', sub: 'Midnight blooms & keepsakes', link: '/category/all?recipient=Partner' },
  { label: 'Corporate & Teams', sub: 'Custom branded hampers', link: '/page/corporate-gifting' },
];

const PRICE_BANDS = [
  { label: 'Under ₹999', sub: 'Bento cakes & petite treats', link: '/category/all?maxPrice=999' },
  { label: '₹1,000 – ₹1,999', sub: 'Fresh bouquets & ceramic plants', link: '/category/all?minPrice=1000&maxPrice=1999' },
  { label: '₹2,000 – ₹3,499', sub: 'Combos, jewellery & hampers', link: '/category/all?minPrice=2000&maxPrice=3499' },
  { label: 'LUXE ₹3,500+', sub: 'Reserve hatboxes & grand trunks', link: '/category/all?minPrice=3500' },
];

const FLOWER_AND_FLAVOUR = [
  { label: 'Red Roses', kind: 'Flower', link: '/category/flowers?flower=Red%20Roses' },
  { label: 'Pastel Orchids', kind: 'Flower', link: '/category/flowers?flower=Orchids' },
  { label: 'Oriental Lilies', kind: 'Flower', link: '/category/flowers?sub=lilies' },
  { label: 'Mixed Bouquets', kind: 'Flower', link: '/category/flowers?sub=mixed-bouquets' },
  { label: 'Belgian Chocolate', kind: 'Cake Flavour', link: '/category/cakes?flavour=Chocolate' },
  { label: 'Red Velvet', kind: 'Cake Flavour', link: '/category/cakes?flavour=Red%20Velvet' },
  { label: 'Black Forest', kind: 'Cake Flavour', link: '/category/cakes?flavour=Black%20Forest' },
  { label: 'Eggless Vanilla', kind: 'Cake Flavour', link: '/category/cakes?flavour=Vanilla' },
];

const EMOTIONS = [
  { title: 'Celebrate Love', desc: 'Velvet long-stem roses & midnight surprises', link: '/category/all?occasion=Anniversary' },
  { title: 'Say Thank You', desc: 'Ceramic vases, pralines & botanical plants', link: '/category/all?occasion=Thank%20You' },
  { title: 'Warm Festive Wishes', desc: 'Heirloom indigo hampers & saffron dry fruits', link: '/category/all?occasion=Festival' },
  { title: 'New Beginnings', desc: 'Prosperity jade planters & scented candles', link: '/category/all?occasion=Housewarming' },
  { title: 'Make Them Smile', desc: 'Pastel bento cakes & photo keepsakes', link: '/category/personalised-gifts' },
  { title: 'Grand Milestones', desc: 'Sovereign 50-rose hatboxes & vermeil pieces', link: '/category/luxe-collection' },
];

export function HomePage() {
  const {
    products,
    banners,
    homepageSections,
    approvedReviews,
    brands,
    faqs,
    settings,
    showToast,
  } = useStore();

  const heroBanners = useMemo(
    () => banners.filter((b) => b.active && b.position === 'hero').sort((a, b) => a.priority - b.priority),
    [banners]
  );

  const [activeSlide, setActiveSlide] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroBanners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  const publishedProducts = useMemo(() => products.filter((p) => p.published), [products]);

  const getSectionProducts = (section: HomepageSection): Product[] => {
    const slug = section.categorySlug || '';
    const limit = section.limit || 4;
    if (slug === 'bestsellers') {
      return publishedProducts.filter((p) => p.isBestseller).slice(0, limit);
    }
    if (slug === 'new-arrivals') {
      return publishedProducts.filter((p) => p.isNewArrival).slice(0, limit);
    }
    if (slug === 'luxe-collection') {
      return publishedProducts.filter((p) => p.isPremium || p.categorySlug === 'luxe-collection').slice(0, limit);
    }
    if (slug === 'gift-hampers') {
      return publishedProducts
        .filter((p) => ['gift-hampers', 'personalised-gifts', 'chocolates'].includes(p.categorySlug))
        .slice(0, limit);
    }
    if (slug === 'plants') {
      return publishedProducts
        .filter((p) => ['plants', 'home-decor'].includes(p.categorySlug))
        .slice(0, limit);
    }
    if (slug === 'combos') {
      const combos = publishedProducts.filter((p) => p.categorySlug === 'combos' || p.tags.includes('combo'));
      return (combos.length > 0 ? combos : publishedProducts.slice(0, limit)).slice(0, limit);
    }
    const matched = publishedProducts.filter((p) => p.categorySlug === slug);
    return (matched.length > 0 ? matched : publishedProducts).slice(0, limit);
  };

  const enabledSections = useMemo(
    () => homepageSections.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    [homepageSections]
  );

  const enabledFaqs = useMemo(
    () => faqs.filter((f) => f.enabled).sort((a, b) => a.order - b.order),
    [faqs]
  );

  const faqSchema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: enabledFaqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    }),
    [enabledFaqs]
  );

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    setSubmittingNews(true);
    try {
      await subscribeNewsletter(newsletterEmail);
      setNewsletterEmail('');
      showToast('Subscribed! Use code FIRST200 at checkout for ₹200 off.');
    } catch {
      showToast('Could not subscribe right now.', 'error');
    } finally {
      setSubmittingNews(false);
    }
  };

  const currentHero = heroBanners[activeSlide % Math.max(1, heroBanners.length)] || heroBanners[0];

  return (
    <div className="bg-white">
      <SeoHead
        title={settings.seoDefaultTitle}
        description={settings.seoDefaultDescription}
        image={currentHero?.desktopImage}
        jsonLd={faqSchema}
      />

      {/* Hero Promotional Slider */}
      {currentHero && (
        <section className="relative bg-[#FAF9F7] border-b border-[#E7E2DA]">
          <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-6 lg:py-10">
            <div className="relative rounded-2xl overflow-hidden border border-[#E7E2DA] bg-[#18211C] min-h-[380px] md:min-h-[460px] lg:min-h-[520px] flex items-end">
              <ResilientImage
                src={currentHero.desktopImage}
                alt={currentHero.title}
                width={1440}
                priority
                className="absolute inset-0 w-full h-full object-cover"
              />
              {/* Measured contrast scrim for 4.5:1 legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />

              <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-3.5 text-white">
                  <p className="text-xs font-medium tracking-wider uppercase text-white/85">
                    Same-Day &amp; Midnight Gifting Across India
                  </p>
                  <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.08] tracking-tight text-white">
                    {currentHero.title}
                  </h1>
                  {currentHero.subtitle && (
                    <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                      {currentHero.subtitle}
                    </p>
                  )}
                  <div className="pt-2">
                    <Link
                      to={currentHero.ctaLink || '/category/flowers'}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-white text-[#18211C] rounded-lg hover:bg-[#FAF9F7] transition-colors"
                    >
                      {currentHero.ctaText || 'Explore Collection'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {heroBanners.length > 1 && (
                  <div className="flex items-center gap-2 self-start lg:self-end">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)
                      }
                      aria-label="Previous banner"
                      className="w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % heroBanners.length)}
                      aria-label="Next banner"
                      className="w-10 h-10 rounded-full bg-white/90 text-[#18211C] flex items-center justify-center hover:bg-white transition-colors"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {heroBanners.length > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                {heroBanners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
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

      {/* Dynamic Admin-Managed Homepage Sections */}
      {enabledSections.map((section) => {
        if (section.sectionType === 'occasion_grid') {
          return (
            <section key={section.id} className="max-w-[1360px] mx-auto px-4 lg:px-6 py-12 lg:py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                <div>
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && (
                    <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>
                  )}
                </div>
                <Link
                  to="/category/all"
                  className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  Browse all occasions
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
                {OCCASIONS.map((occ) => (
                  <Link
                    key={occ.name}
                    to={occ.link}
                    className="group flex flex-col items-center text-center gap-2.5"
                  >
                    <div className="w-full aspect-square rounded-xl overflow-hidden border border-[#E7E2DA] bg-[#FAF9F7]">
                      <ResilientImage
                        src={occ.image}
                        alt={occ.name}
                        width={320}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <span className="text-xs sm:text-sm font-medium text-[#18211C] group-hover:text-[#1F4E3D] transition-colors">
                      {occ.name}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        }

        if (section.sectionType === 'product_collection') {
          const items = getSectionProducts(section);
          if (items.length === 0) return null;
          return (
            <section
              key={section.id}
              className="border-t border-[#F4F1EC] py-12 lg:py-16 odd:bg-white even:bg-[#FAF9F7]"
            >
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
                  <div>
                    <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                      {section.title}
                    </h2>
                    {section.subtitle && (
                      <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>
                    )}
                  </div>
                  {section.ctaLink && (
                    <Link
                      to={section.ctaLink}
                      className="text-sm font-medium text-[#1F4E3D] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {section.ctaText || 'View all'}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'relationship_grid') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-8">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {RECIPIENTS.map((item) => (
                    <Link
                      key={item.label}
                      to={item.link}
                      className="group p-6 rounded-xl border border-[#E7E2DA] bg-[#FAF9F7] hover:bg-white hover:border-[#1F4E3D] transition-all flex items-center justify-between gap-4"
                    >
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#18211C] group-hover:text-[#1F4E3D]">
                          {item.label}
                        </h3>
                        <p className="text-xs text-[#5A645E] mt-1">{item.sub}</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#5A645E] group-hover:text-[#1F4E3D] shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'price_bands') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-8">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {PRICE_BANDS.map((band) => (
                    <Link
                      key={band.label}
                      to={band.link}
                      className="p-6 rounded-xl bg-white border border-[#E7E2DA] hover:border-[#1F4E3D] transition-colors space-y-1.5"
                    >
                      <p className="font-display text-2xl lg:text-3xl font-semibold text-[#1F4E3D] tabular-nums">
                        {band.label}
                      </p>
                      <p className="text-xs text-[#5A645E]">{band.sub}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'flower_grid') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-8">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {FLOWER_AND_FLAVOUR.map((item) => (
                    <Link
                      key={item.label}
                      to={item.link}
                      className="p-4 rounded-xl border border-[#E7E2DA] bg-[#FAF9F7] hover:bg-white hover:border-[#1F4E3D] transition-colors flex flex-col justify-between gap-2"
                    >
                      <span className="text-xs text-[#5A645E]">{item.kind}</span>
                      <span className="text-sm font-semibold text-[#18211C]">{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'emotion_grid') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-8">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {EMOTIONS.map((em) => (
                    <Link
                      key={em.title}
                      to={em.link}
                      className="p-6 rounded-xl bg-white border border-[#E7E2DA] hover:border-[#1F4E3D] transition-colors space-y-1.5"
                    >
                      <h3 className="font-display text-2xl font-semibold text-[#18211C]">{em.title}</h3>
                      <p className="text-sm text-[#5A645E]">{em.desc}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'corporate_banner') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl overflow-hidden border border-[#E7E2DA] bg-[#18211C] text-white">
                  <div className="lg:col-span-6 p-8 lg:p-14 flex flex-col justify-center space-y-4">
                    <p className="text-xs tracking-wider uppercase text-white/75">
                      Bespoke B2B Concierge · Pan-India Dispatch
                    </p>
                    <h2 className="font-display text-3xl lg:text-4xl font-semibold text-white">
                      {section.title}
                    </h2>
                    <p className="text-sm text-white/85 leading-relaxed">
                      {section.subtitle}
                    </p>
                    <div className="pt-2">
                      <Link
                        to={section.ctaLink || '/page/corporate-gifting'}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-white text-[#18211C] rounded-lg hover:bg-[#FAF9F7] transition-colors"
                      >
                        {section.ctaText || 'Explore Corporate Gifting'}
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                  <div className="lg:col-span-6 min-h-[260px]">
                    <ResilientImage
                      src={section.image || IMG_GIFT_HAMPER}
                      alt={section.title}
                      width={960}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'brand_strip') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-6">
                  <h2 className="font-display text-3xl font-semibold text-[#18211C]">{section.title}</h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {brands.map((brand) => (
                    <Link
                      key={brand.id}
                      to={`/category/${brand.slug}`}
                      className="p-4 bg-white border border-[#E7E2DA] rounded-xl hover:border-[#1F4E3D] transition-colors text-center space-y-1"
                    >
                      <p className="font-display text-xl font-semibold text-[#18211C]">{brand.name}</p>
                      {brand.tagline && <p className="text-xs text-[#5A645E]">{brand.tagline}</p>}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'reviews_strip') {
          const featuredReviews = approvedReviews.slice(0, 4);
          if (featuredReviews.length === 0) return null;
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="mb-8">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                  {featuredReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-6 rounded-xl bg-[#FAF9F7] border border-[#E7E2DA] flex flex-col justify-between gap-4"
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
                          {rev.productTitle || 'Verified Gift Order'}
                          {rev.verifiedPurchase ? ' · Verified Purchase' : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'trust_features') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { icon: Clock, title: 'Same-Day & Midnight Delivery', desc: 'Hand-delivered across 10+ major Indian metro PIN zones with live slot selection.' },
                  { icon: Flower2, title: 'Dawn-Cut Fresh Blooms', desc: 'Conditioned in hydration wraps and linen sleeves so stems bloom longer at home.' },
                  { icon: Gift, title: '100% Eggless Patisserie', desc: 'Small-batch Belgian couverture chocolate and mascarpone cakes baked fresh daily.' },
                  { icon: ShieldCheck, title: 'Price-Masked Gifting', desc: 'Every gift includes a cotton message card with digital invoices kept private.' },
                ].map((item) => (
                  <div key={item.title} className="p-5 bg-white border border-[#E7E2DA] rounded-xl space-y-2.5">
                    <item.icon className="w-5 h-5 text-[#1F4E3D]" />
                    <h3 className="text-sm font-semibold text-[#18211C] font-sans">{item.title}</h3>
                    <p className="text-xs text-[#5A645E] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (section.sectionType === 'seo_content') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5">
                  <h2 className="font-display text-3xl font-semibold text-[#18211C]">{section.title}</h2>
                </div>
                <div className="lg:col-span-7 space-y-3 text-sm text-[#5A645E] leading-relaxed">
                  <p>
                    {settings.brandName} brings together India’s finest floral designers, eggless patisserie chefs, and heirloom hamper artisans under one seamless gifting experience. Whether you are sending long-stem crimson roses to New Delhi, a Belgian dark chocolate celebration cake to Mumbai, or an air-purifying jade planter duo to Bengaluru, every order is prepared fresh on the day of delivery.
                  </p>
                  <p>
                    With transparent PIN code serviceability checks, personalisation photo uploads, saved occasion reminders, and live order tracking, celebrating birthdays, anniversaries, weddings, Diwali, and corporate milestones has never been more thoughtful.
                  </p>
                </div>
              </div>
            </section>
          );
        }

        if (section.sectionType === 'faq_section' && enabledFaqs.length > 0) {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-[#FAF9F7] py-12 lg:py-16">
              <div className="max-w-3xl mx-auto px-4 lg:px-6">
                <div className="mb-8 text-center">
                  <h2 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
                    {section.title}
                  </h2>
                  {section.subtitle && <p className="text-sm text-[#5A645E] mt-1">{section.subtitle}</p>}
                </div>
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
          );
        }

        if (section.sectionType === 'newsletter') {
          return (
            <section key={section.id} className="border-t border-[#F4F1EC] bg-white py-12 lg:py-16">
              <div className="max-w-[1360px] mx-auto px-4 lg:px-6">
                <div className="rounded-2xl bg-[#EFF5F2] border border-[#DCE8E1] px-6 py-10 lg:px-14 lg:py-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                  <div className="max-w-xl space-y-1.5">
                    <h2 className="font-display text-3xl font-semibold text-[#18211C]">{section.title}</h2>
                    {section.subtitle && <p className="text-sm text-[#5A645E]">{section.subtitle}</p>}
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
                      {submittingNews ? 'Joining...' : 'Join Atelier List'}
                    </button>
                  </form>
                </div>
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
