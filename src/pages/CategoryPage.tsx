import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

type SortKey = 'recommended' | 'popularity' | 'price_asc' | 'price_desc' | 'newest' | 'rating' | 'bestselling';

export function CategoryPage({ isSearchMode = false }: { isSearchMode?: boolean }) {
  const { slug = 'all' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, searchTrends, selectedZone } = useStore();

  const initialQuery = searchParams.get('q') || '';
  const initialOccasion = searchParams.get('occasion') || '';
  const initialRecipient = searchParams.get('recipient') || '';
  const initialSub = searchParams.get('sub') || '';
  const initialFlower = searchParams.get('flower') || '';
  const initialFlavour = searchParams.get('flavour') || '';
  const initialSort = (searchParams.get('sort') as SortKey) || 'recommended';
  const initialMinPrice = Number(searchParams.get('minPrice') || 0);
  const initialMaxPrice = Number(searchParams.get('maxPrice') || 15000);

  const [queryText, setQueryText] = useState(initialQuery);
  const [selectedOccasion, setSelectedOccasion] = useState(initialOccasion);
  const [selectedRecipient, setSelectedRecipient] = useState(initialRecipient);
  const [selectedSubSlug, setSelectedSubSlug] = useState(initialSub);
  const [selectedFlower, setSelectedFlower] = useState(initialFlower);
  const [selectedFlavour, setSelectedFlavour] = useState(initialFlavour);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [sameDayOnly, setSameDayOnly] = useState(slug === 'same-day-delivery');
  const [midnightOnly, setMidnightOnly] = useState(false);
  const [personalisableOnly, setPersonalisableOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<SortKey>(initialSort);
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === slug),
    [categories, slug]
  );

  const relatedSubcategories = useMemo(() => {
    if (!activeCategory) return [];
    return categories.filter((c) => c.enabled && c.isSubcategory && c.parentId === activeCategory.id);
  }, [categories, activeCategory]);

  const filteredProducts = useMemo(() => {
    const q = (isSearchMode ? searchParams.get('q') || queryText : queryText).trim().toLowerCase();

    let list = products.filter((p) => p.published);

    // Category match
    if (!isSearchMode && slug && slug !== 'all') {
      if (slug === 'same-day-delivery') {
        list = list.filter((p) => p.sameDayEligible);
      } else if (slug === 'new-arrivals') {
        list = list.filter((p) => p.isNewArrival);
      } else if (slug === 'luxe-collection' || slug === 'premium-gifts') {
        list = list.filter((p) => p.isPremium || p.categorySlug === slug);
      } else if (slug === 'trendy-gifts') {
        list = list.filter((p) => p.tags.includes('trendy') || p.isNewArrival);
      } else {
        list = list.filter(
          (p) => p.categorySlug === slug || p.subcategoryName?.toLowerCase().replace(/\s+/g, '-') === slug
        );
      }
    }

    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.categorySlug.toLowerCase().includes(q) ||
          (p.subcategoryName || '').toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          p.occasions.some((o) => o.toLowerCase().includes(q)) ||
          p.recipients.some((r) => r.toLowerCase().includes(q))
      );
    }

    if (selectedSubSlug) {
      const subObj = categories.find((c) => c.slug === selectedSubSlug);
      list = list.filter(
        (p) =>
          p.subcategoryId === subObj?.id ||
          (p.subcategoryName || '').toLowerCase().replace(/\s+/g, '-') === selectedSubSlug
      );
    }

    if (selectedOccasion) {
      list = list.filter((p) =>
        p.occasions.some((o) => o.toLowerCase() === selectedOccasion.toLowerCase())
      );
    }

    if (selectedRecipient) {
      list = list.filter((p) =>
        p.recipients.some((r) => r.toLowerCase() === selectedRecipient.toLowerCase())
      );
    }

    if (selectedFlower) {
      list = list.filter((p) => (p.flowerType || '').toLowerCase() === selectedFlower.toLowerCase());
    }

    if (selectedFlavour) {
      list = list.filter((p) => (p.cakeFlavour || '').toLowerCase() === selectedFlavour.toLowerCase());
    }

    list = list.filter((p) => p.price >= minPrice && p.price <= maxPrice);
    if (sameDayOnly) list = list.filter((p) => p.sameDayEligible);
    if (midnightOnly) list = list.filter((p) => p.midnightEligible);
    if (personalisableOnly) list = list.filter((p) => p.personalisable);
    if (inStockOnly) list = list.filter((p) => p.inStock);
    if (minRating > 0) list = list.filter((p) => p.rating >= minRating);

    const sorted = [...list];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating);
        break;
      case 'popularity':
        sorted.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case 'newest':
        sorted.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
        break;
      case 'bestselling':
        sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || b.reviewCount - a.reviewCount);
        break;
      default:
        sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
        break;
    }
    return sorted;
  }, [
    products,
    categories,
    isSearchMode,
    slug,
    searchParams,
    queryText,
    selectedSubSlug,
    selectedOccasion,
    selectedRecipient,
    selectedFlower,
    selectedFlavour,
    minPrice,
    maxPrice,
    sameDayOnly,
    midnightOnly,
    personalisableOnly,
    inStockOnly,
    minRating,
    sortBy,
  ]);

  const resetFilters = () => {
    setSelectedOccasion('');
    setSelectedRecipient('');
    setSelectedSubSlug('');
    setSelectedFlower('');
    setSelectedFlavour('');
    setMinPrice(0);
    setMaxPrice(15000);
    setSameDayOnly(false);
    setMidnightOnly(false);
    setPersonalisableOnly(false);
    setInStockOnly(false);
    setMinRating(0);
    setSortBy('recommended');
  };

  const pageTitle = isSearchMode
    ? searchParams.get('q')
      ? `Search results for "${searchParams.get('q')}"`
      : 'Search All Gifts'
    : activeCategory?.name || (slug === 'all' ? 'All Curated Gifts' : slug.replace(/-/g, ' '));

  const pageDesc =
    activeCategory?.description ||
    'Browse hand-tied fresh flowers, artisanal eggless cakes, indoor plants, personalised keepsakes, and curated hampers.';

  const FilterPanel = (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-[#18211C] font-sans">Filters</h2>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-medium text-[#1F4E3D] hover:underline"
        >
          Reset all
        </button>
      </div>

      {/* Price Range */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <p className="text-xs font-semibold text-[#18211C]">Max Price: ₹{maxPrice.toLocaleString('en-IN')}</p>
        <input
          type="range"
          min={500}
          max={10000}
          step={250}
          value={Math.min(10000, maxPrice)}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#1F4E3D]"
        />
        <div className="flex justify-between text-[11px] text-[#5A645E] tabular-nums">
          <span>₹500</span>
          <span>₹10,000+</span>
        </div>
      </div>

      {/* Subcategories */}
      {relatedSubcategories.length > 0 && (
        <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
          <p className="text-xs font-semibold text-[#18211C]">Subcategory</p>
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedSubSlug('')}
              className={`block text-left text-xs py-1 ${!selectedSubSlug ? 'font-semibold text-[#1F4E3D]' : 'text-[#5A645E]'}`}
            >
              All {activeCategory?.name}
            </button>
            {relatedSubcategories.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubSlug(sub.slug)}
                className={`block text-left text-xs py-1 ${
                  selectedSubSlug === sub.slug ? 'font-semibold text-[#1F4E3D]' : 'text-[#5A645E] hover:text-[#18211C]'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Occasion */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <label className="block text-xs font-semibold text-[#18211C]">Occasion</label>
        <select
          value={selectedOccasion}
          onChange={(e) => setSelectedOccasion(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white"
        >
          <option value="">All Occasions</option>
          {['Birthday', 'Anniversary', 'Wedding', 'Housewarming', 'Festival', 'Congratulations', 'Thank You', 'Valentine', 'Corporate'].map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {/* Recipient */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <label className="block text-xs font-semibold text-[#18211C]">Recipient</label>
        <select
          value={selectedRecipient}
          onChange={(e) => setSelectedRecipient(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white"
        >
          <option value="">Any Recipient</option>
          {['Her', 'Him', 'Kids', 'Parents', 'Partner', 'Corporate'].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Flower Type & Cake Flavour */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <label className="block text-xs font-semibold text-[#18211C]">Flower Type</label>
        <select
          value={selectedFlower}
          onChange={(e) => setSelectedFlower(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white"
        >
          <option value="">All Flowers</option>
          <option value="Red Roses">Red Roses</option>
          <option value="Orchids">Orchids</option>
        </select>
      </div>

      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <label className="block text-xs font-semibold text-[#18211C]">Cake Flavour</label>
        <select
          value={selectedFlavour}
          onChange={(e) => setSelectedFlavour(e.target.value)}
          className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white"
        >
          <option value="">All Flavours</option>
          <option value="Chocolate">Belgian Chocolate</option>
          <option value="Red Velvet">Red Velvet</option>
          <option value="Black Forest">Black Forest</option>
          <option value="Vanilla">Vanilla</option>
        </select>
      </div>

      {/* Checkboxes */}
      <div className="space-y-2.5 border-t border-[#F4F1EC] pt-4 text-xs text-[#18211C]">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={sameDayOnly} onChange={(e) => setSameDayOnly(e.target.checked)} className="accent-[#1F4E3D]" />
          Same-Day Delivery Eligible
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={midnightOnly} onChange={(e) => setMidnightOnly(e.target.checked)} className="accent-[#1F4E3D]" />
          Midnight Delivery Eligible
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={personalisableOnly} onChange={(e) => setPersonalisableOnly(e.target.checked)} className="accent-[#1F4E3D]" />
          Personalisable Gifts
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-[#1F4E3D]" />
          In Stock Only
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={minRating >= 4.8} onChange={(e) => setMinRating(e.target.checked ? 4.8 : 0)} className="accent-[#1F4E3D]" />
          Top Rated (4.8★ &amp; above)
        </label>
      </div>
    </div>
  );

  return (
    <div className="bg-white min-h-[70vh]">
      <SeoHead
        title={activeCategory?.seoTitle || pageTitle}
        description={activeCategory?.seoDescription || pageDesc}
      />

      {/* Category / Search Header */}
      <div className="bg-[#FAF9F7] border-b border-[#E7E2DA]">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-8 space-y-3">
          <nav className="text-xs text-[#5A645E] flex items-center gap-2">
            <Link to="/" className="hover:text-[#1F4E3D]">Home</Link>
            <span>/</span>
            <span className="text-[#18211C] capitalize">{pageTitle}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C] capitalize">
                {pageTitle}
              </h1>
              <p className="text-sm text-[#5A645E] mt-1.5">{pageDesc}</p>
            </div>

            {isSearchMode && (
              <div className="w-full md:w-96 flex gap-2">
                <input
                  type="search"
                  value={queryText}
                  onChange={(e) => {
                    setQueryText(e.target.value);
                    setSearchParams(e.target.value ? { q: e.target.value } : {});
                  }}
                  placeholder="Search roses, cakes, hampers..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>
            )}
          </div>

          {isSearchMode && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-[#5A645E]">Trending:</span>
              {searchTrends.filter((t) => t.active).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setQueryText(t.term);
                    setSearchParams({ q: t.term });
                  }}
                  className="px-2.5 py-1 text-xs bg-white border border-[#E7E2DA] rounded-md text-[#18211C] hover:border-[#1F4E3D]"
                >
                  {t.term}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-28 p-5 bg-[#FAF9F7] border border-[#E7E2DA] rounded-xl">
            {FilterPanel}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F4F1EC]">
            <div className="text-xs text-[#5A645E]">
              Showing <strong className="text-[#18211C] tabular-nums">{filteredProducts.length}</strong> gifts
              {selectedZone?.serviceable ? ` · Delivering to ${selectedZone.city} (${selectedZone.pincode})` : ''}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#E7E2DA] rounded-lg text-[#18211C]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort products"
                className="px-3 py-2 text-xs font-medium border border-[#E7E2DA] rounded-lg bg-white text-[#18211C]"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="bestselling">Sort: Bestselling</option>
                <option value="popularity">Sort: Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Sort: Newest</option>
                <option value="rating">Sort: Highest Rated</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-xl px-6 space-y-4">
              <h2 className="font-display text-3xl font-semibold text-[#18211C]">
                No matching gifts found
              </h2>
              <p className="text-sm text-[#5A645E] max-w-md mx-auto">
                Try clearing a filter or explore our bestselling bouquets and artisanal cakes below.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Clear All Filters
              </button>

              <div className="pt-8 text-left">
                <p className="text-xs font-semibold text-[#5A645E] mb-4">Suggested Bestsellers</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {products.filter((p) => p.published && p.isBestseller).slice(0, 3).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="text-center pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 9)}
                    className="px-6 py-2.5 text-sm font-medium border border-[#1F4E3D] text-[#1F4E3D] rounded-lg hover:bg-[#EFF5F2]"
                  >
                    Load More Gifts ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setMobileFilterOpen(false)} />
          <div className="relative w-[85%] max-w-xs bg-white h-full overflow-y-auto p-5 z-10">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E7E2DA]">
              <span className="font-semibold text-[#18211C]">Filter Gifts</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 text-[#5A645E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
