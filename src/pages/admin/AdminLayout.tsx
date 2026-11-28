import React, { useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  ExternalLink,
  FileText,
  FolderTree,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MapPin,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { SeoHead } from '../../components/SeoHead';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Inventory', icon: Package },
  { to: '/admin/categories', label: 'Categories & Subs', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders Control', icon: ShoppingCart },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/banners', label: 'Banners', icon: Image },
  { to: '/admin/homepage', label: 'Homepage Builder', icon: LayoutTemplate },
  { to: '/admin/coupons', label: 'Coupons & Promos', icon: Tag },
  { to: '/admin/delivery', label: 'Delivery Zones & Slots', icon: MapPin },
  { to: '/admin/reviews', label: 'Customer Reviews', icon: Star },
  { to: '/admin/cms', label: 'CMS, FAQs & SEO', icon: FileText },
  { to: '/admin/brands', label: 'Brands & Search Trends', icon: Award },
  { to: '/admin/insights', label: 'Newsletter & Insights', icon: BarChart3 },
  { to: '/admin/settings', label: 'Store Settings', icon: Settings },
  { to: '/admin/admins', label: 'Admins & Audit Logs', icon: Activity },
];

export function AdminLayout() {
  const { user, isAdmin, adminRecord, authReady, logout } = useAuth();
  const { isLiveFirestoreSeeded, seedingDatabase, seedDatabaseNow, settings } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] text-sm text-[#5A645E]">
        Verifying administrator authorization...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#18211C] text-white">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <div>
          <Link to="/admin" className="font-display text-2xl font-semibold text-white">
            {settings.brandName}
          </Link>
          <p className="text-[11px] text-white/60 mt-0.5 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-[#7CC7A9]" />
            {adminRecord?.role?.replace('_', ' ') || 'Admin Console'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-[#1F4E3D] text-white'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2 text-xs">
        <p className="text-white/60 truncate">{user.email}</p>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Storefront
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3 py-2 bg-white/10 hover:bg-[#A63D55] rounded-lg text-white"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex">
      <SeoHead title="Admin Dashboard" description="Petal & Crumb E-Commerce Management Console" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82%] h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-[#E7E2DA] px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-2 text-[#18211C] hover:bg-[#FAF9F7] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-[#18211C]">Commerce Control Panel</span>
          </div>

          <div className="flex items-center gap-3">
            {!isLiveFirestoreSeeded && (
              <button
                type="button"
                disabled={seedingDatabase}
                onClick={() => void seedDatabaseNow()}
                className="px-3 py-1.5 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60"
              >
                {seedingDatabase ? 'Seeding Firebase...' : 'Seed Catalog to Firebase'}
              </button>
            )}
            <Link
              to="/admin/products?new=1"
              className="px-3.5 py-1.5 text-xs font-medium bg-[#18211C] text-white rounded-lg hover:bg-[#1F4E3D] whitespace-nowrap"
            >
              + Add Product
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
