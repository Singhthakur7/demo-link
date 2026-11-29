import type { SiteSettings } from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: 'Petal & Crumb',
  tagline: 'Celebrations, Decor & Curated Gifting',
  announcementText: 'Complimentary standard delivery on orders above ₹1,499',
  supportPhone: '+91 1800-120-4590',
  supportEmail: 'care@petalandcrumb.in',
  address: 'New Delhi, India',
  taxRatePercent: 5,
  codEnabled: true,
  testPaymentModeEnabled: true,
  razorpayConfigured: false,
  freeDeliveryThreshold: 1499,
  defaultDeliveryFee: 149,
  midnightDeliveryFee: 249,
  instagramUrl: 'https://instagram.com',
  facebookUrl: 'https://facebook.com',
  pinterestUrl: 'https://pinterest.com',
  linkedinUrl: 'https://linkedin.com',
  seoDefaultTitle: 'Petal & Crumb — Curated Celebrations, Decor & Gifts',
  seoDefaultDescription:
    'Explore curated decorations, celebration setups, flowers, cakes, and gifts delivered across India.',
};
