import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { CurrencyCode } from '../types';
import { formatPrice } from '../utils/format';
import { ResilientImage } from './ResilientImage';

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin } = useAuth();
  const {
    settings,
    categories,
    products,
    searchTrends,
    searchHistory,
    addSearchHistory,
    cartCount,
    wishlistIds,
    setCartDrawerOpen,
    selectedPincode,
    selectedZone,
    setLocationModalOpen,
    currency,
    setCurrency,
  } = useStore();

  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [activeMegaCatId, setActiveMegaCatId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCatId, setExpandedMobileCatId] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const navCategories = useMemo(
    () => categories.filter((c) => c.enabled && c.showInNav && !c.isSubcategory).sort((a, b) => a.order - b.order),
    [categories]
  );

  const subcategoriesByParent = useMemo(() => {
    const map: Record<string, typeof categories> = {};
    categories
      .filter((c) => c.enabled && c.isSubcategory && c.parentId)
      .forEach((sub) => {
        const pid = sub.parentId as string;
        if (!map[pid]) map[pid] = [];
        map[pid].push(sub);
      });
    return map;
  }, [categories]);

  const searchSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { matchedProducts: [], matchedCategories: [] };
    const matchedProducts = products
      .filter(
        (p) =>
          p.published &&
          (p.title.toLowerCase().includes(q) ||
            p.categorySlug.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)) ||
            p.occasions.some((o) => o.toLowerCase().includes(q)))
      )
      .slice(0, 5);
    const matchedCategories = categories
      .filter((c) => c.enabled && c.name.toLowerCase().includes(q))
      .slice(0, 4);
    return { matchedProducts, matchedCategories };
  }, [searchQuery, products, categories]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    addSearchHistory(q);
    setSearchFocused(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const activeMegaCategory = navCategories.find((c) => c.id === activeMegaCatId) || null;
  const activeMegaSubs = activeMegaCategory ? subcategoriesByParent[activeMegaCategory.id] || [] : [];
  const activeMegaFeatured = activeMegaCategory
    ? products
        .filter((p) => p.published && (p.categorySlug === activeMegaCategory.slug || p.isFeatured))
        .slice(0, 2)
    : [];

  return (
    <>
      <header className="bg-white border-b border-[#E7E2DA] sticky top-0 z-40">
        {/* Announcement bar (desktop & dismissible) */}
        {announcementVisible && settings.announcementText && (
          <div className="hidden md:block bg-[#1F4E3D] text-white text-xs">
            <div className="max-w-[1360px] mx-auto px-6 h-8 flex items-center justify-between gap-4">
              <p className="truncate">{settings.announcementText}</p>
              <button
                type="button"
                onClick={() => setAnnouncementVisible(false)}
                aria-label="Dismiss announcement"
                className="text-white/80 hover:text-white p-1 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Top Utility Bar (Desktop) */}
        <div className="hidden lg:block bg-[#FAF9F7] border-b border-[#E7E2DA]">
          <div className="max-w-[1360px] mx-auto px-6 h-9 flex items-center justify-between gap-6 text-xs text-[#5A645E]">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-[#18211C] hover:text-[#1F4E3D] transition-colors whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-[#1F4E3D]" />
                {selectedZone && selectedZone.serviceable ? (
                  <span>
                    Deliver to <strong>{selectedZone.city}</strong> · {selectedPincode}
                    {selectedZone.sameDayEligible ? ' · Same-day ready' : ''}
                  </span>
                ) : (
                  <span>Check delivery PIN ({selectedPincode})</span>
                )}
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-5">
              <Link to="/account?tab=reminders" className="inline-flex items-center gap-1 hover:text-[#18211C] whitespace-nowrap">
                <Bell className="w-3.5 h-3.5" />
                My Reminders
              </Link>
              <Link to="/page/corporate-gifting" className="hover:text-[#18211C] whitespace-nowrap">
                Corporate Gifting
              </Link>
              <label className="inline-flex items-center gap-1">
                <span className="sr-only">Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  aria-label="Select currency"
                  className="bg-transparent text-[#18211C] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="AED">AED</option>
                </select>
              </label>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 text-[#1F4E3D] font-semibold hover:underline whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin Panel
                </Link>
              )}
              {user ? (
                <Link to="/account" className="text-[#18211C] font-medium hover:text-[#1F4E3D] whitespace-nowrap">
                  Hi, {user.displayName?.split(' ')[0] || 'Account'}
                </Link>
              ) : (
                <Link to="/login" className="text-[#18211C] font-medium hover:text-[#1F4E3D] whitespace-nowrap">
                  Sign in / Register
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Main Header Bar */}
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6 h-16 lg:h-[72px] flex items-center justify-between gap-3 lg:gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#18211C] hover:bg-[#FAF9F7] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to="/"
              className="font-display text-2xl lg:text-[28px] font-semibold tracking-tight text-[#18211C] whitespace-nowrap shrink-0"
            >
              {settings.brandName}
            </Link>
          </div>

          {/* Live Search Bar */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-[#5A645E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roses, eggless cakes, hampers, birthdays..."
                className="w-full h-11 pl-10 pr-24 text-sm bg-[#FAF9F7] border border-[#E7E2DA] rounded-lg text-[#18211C] placeholder:text-[#5A645E] focus:bg-white focus:border-[#1F4E3D] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 text-xs font-medium bg-[#1F4E3D] text-white rounded-md hover:bg-[#173D2F] transition-colors"
              >
                Search
              </button>
            </form>

            {searchFocused && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] bg-white border border-[#E7E2DA] rounded-xl shadow-xl p-4 z-50">
                {searchQuery.trim() ? (
                  <div className="space-y-4">
                    {searchSuggestions.matchedCategories.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-[#5A645E] mb-2">Categories</p>
                        <div className="flex flex-wrap gap-2">
                          {searchSuggestions.matchedCategories.map((cat) => (
                            <Link
                              key={cat.id}
                              to={`/category/${cat.slug}`}
                              onMouseDown={() => setSearchFocused(false)}
                              className="px-3 py-1.5 text-xs font-medium bg-[#FAF9F7] border border-[#E7E2DA] rounded-md text-[#18211C] hover:border-[#1F4E3D]"
                            >
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {searchSuggestions.matchedProducts.length > 0 ? (
                      <div>
                        <p className="text-xs font-medium text-[#5A645E] mb-2">Matching Gifts</p>
                        <div className="divide-y divide-[#F4F1EC]">
                          {searchSuggestions.matchedProducts.map((prod) => (
                            <Link
                              key={prod.id}
                              to={`/product/${prod.slug}`}
                              onMouseDown={() => {
                                addSearchHistory(searchQuery);
                                setSearchFocused(false);
                              }}
                              className="flex items-center gap-3 py-2 hover:bg-[#FAF9F7] px-2 -mx-2 rounded-lg transition-colors"
                            >
                              <div className="w-11 h-11 rounded overflow-hidden shrink-0 bg-[#F4F1EC]">
                                <ResilientImage src={prod.images[0]} alt={prod.title} width={120} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-medium text-[#18211C] truncate">{prod.title}</p>
                                <p className="text-xs text-[#5A645E] tabular-nums">
                                  {formatPrice(prod.price, currency)} · {prod.categorySlug.replace(/-/g, ' ')}
                                </p>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-[#5A645E] py-2">
                        No instant matches for &ldquo;{searchQuery}&rdquo;. Press Enter for full search.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {searchHistory.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-[#5A645E] mb-2">Recent Searches</p>
                        <div className="flex flex-wrap gap-2">
                          {searchHistory.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onMouseDown={() => {
                                setSearchQuery(term);
                                navigate(`/search?q=${encodeURIComponent(term)}`);
                              }}
                              className="px-3 py-1.5 text-xs bg-[#FAF9F7] border border-[#E7E2DA] rounded-md text-[#18211C] hover:border-[#1F4E3D]"
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-medium text-[#5A645E] mb-2">Trending Searches</p>
                      <div className="flex flex-wrap gap-2">
                        {searchTrends
                          .filter((t) => t.active)
                          .slice(0, 8)
                          .map((trend) => (
                            <button
                              key={trend.id}
                              type="button"
                              onMouseDown={() => {
                                addSearchHistory(trend.term);
                                navigate(`/search?q=${encodeURIComponent(trend.term)}`);
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-[#EFF5F2] text-[#1F4E3D] rounded-md hover:bg-[#E1ECE6] transition-colors"
                            >
                              {trend.term}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              aria-label="Change delivery location"
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#18211C] bg-[#FAF9F7] border border-[#E7E2DA] rounded-lg"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1F4E3D]" />
              <span className="max-w-[72px] truncate">{selectedZone?.city || selectedPincode}</span>
            </button>

            <Link
              to="/search"
              aria-label="Search gifts"
              className="md:hidden p-2.5 text-[#18211C] hover:bg-[#FAF9F7] rounded-lg"
            >
              <Search className="w-5 h-5" />
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative p-2.5 text-[#18211C] hover:bg-[#FAF9F7] rounded-lg transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-semibold bg-[#A63D55] text-white rounded-full flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="hidden sm:flex p-2.5 text-[#18211C] hover:bg-[#FAF9F7] rounded-lg transition-colors"
            >
              <User className="w-5 h-5" />
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="tabular-nums font-semibold">({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Desktop Category Navigation + Mega Menu */}
        <div
          className="hidden lg:block border-t border-[#F4F1EC] relative"
          onMouseLeave={() => setActiveMegaCatId(null)}
        >
          <nav
            aria-label="Primary categories"
            className="max-w-[1360px] mx-auto px-6 flex items-center gap-6 overflow-x-auto no-scrollbar h-11"
          >
            {navCategories.map((cat) => {
              const isActive = location.pathname === `/category/${cat.slug}`;
              return (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  onMouseEnter={() => setActiveMegaCatId(cat.id)}
                  className={`text-[13px] font-medium whitespace-nowrap shrink-0 py-2.5 border-b-2 transition-colors ${
                    isActive
                      ? 'border-[#1F4E3D] text-[#1F4E3D]'
                      : 'border-transparent text-[#18211C] hover:text-[#1F4E3D] hover:border-[#1F4E3D]/40'
                  }`}
                >
                  {cat.name}
                </Link>
              );
            })}
          </nav>

          {/* Interactive Desktop Mega Menu */}
          {activeMegaCategory && (
            <div className="absolute left-0 right-0 top-full bg-white border-t border-b border-[#E7E2DA] shadow-xl z-50">
              <div className="max-w-[1360px] mx-auto px-6 py-7 grid grid-cols-12 gap-8">
                <div className="col-span-3 space-y-2 border-r border-[#F4F1EC] pr-6">
                  <p className="text-xs font-medium text-[#5A645E]">Collection</p>
                  <h3 className="font-display text-2xl font-semibold text-[#18211C]">
                    {activeMegaCategory.name}
                  </h3>
                  <p className="text-sm text-[#5A645E] leading-relaxed">
                    {activeMegaCategory.description}
                  </p>
                  <Link
                    to={`/category/${activeMegaCategory.slug}`}
                    onClick={() => setActiveMegaCatId(null)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#1F4E3D] hover:underline pt-2"
                  >
                    Shop all {activeMegaCategory.name}
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="col-span-4 space-y-3">
                  <p className="text-xs font-medium text-[#5A645E]">
                    {activeMegaSubs.length > 0 ? 'Explore Subcategories' : 'Popular Occasions'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {activeMegaSubs.length > 0
                      ? activeMegaSubs.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/category/${activeMegaCategory.slug}?sub=${sub.slug}`}
                            onClick={() => setActiveMegaCatId(null)}
                            className="text-sm text-[#18211C] hover:text-[#1F4E3D] py-1 transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))
                      : ['Birthday', 'Anniversary', 'Wedding', 'Housewarming', 'Festival', 'Corporate'].map((occ) => (
                          <Link
                            key={occ}
                            to={`/category/${activeMegaCategory.slug}?occasion=${encodeURIComponent(occ)}`}
                            onClick={() => setActiveMegaCatId(null)}
                            className="text-sm text-[#18211C] hover:text-[#1F4E3D] py-1 transition-colors"
                          >
                            {occ} Gifts
                          </Link>
                        ))}
                  </div>
                </div>

                <div className="col-span-5 grid grid-cols-2 gap-4">
                  {activeMegaFeatured.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug}`}
                      onClick={() => setActiveMegaCatId(null)}
                      className="group flex flex-col gap-2"
                    >
                      <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA]">
                        <ResilientImage
                          src={item.images[0]}
                          alt={item.title}
                          width={360}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <p className="text-sm font-medium text-[#18211C] line-clamp-1 group-hover:text-[#1F4E3D]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#5A645E] tabular-nums">{formatPrice(item.price, currency)}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-[86%] max-w-sm bg-white h-full overflow-y-auto flex flex-col shadow-2xl z-10">
            <div className="p-4 border-b border-[#E7E2DA] flex items-center justify-between">
              <span className="font-display text-2xl font-semibold text-[#18211C]">{settings.brandName}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 text-[#18211C] rounded-lg hover:bg-[#FAF9F7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-[#FAF9F7] border-b border-[#E7E2DA] space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLocationModalOpen(true);
                }}
                className="w-full flex items-center justify-between text-xs font-medium text-[#18211C] bg-white border border-[#E7E2DA] rounded-lg px-3 py-2.5"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1F4E3D]" />
                  {selectedZone ? `${selectedZone.city} (${selectedPincode})` : `PIN: ${selectedPincode}`}
                </span>
                <span className="text-[#1F4E3D]">Change</span>
              </button>

              <div className="flex items-center justify-between text-xs">
                <Link
                  to={user ? '/account' : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="font-semibold text-[#1F4E3D]"
                >
                  {user ? `Account (${user.displayName || 'Profile'})` : 'Sign In / Create Account'}
                </Link>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  aria-label="Currency"
                  className="bg-white border border-[#E7E2DA] rounded px-2 py-1 text-xs"
                >
                  <option value="INR">INR ₹</option>
                  <option value="USD">USD $</option>
                  <option value="AED">AED</option>
                </select>
              </div>
            </div>

            <div className="flex-1 divide-y divide-[#F4F1EC] px-4">
              {navCategories.map((cat) => {
                const subs = subcategoriesByParent[cat.id] || [];
                const expanded = expandedMobileCatId === cat.id;
                return (
                  <div key={cat.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="text-sm font-medium text-[#18211C] py-1 flex-1"
                      >
                        {cat.name}
                      </Link>
                      {subs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedMobileCatId(expanded ? null : cat.id)}
                          aria-label={`Toggle ${cat.name} subcategories`}
                          className="p-2 text-[#5A645E]"
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </div>
                    {expanded && subs.length > 0 && (
                      <div className="pl-3 pt-1 pb-2 space-y-1.5 border-l border-[#E7E2DA] ml-1">
                        {subs.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/category/${cat.slug}?sub=${sub.slug}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="block text-xs text-[#5A645E] py-1 hover:text-[#1F4E3D]"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-[#E7E2DA] space-y-2 text-sm">
              <Link
                to="/account?tab=reminders"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-[#18211C]"
              >
                My Gift Reminders
              </Link>
              <Link
                to="/page/corporate-gifting"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-[#18211C]"
              >
                Corporate Gifting
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 font-semibold text-[#1F4E3D]"
                >
                  Admin Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E7E2DA] h-14 px-2 grid grid-cols-5 items-center"
      >
        <Link to="/" className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#18211C]">
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link to="/category/all" className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#18211C]">
          <LayoutGrid className="w-4 h-4" />
          <span>Shop</span>
        </Link>
        <Link to="/search" className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#18211C]">
          <Search className="w-4 h-4" />
          <span>Search</span>
        </Link>
        <Link to="/wishlist" className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#18211C]">
          <Heart className="w-4 h-4" />
          <span>Saved</span>
        </Link>
        <Link to={user ? '/account' : '/login'} className="flex flex-col items-center justify-center gap-0.5 text-[11px] text-[#18211C]">
          <User className="w-4 h-4" />
          <span>{user ? 'Account' : 'Login'}</span>
        </Link>
      </nav>
    </>
  );
}
