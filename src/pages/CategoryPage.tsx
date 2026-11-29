import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'discount' | 'name_asc';

const PAGE_SIZE = 24;

export function CategoryPage({ isSearchMode = false }: { isSearchMode?: boolean }) {
  const { slug = 'all' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, loadingCatalog, catalogError, reloadCatalog } = useStore();

  const catalogMaxPrice = useMemo(() => {
    if (products.length === 0) return 50000;
    let max = 0;
    for (let i = 0; i < products.length; i++) {
      if (products[i].price > max) max = products[i].price;
    }
    return Math.max(1000, Math.ceil(max / 500) * 500);
  }, [products]);

  const initialQuery = searchParams.get('q') || '';
  const initialSort = (searchParams.get('sort') as SortKey) || 'featured';
  const initialMinPrice = Number(searchParams.get('minPrice') || 0);
  const initialMaxPriceParam = searchParams.get('maxPrice');

  const [queryText, setQueryText] = useState(initialQuery);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState<number | null>(
    initialMaxPriceParam ? Number(initialMaxPriceParam) : null
  );
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>(initialSort);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync URL ?q= parameter changes (e.g. searching from header while already on /search)
  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    setQueryText(paramQ);
  }, [searchParams]);

  // Reset pagination to 24 whenever route, search, or filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [slug, isSearchMode, queryText, minPrice, maxPrice, onSaleOnly, sortBy]);

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === slug),
    [categories, slug]
  );

  const effectiveMaxPrice = maxPrice ?? catalogMaxPrice;

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();

    let list = products;

    if (!isSearchMode && slug && slug !== 'all') {
      list = list.filter((p) => p.categorySlug === slug);
    }

    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.inclusions.some((inc) => inc.toLowerCase().includes(q))
      );
    }

    if (minPrice > 0 || maxPrice !== null) {
      list = list.filter((p) => p.price >= minPrice && p.price <= effectiveMaxPrice);
    }

    if (onSaleOnly) {
      list = list.filter((p) => p.originalPrice > p.price && p.discountPercent > 0);
    }

    const sorted = [...list];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        sorted.sort((a, b) => b.discountPercent - a.discountPercent || b.originalPrice - a.originalPrice);
        break;
      case 'name_asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        break;
    }
    return sorted;
  }, [products, isSearchMode, slug, queryText, minPrice, maxPrice, effectiveMaxPrice, onSaleOnly, sortBy]);

  const resetFilters = () => {
    setQueryText('');
    setMinPrice(0);
    setMaxPrice(null);
    setOnSaleOnly(false);
    setSortBy('featured');
    if (isSearchMode) {
      setSearchParams({});
    }
  };

  const pageTitle = isSearchMode
    ? queryText.trim()
      ? `Search results for "${queryText.trim()}"`
      : 'Search All Products'
    : activeCategory?.name || (slug === 'all' ? 'All Products' : slug.replace(/-/g, ' '));

  const pageDesc =
    activeCategory?.description ||
    `Browse ${products.length.toLocaleString('en-IN')} products across ${categories.length} categories.`;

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

      {/* Instant Filter Search */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <label className="block text-xs font-semibold text-[#18211C]">Search in Catalog</label>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              if (isSearchMode) {
                setSearchParams(e.target.value ? { q: e.target.value } : {});
              }
            }}
            placeholder="Filter by keyword..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
          />
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <p className="text-xs font-semibold text-[#18211C] tabular-nums">
          Max Price: ₹{effectiveMaxPrice.toLocaleString('en-IN')}
        </p>
        <input
          type="range"
          min={0}
          max={catalogMaxPrice}
          step={100}
          value={Math.min(catalogMaxPrice, effectiveMaxPrice)}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#1F4E3D]"
        />
        <div className="flex justify-between text-[11px] text-[#5A645E] tabular-nums">
          <span>₹0</span>
          <span>₹{catalogMaxPrice.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Discount Filter */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4 text-xs text-[#18211C]">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => setOnSaleOnly(e.target.checked)}
            className="accent-[#1F4E3D]"
          />
          Discounted / Below MRP Only
        </label>
      </div>

      {/* Dynamic Categories Strictly from /all_products.json */}
      <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
        <p className="text-xs font-semibold text-[#18211C]">
          Categories ({categories.length})
        </p>
        <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => {
              setMobileFilterOpen(false);
              navigate('/category/all');
            }}
            className={`w-full flex items-center justify-between text-left text-xs py-1.5 px-2 rounded-md transition-colors ${
              !isSearchMode && slug === 'all'
                ? 'bg-[#EFF5F2] font-semibold text-[#1F4E3D]'
                : 'text-[#5A645E] hover:bg-white hover:text-[#18211C]'
            }`}
          >
            <span>All Products</span>
            <span className="tabular-nums">{products.length.toLocaleString('en-IN')}</span>
          </button>

          {categories.map((cat) => {
            const active = !isSearchMode && slug === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setMobileFilterOpen(false);
                  navigate(`/category/${cat.slug}`);
                }}
                className={`w-full flex items-center justify-between gap-2 text-left text-xs py-1.5 px-2 rounded-md transition-colors ${
                  active
                    ? 'bg-[#EFF5F2] font-semibold text-[#1F4E3D]'
                    : 'text-[#5A645E] hover:bg-white hover:text-[#18211C]'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="tabular-nums shrink-0">{(cat.productCount || 0).toLocaleString('en-IN')}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-white min-h-[70vh]">
      <SeoHead title={pageTitle} description={pageDesc} />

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
              <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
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
                  placeholder="Search products, categories, inclusions..."
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Quick Category Pills on Search / All Products */}
          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
              <Link
                to="/category/all"
                className={`px-3 py-1.5 text-xs rounded-md border whitespace-nowrap transition-colors ${
                  !isSearchMode && slug === 'all'
                    ? 'bg-[#1F4E3D] text-white border-[#1F4E3D]'
                    : 'bg-white text-[#18211C] border-[#E7E2DA] hover:border-[#1F4E3D]'
                }`}
              >
                All ({products.length.toLocaleString('en-IN')})
              </Link>
              {categories.slice(0, 12).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className={`px-3 py-1.5 text-xs rounded-md border whitespace-nowrap transition-colors ${
                    !isSearchMode && slug === cat.slug
                      ? 'bg-[#1F4E3D] text-white border-[#1F4E3D]'
                      : 'bg-white text-[#18211C] border-[#E7E2DA] hover:border-[#1F4E3D]'
                  }`}
                >
                  {cat.name} ({cat.productCount || 0})
                </Link>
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
              {loadingCatalog ? (
                <span>Loading catalog...</span>
              ) : (
                <>
                  Showing{' '}
                  <strong className="text-[#18211C] tabular-nums">
                    {Math.min(visibleCount, filteredProducts.length).toLocaleString('en-IN')}
                  </strong>{' '}
                  of{' '}
                  <strong className="text-[#18211C] tabular-nums">
                    {filteredProducts.length.toLocaleString('en-IN')}
                  </strong>{' '}
                  products
                </>
              )}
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
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount">Biggest Discount</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>

          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 12 }).map((_, idx) => (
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
          ) : catalogError ? (
            <div className="py-16 text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-xl px-6 space-y-4">
              <AlertCircle className="w-9 h-9 text-[#A63D55] mx-auto" />
              <h2 className="font-display text-3xl font-semibold text-[#18211C]">
                Could Not Load Products
              </h2>
              <p className="text-sm text-[#5A645E] max-w-md mx-auto">{catalogError}</p>
              <button
                type="button"
                onClick={() => void reloadCatalog()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                <RefreshCw className="w-4 h-4" />
                Retry
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center bg-[#FAF9F7] border border-[#E7E2DA] rounded-xl px-6 space-y-4">
              <h2 className="font-display text-3xl font-semibold text-[#18211C]">
                No matching products found
              </h2>
              <p className="text-sm text-[#5A645E] max-w-md mx-auto">
                Try clearing a filter or broadening your search term.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Clear All Filters
              </button>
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
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="px-6 py-2.5 text-sm font-medium border border-[#1F4E3D] text-[#1F4E3D] rounded-lg hover:bg-[#EFF5F2] transition-colors"
                  >
                    Load More Products ({(filteredProducts.length - visibleCount).toLocaleString('en-IN')} remaining)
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
              <span className="font-semibold text-[#18211C]">Filter Products</span>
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
