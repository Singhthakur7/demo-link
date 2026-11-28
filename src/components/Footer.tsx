import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { subscribeNewsletter } from '../services/storefrontService';

export function Footer() {
  const { settings, categories, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const popularCategories = categories
    .filter((c) => c.enabled && !c.isSubcategory)
    .slice(0, 7);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubmitting(true);
    try {
      await subscribeNewsletter(email);
      setEmail('');
      showToast('Welcome to Petal & Crumb! You are subscribed to seasonal drops.');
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
            {settings.tagline}. Hand-tied blooms, freshly baked eggless patisserie cakes, indoor greens, and keepsake hampers delivered across India.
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

        {/* Popular Categories */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Popular Categories</h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            {popularCategories.map((cat) => (
              <li key={cat.id}>
                <Link to={`/category/${cat.slug}`} className="hover:text-[#1F4E3D] transition-colors">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Occasions & Support */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Occasions</h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            {['Birthday', 'Anniversary', 'Wedding', 'Housewarming', 'Festival', 'Corporate'].map((occ) => (
              <li key={occ}>
                <Link
                  to={`/category/all?occasion=${encodeURIComponent(occ)}`}
                  className="hover:text-[#1F4E3D] transition-colors"
                >
                  {occ} Gifts
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Policies */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Policies &amp; Care</h3>
          <ul className="space-y-2 text-sm text-[#5A645E]">
            <li><Link to="/page/about-us" className="hover:text-[#1F4E3D]">About Us</Link></li>
            <li><Link to="/page/contact-us" className="hover:text-[#1F4E3D]">Contact Concierge</Link></li>
            <li><Link to="/page/corporate-gifting" className="hover:text-[#1F4E3D]">Corporate Gifting</Link></li>
            <li><Link to="/page/shipping-policy" className="hover:text-[#1F4E3D]">Shipping Policy</Link></li>
            <li><Link to="/page/cancellation-policy" className="hover:text-[#1F4E3D]">Cancellation Policy</Link></li>
            <li><Link to="/page/refund-policy" className="hover:text-[#1F4E3D]">Refund Guarantee</Link></li>
            <li><Link to="/page/privacy-policy" className="hover:text-[#1F4E3D]">Privacy Policy</Link></li>
            <li><Link to="/page/terms-conditions" className="hover:text-[#1F4E3D]">Terms &amp; Conditions</Link></li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-semibold text-[#18211C] font-sans">Atelier Dispatch</h3>
          <p className="text-xs text-[#5A645E] leading-relaxed">
            Seasonal floral drops, festive hamper previews, and occasion reminders.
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
