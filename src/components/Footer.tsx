import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { subscribeNewsletter } from '../services/storefrontService';

export function Footer() {
  const { settings, categories, cmsPages, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const firstColumnCategories = categories.slice(0, 7);
  const secondColumnCategories = categories.slice(7, 14);
  const publishedPages = cmsPages.filter((p) => p.published);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubmitting(true);
    try {
      await subscribeNewsletter(email);
      setEmail('');
      showToast('Subscribed! Thank you for joining our updates.');
    } catch {
      showToast('Could not save subscription right now. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#FAF9F7] border-t border-[#E7E2DA] text-[#18211C] pb-20 lg:pb-0">
      <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand & Contact */}
        <div className="lg:col-span-4 space-y-4">
          <Link to="/" className="font-display text-3xl font-semibold text-[#18211C] block">
            {settings.brandName}
          </Link>
          <p className="text-sm text-[#5A645E] leading-relaxed max-w-sm">
            {settings.tagline}. Explore our complete catalog of decorations, celebration setups, and curated gifts.
          </p>
          <div className="space-y-2 text-sm text-[#5A645E] pt-1">
            <p className="flex items-start gap-2">
              <Phone className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" />
              <span>{settings.supportPhone}</span>
            </p>
            <p className="flex items-start gap-2">
              <Mail className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" />
              <span>{settings.supportEmail}</span>
            </p>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#1F4E3D] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
          </div>
        </div>

        {/* Dynamic Top Categories */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Categories</h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            <li>
              <Link to="/category/all" className="hover:text-[#1F4E3D] transition-colors">
                All Products
              </Link>
            </li>
            {firstColumnCategories.map((cat) => (
              <li key={cat.id}>
                <Link to={`/category/${cat.slug}`} className="hover:text-[#1F4E3D] transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* More Dynamic Categories */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">
            {secondColumnCategories.length > 0 ? 'More Collections' : 'Quick Links'}
          </h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            {secondColumnCategories.length > 0 ? (
              secondColumnCategories.map((cat) => (
                <li key={cat.id}>
                  <Link to={`/category/${cat.slug}`} className="hover:text-[#1F4E3D] transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))
            ) : (
              <>
                <li><Link to="/search" className="hover:text-[#1F4E3D]">Search Catalog</Link></li>
                <li><Link to="/wishlist" className="hover:text-[#1F4E3D]">Saved Wishlist</Link></li>
                <li><Link to="/cart" className="hover:text-[#1F4E3D]">Shopping Bag</Link></li>
                <li><Link to="/account" className="hover:text-[#1F4E3D]">My Account</Link></li>
              </>
            )}
          </ul>
        </div>

        {/* Account & Store Info */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Customer Care</h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            <li><Link to="/account" className="hover:text-[#1F4E3D]">Track Orders</Link></li>
            <li><Link to="/account?tab=reminders" className="hover:text-[#1F4E3D]">My Reminders</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#1F4E3D]">Wishlist</Link></li>
            {publishedPages.map((page) => (
              <li key={page.id}>
                <Link to={`/page/${page.slug}`} className="hover:text-[#1F4E3D]">
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Newsletter */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Stay Updated</h3>
          <p className="text-xs text-[#5A645E] leading-relaxed">
            New collections, seasonal decor inspiration, and exclusive offers.
          </p>
          <form onSubmit={handleSubscribe} className="space-y-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full px-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Legal & Payment Info */}
      <div className="border-t border-[#E7E2DA]">
        <div className="max-w-[1360px] mx-auto px-4 lg:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A645E]">
          <p>
            &copy; {new Date().getFullYear()} {settings.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1F4E3D]" />
              Cash on Delivery · UPI · Cards · Razorpay Ready
            </span>
            <Link to="/admin/login" className="hover:text-[#18211C]">
              Staff Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
