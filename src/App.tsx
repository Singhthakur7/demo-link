/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Link, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { LocationModal } from './components/LocationModal';
import { QuickViewModal } from './components/QuickViewModal';
import { ToastStack } from './components/ToastStack';

import { HomePage } from './pages/HomePage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { WishlistPage } from './pages/WishlistPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { CmsPageView } from './pages/CmsPage';

const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminOverview = lazy(() =>
  import('./pages/admin/AdminOverview').then((m) => ({ default: m.AdminOverview }))
);
const AdminProducts = lazy(() =>
  import('./pages/admin/AdminProducts').then((m) => ({ default: m.AdminProducts }))
);
const AdminOrders = lazy(() =>
  import('./pages/admin/AdminOrdersAndCustomers').then((m) => ({ default: m.AdminOrders }))
);
const AdminCustomers = lazy(() =>
  import('./pages/admin/AdminOrdersAndCustomers').then((m) => ({ default: m.AdminCustomers }))
);
const AdminCategories = lazy(() =>
  import('./pages/admin/AdminCatalogTools').then((m) => ({ default: m.AdminCategories }))
);
const AdminBanners = lazy(() =>
  import('./pages/admin/AdminCatalogTools').then((m) => ({ default: m.AdminBanners }))
);
const AdminHomepageBuilder = lazy(() =>
  import('./pages/admin/AdminCatalogTools').then((m) => ({ default: m.AdminHomepageBuilder }))
);
const AdminCoupons = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminCoupons }))
);
const AdminDeliveryZones = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminDeliveryZones }))
);
const AdminReviews = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminReviews }))
);
const AdminCmsAndSeo = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminCmsAndSeo }))
);
const AdminBrandsAndTrends = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminBrandsAndTrends }))
);
const AdminInsights = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminInsights }))
);
const AdminSettings = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminSettings }))
);
const AdminUsersAndLogs = lazy(() =>
  import('./pages/admin/AdminOperations').then((m) => ({ default: m.AdminUsersAndLogs }))
);

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

function StorefrontLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#18211C]">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <LocationModal />
      <QuickViewModal />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A27435]">404 — Page Not Found</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#18211C]">
        We couldn&apos;t find that gift page.
      </h1>
      <p className="text-sm text-[#5A645E]">
        The link you followed may have expired or been moved. Browse our curated blooms, artisan cakes, and hampers instead.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173B2E]"
        >
          Return Home
        </Link>
        <Link
          to="/category/all"
          className="px-5 py-2.5 text-sm font-medium border border-[#E7E2DA] text-[#18211C] rounded-lg hover:border-[#1F4E3D]"
        >
          Explore All Gifts
        </Link>
      </div>
    </div>
  );
}

function AdminLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] text-sm text-[#5A645E]">
      Loading admin workspace...
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <StoreProvider>
            <ScrollToTop />
            <Routes>
              {/* Public & Customer Storefront Routes */}
              <Route element={<StorefrontLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/category/:slug" element={<CategoryPage />} />
                <Route path="/search" element={<CategoryPage isSearchMode />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/login" element={<AuthPage mode="login" />} />
                <Route path="/signup" element={<AuthPage mode="signup" />} />
                <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
                <Route path="/admin/login" element={<AuthPage mode="admin_login" />} />
                <Route path="/page/:slug" element={<CmsPageView />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Protected Admin Routes (Code-Split) */}
              <Route
                path="/admin"
                element={
                  <Suspense fallback={<AdminLoadingFallback />}>
                    <AdminLayout />
                  </Suspense>
                }
              >
                <Route
                  index
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminOverview />
                    </Suspense>
                  }
                />
                <Route
                  path="products"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminProducts />
                    </Suspense>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminCategories />
                    </Suspense>
                  }
                />
                <Route
                  path="orders"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminOrders />
                    </Suspense>
                  }
                />
                <Route
                  path="customers"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminCustomers />
                    </Suspense>
                  }
                />
                <Route
                  path="banners"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminBanners />
                    </Suspense>
                  }
                />
                <Route
                  path="homepage"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminHomepageBuilder />
                    </Suspense>
                  }
                />
                <Route
                  path="coupons"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminCoupons />
                    </Suspense>
                  }
                />
                <Route
                  path="delivery"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminDeliveryZones />
                    </Suspense>
                  }
                />
                <Route
                  path="reviews"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminReviews />
                    </Suspense>
                  }
                />
                <Route
                  path="cms"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminCmsAndSeo />
                    </Suspense>
                  }
                />
                <Route
                  path="brands"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminBrandsAndTrends />
                    </Suspense>
                  }
                />
                <Route
                  path="insights"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminInsights />
                    </Suspense>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminSettings />
                    </Suspense>
                  }
                />
                <Route
                  path="admins"
                  element={
                    <Suspense fallback={<AdminLoadingFallback />}>
                      <AdminUsersAndLogs />
                    </Suspense>
                  }
                />
              </Route>
            </Routes>
            <ToastStack />
          </StoreProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
