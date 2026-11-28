import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_BANNERS,
  SEED_BRANDS,
  SEED_CATEGORIES,
  SEED_CMS_PAGES,
  SEED_COUPONS,
  SEED_DELIVERY_ZONES,
  SEED_FAQS,
  SEED_HOMEPAGE_SECTIONS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SEARCH_TRENDS,
} from '../data/seedCatalog';
import { seedFullStorefrontToFirestore } from '../services/storefrontService';
import type {
  Banner,
  BrandItem,
  CartItem,
  Category,
  CmsPage,
  Coupon,
  CurrencyCode,
  DeliveryZone,
  FaqItem,
  HomepageSection,
  Product,
  Review,
  SearchTrend,
  SiteSettings,
} from '../types';

const GUEST_CART_KEY = 'pc_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'pc_guest_wishlist_v1';
const PINCODE_KEY = 'pc_selected_pincode_v1';
const CURRENCY_KEY = 'pc_currency_v1';
const SEARCH_HISTORY_KEY = 'pc_search_history_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  homepageSections: HomepageSection[];
  coupons: Coupon[];
  deliveryZones: DeliveryZone[];
  cmsPages: CmsPage[];
  faqs: FaqItem[];
  brands: BrandItem[];
  searchTrends: SearchTrend[];
  approvedReviews: Review[];
  settings: SiteSettings;
  loadingCatalog: boolean;
  isLiveFirestoreSeeded: boolean;
  seedingDatabase: boolean;
  seedDatabaseNow: () => Promise<void>;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCouponCode: string;
  appliedCoupon: Coupon | null;
  cartDiscount: number;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'key'>) => void;
  removeFromCart: (key: string) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;

  // Wishlist
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;

  // Delivery location & Currency
  selectedPincode: string;
  selectedZone: DeliveryZone | null;
  setSelectedPincode: (pin: string) => void;
  locationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;

  // Search history & Quick view
  searchHistory: string[];
  addSearchHistory: (term: string) => void;
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, authReady } = useAuth();

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbBanners, setDbBanners] = useState<Banner[]>([]);
  const [dbSections, setDbSections] = useState<HomepageSection[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [dbZones, setDbZones] = useState<DeliveryZone[]>([]);
  const [dbPages, setDbPages] = useState<CmsPage[]>([]);
  const [dbFaqs, setDbFaqs] = useState<FaqItem[]>([]);
  const [dbBrands, setDbBrands] = useState<BrandItem[]>([]);
  const [dbTrends, setDbTrends] = useState<SearchTrend[]>([]);
  const [dbReviews, setDbReviews] = useState<Review[]>([]);
  const [dbSettings, setDbSettings] = useState<SiteSettings | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [seedingDatabase, setSeedingDatabase] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedPincode, setSelectedPincodeState] = useState<string>(() => {
    try {
      return localStorage.getItem(PINCODE_KEY) || '110001';
    } catch {
      return '110001';
    }
  });
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY) as CurrencyCode;
      return saved === 'USD' || saved === 'AED' ? saved : 'INR';
    } catch {
      return 'INR';
    }
  });

  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(SEARCH_HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const autoSeededRef = useRef(false);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Real-time Firestore subscriptions for public storefront collections
  useEffect(() => {
    let loadedProducts = false;

    const unsubs = [
      onSnapshot(
        collection(db, 'products'),
        (snap) => {
          setDbProducts(snap.docs.map((d) => d.data() as Product));
          if (!loadedProducts) {
            loadedProducts = true;
            setLoadingCatalog(false);
          }
        },
        (err) => {
          console.warn('Products listener fallback:', err.message);
          setLoadingCatalog(false);
        }
      ),
      onSnapshot(
        collection(db, 'categories'),
        (snap) => setDbCategories(snap.docs.map((d) => d.data() as Category).sort((a, b) => a.order - b.order)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'banners'),
        (snap) => setDbBanners(snap.docs.map((d) => d.data() as Banner).sort((a, b) => a.priority - b.priority)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'homepageSections'),
        (snap) => setDbSections(snap.docs.map((d) => d.data() as HomepageSection).sort((a, b) => a.order - b.order)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'coupons'),
        (snap) => setDbCoupons(snap.docs.map((d) => d.data() as Coupon)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'deliveryZones'),
        (snap) => setDbZones(snap.docs.map((d) => d.data() as DeliveryZone)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'pages'),
        (snap) => setDbPages(snap.docs.map((d) => d.data() as CmsPage)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'faqs'),
        (snap) => setDbFaqs(snap.docs.map((d) => d.data() as FaqItem).sort((a, b) => a.order - b.order)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'brands'),
        (snap) => setDbBrands(snap.docs.map((d) => d.data() as BrandItem).sort((a, b) => a.order - b.order)),
        () => {}
      ),
      onSnapshot(
        collection(db, 'searchTrends'),
        (snap) => setDbTrends(snap.docs.map((d) => d.data() as SearchTrend).sort((a, b) => a.priority - b.priority)),
        () => {}
      ),
      onSnapshot(
        query(collection(db, 'reviews'), where('status', '==', 'approved')),
        (snap) => setDbReviews(snap.docs.map((d) => d.data() as Review)),
        () => {}
      ),
      onSnapshot(
        doc(db, 'settings', 'site'),
        (snap) => {
          if (snap.exists() && snap.data()?.data) {
            setDbSettings({ ...DEFAULT_SITE_SETTINGS, ...(snap.data().data as Partial<SiteSettings>) });
          }
        },
        () => {}
      ),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  const isLiveFirestoreSeeded = dbProducts.length > 0;

  const seedDatabaseNow = useCallback(async () => {
    setSeedingDatabase(true);
    try {
      await seedFullStorefrontToFirestore();
      showToast('Live Firebase catalog initialized with products, categories, zones & coupons.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to initialize database.', 'error');
    } finally {
      setSeedingDatabase(false);
    }
  }, [showToast]);

  // Automatically populate Firestore on first verified admin sign-in when database is empty
  useEffect(() => {
    if (authReady && isAdmin && !loadingCatalog && dbProducts.length === 0 && !autoSeededRef.current) {
      autoSeededRef.current = true;
      void seedDatabaseNow();
    }
  }, [authReady, isAdmin, loadingCatalog, dbProducts.length, seedDatabaseNow]);

  // Sync Guest Cart & Wishlist with Firestore upon customer login
  useEffect(() => {
    if (!authReady || !user) return;
    const syncPrivateCartAndWishlist = async () => {
      try {
        const cartRef = doc(db, 'carts', user.uid);
        const cartSnap = await getDoc(cartRef);
        const remoteItems: CartItem[] = cartSnap.exists() ? (cartSnap.data().items || []) : [];

        // Merge local guest cart with remote cart
        setCart((localItems) => {
          const map = new Map<string, CartItem>();
          for (const item of remoteItems) map.set(item.key, item);
          for (const item of localItems) {
            const existing = map.get(item.key);
            if (existing) {
              map.set(item.key, { ...existing, quantity: Math.min(20, existing.quantity + item.quantity) });
            } else {
              map.set(item.key, item);
            }
          }
          const merged = Array.from(map.values()).slice(0, 50);
          void setDoc(cartRef, {
            uid: user.uid,
            items: merged,
            couponCode: appliedCouponCode,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          localStorage.removeItem(GUEST_CART_KEY);
          return merged;
        });

        const wishRef = doc(db, 'wishlists', user.uid);
        const wishSnap = await getDoc(wishRef);
        const remoteWish: string[] = wishSnap.exists() ? (wishSnap.data().productIds || []) : [];
        setWishlistIds((localWish) => {
          const merged = Array.from(new Set([...remoteWish, ...localWish])).slice(0, 100);
          void setDoc(wishRef, {
            uid: user.uid,
            productIds: merged,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
          localStorage.removeItem(GUEST_WISHLIST_KEY);
          return merged;
        });
      } catch (err) {
        console.warn('Cart/Wishlist sync skipped:', err);
      }
    };
    void syncPrivateCartAndWishlist();
  }, [authReady, user]);

  // Resolved live collections (live Firestore takes full precedence once seeded)
  const products = dbProducts.length > 0 ? dbProducts : SEED_PRODUCTS;
  const categories = dbCategories.length > 0 ? dbCategories : SEED_CATEGORIES;
  const banners = dbBanners.length > 0 ? dbBanners : SEED_BANNERS;
  const homepageSections = dbSections.length > 0 ? dbSections : SEED_HOMEPAGE_SECTIONS;
  const coupons = dbCoupons.length > 0 ? dbCoupons : SEED_COUPONS;
  const deliveryZones = dbZones.length > 0 ? dbZones : SEED_DELIVERY_ZONES;
  const cmsPages = dbPages.length > 0 ? dbPages : SEED_CMS_PAGES;
  const faqs = dbFaqs.length > 0 ? dbFaqs : SEED_FAQS;
  const brands = dbBrands.length > 0 ? dbBrands : SEED_BRANDS;
  const searchTrends = dbTrends.length > 0 ? dbTrends : SEED_SEARCH_TRENDS;
  const approvedReviews = dbReviews.length > 0 ? dbReviews : SEED_REVIEWS;
  const settings = dbSettings || DEFAULT_SITE_SETTINGS;

  const persistCart = useCallback(
    (nextItems: CartItem[], nextCoupon = appliedCouponCode) => {
      if (user) {
        void setDoc(doc(db, 'carts', user.uid), {
          uid: user.uid,
          items: nextItems.slice(0, 50),
          couponCode: nextCoupon.slice(0, 40),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else {
        try {
          localStorage.setItem(GUEST_CART_KEY, JSON.stringify(nextItems));
        } catch {
          // ignore quota error
        }
      }
    },
    [user, appliedCouponCode]
  );

  const addToCart = useCallback(
    (item: Omit<CartItem, 'key'>) => {
      const key = `${item.productId}::${item.variantLabel || 'default'}::${item.personalisationText || ''}::${item.personalisationPhotoUrl || ''}`;
      setCart((prev) => {
        const existingIdx = prev.findIndex((c) => c.key === key);
        let next: CartItem[];
        if (existingIdx >= 0) {
          next = prev.map((c, idx) =>
            idx === existingIdx ? { ...c, quantity: Math.min(20, c.quantity + item.quantity) } : c
          );
        } else {
          next = [...prev, { ...item, key }];
        }
        persistCart(next);
        return next;
      });
      showToast(`Added "${item.title}" to your bag`);
    },
    [persistCart, showToast]
  );

  const removeFromCart = useCallback(
    (key: string) => {
      setCart((prev) => {
        const next = prev.filter((c) => c.key !== key);
        persistCart(next);
        return next;
      });
    },
    [persistCart]
  );

  const updateCartQuantity = useCallback(
    (key: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(key);
        return;
      }
      setCart((prev) => {
        const next = prev.map((c) => (c.key === key ? { ...c, quantity: Math.min(20, quantity) } : c));
        persistCart(next);
        return next;
      });
    },
    [persistCart, removeFromCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCouponCode('');
    persistCart([], '');
  }, [persistCart]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, i) => sum + i.price * i.quantity, 0), [cart]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    return coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase() && c.active) || null;
  }, [appliedCouponCode, coupons]);

  const cartDiscount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal < appliedCoupon.minPurchase) return 0;
    if (appliedCoupon.categorySlug) {
      const eligibleSum = cart
        .filter((item) => item.categorySlug === appliedCoupon.categorySlug)
        .reduce((sum, item) => sum + item.price * item.quantity, 0);
      if (eligibleSum <= 0) return 0;
      if (appliedCoupon.type === 'percentage') {
        const raw = Math.round((eligibleSum * appliedCoupon.value) / 100);
        return appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
      }
      return Math.min(eligibleSum, appliedCoupon.value);
    }
    if (appliedCoupon.type === 'percentage') {
      const raw = Math.round((cartSubtotal * appliedCoupon.value) / 100);
      return appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
    }
    if (appliedCoupon.type === 'fixed') {
      return Math.min(cartSubtotal, appliedCoupon.value);
    }
    return 0;
  }, [appliedCoupon, cart, cartSubtotal]);

  const applyCoupon = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      const found = coupons.find((c) => c.code.toUpperCase() === normalized);
      if (!found || !found.active) {
        return { ok: false, message: 'Invalid or expired coupon code.' };
      }
      if (found.validUntil && new Date(found.validUntil) < new Date()) {
        return { ok: false, message: 'This coupon has expired.' };
      }
      if (found.usageLimit && (found.usedCount || 0) >= found.usageLimit) {
        return { ok: false, message: 'This coupon has reached its redemption limit.' };
      }
      if (cartSubtotal < found.minPurchase) {
        return { ok: false, message: `Minimum order of ₹${found.minPurchase} required for ${found.code}.` };
      }
      if (found.categorySlug && !cart.some((i) => i.categorySlug === found.categorySlug)) {
        return { ok: false, message: `Coupon ${found.code} applies to ${found.categorySlug} items only.` };
      }
      setAppliedCouponCode(found.code);
      persistCart(cart, found.code);
      showToast(`Coupon ${found.code} applied!`);
      return { ok: true, message: found.description || `Coupon ${found.code} applied.` };
    },
    [coupons, cartSubtotal, cart, persistCart, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode('');
    persistCart(cart, '');
  }, [cart, persistCart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev].slice(0, 100);
        if (user) {
          void setDoc(doc(db, 'wishlists', user.uid), {
            uid: user.uid,
            productIds: next,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        } else {
          try {
            localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
        }
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', 'info');
        return next;
      });
    },
    [user, showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const setSelectedPincode = useCallback((pin: string) => {
    const clean = pin.trim().slice(0, 10);
    setSelectedPincodeState(clean);
    try {
      localStorage.setItem(PINCODE_KEY, clean);
    } catch {
      // ignore
    }
  }, []);

  const selectedZone = useMemo(
    () => deliveryZones.find((z) => z.pincode === selectedPincode) || null,
    [deliveryZones, selectedPincode]
  );

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CURRENCY_KEY, c);
    } catch {
      // ignore
    }
  }, []);

  const addSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        banners,
        homepageSections,
        coupons,
        deliveryZones,
        cmsPages,
        faqs,
        brands,
        searchTrends,
        approvedReviews,
        settings,
        loadingCatalog,
        isLiveFirestoreSeeded,
        seedingDatabase,
        seedDatabaseNow,
        cart,
        cartCount,
        cartSubtotal,
        appliedCouponCode,
        appliedCoupon,
        cartDiscount,
        cartDrawerOpen,
        setCartDrawerOpen,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        applyCoupon,
        removeCoupon,
        wishlistIds,
        isWishlisted,
        toggleWishlist,
        selectedPincode,
        selectedZone,
        setSelectedPincode,
        locationModalOpen,
        setLocationModalOpen,
        currency,
        setCurrency,
        searchHistory,
        addSearchHistory,
        quickViewProduct,
        setQuickViewProduct,
        toasts,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
