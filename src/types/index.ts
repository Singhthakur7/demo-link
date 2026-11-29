export type CurrencyCode = 'INR' | 'USD' | 'AED';

export interface ProductVariant {
  label: string;
  priceDelta: number;
  weight?: string;
}

export interface RawCatalogProduct {
  name?: string;
  category?: string;
  price?: number | string;
  mrp?: number | string;
  description?: string;
  inclusions?: unknown;
  images?: unknown;
  url?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  subcategoryId?: string;
  subcategoryName?: string;
  images: string[];
  inclusions: string[];
  tags: string[];
  occasions: string[];
  recipients: string[];
  flowerType?: string;
  cakeFlavour?: string;
  variants: ProductVariant[];
  stock: number;
  inStock: boolean;
  published: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isPremium: boolean;
  showOnHomepage: boolean;
  sameDayEligible: boolean;
  midnightEligible: boolean;
  personalisable: boolean;
  requiresPhotoUpload: boolean;
  rating: number;
  reviewCount: number;
  highlights: string[];
  weight?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  bannerImage?: string;
  productCount?: number;
  parentId?: string;
  isSubcategory?: boolean;
  order: number;
  enabled: boolean;
  showInNav: boolean;
  megaMenuGroup?: string;
  seoTitle?: string;
  seoDescription?: string;
  updatedAt?: unknown;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
  desktopImage: string;
  mobileImage?: string;
  position: 'hero' | 'promo_mid' | 'festive' | 'corporate';
  priority: number;
  active: boolean;
  startDate?: string;
  endDate?: string;
  updatedAt?: unknown;
}

export interface HomepageSection {
  id: string;
  key: string;
  title: string;
  subtitle?: string;
  sectionType:
    | 'occasion_grid'
    | 'product_collection'
    | 'price_bands'
    | 'relationship_grid'
    | 'flower_grid'
    | 'cake_flavour_grid'
    | 'emotion_grid'
    | 'corporate_banner'
    | 'brand_strip'
    | 'reviews_strip'
    | 'trust_features'
    | 'seo_content'
    | 'faq_section'
    | 'newsletter';
  categorySlug?: string;
  ctaText?: string;
  ctaLink?: string;
  image?: string;
  order: number;
  enabled: boolean;
  limit?: number;
  layout?: string;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
  quantity: number;
  variantLabel?: string;
  categorySlug: string;
  sameDayEligible: boolean;
  midnightEligible: boolean;
  personalisationText?: string;
  personalisationPhotoUrl?: string;
  giftMessage?: string;
  recipientName?: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  status: 'active' | 'suspended';
  adminNotes?: string;
  totalOrders?: number;
  totalSpent?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
  id: string;
  uid: string;
  label?: string;
  recipientName: string;
  recipientPhone: string;
  apartment?: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  isDefault?: boolean;
  updatedAt?: unknown;
}

export interface GiftReminder {
  id: string;
  uid: string;
  occasion: 'Birthday' | 'Anniversary' | 'Wedding' | 'Festival' | 'Other';
  recipientName: string;
  date: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Payment Failed'
  | 'Refund Pending'
  | 'Refunded';

export type PaymentStatus =
  | 'Pending'
  | 'COD - Pay on Delivery'
  | 'Test Mode - Unverified'
  | 'Paid'
  | 'Payment Failed'
  | 'Refund Pending'
  | 'Refunded';

export interface OrderTimelineEvent {
  status: string;
  note: string;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: CartItem[];
  deliveryAddress: {
    recipientName: string;
    recipientPhone: string;
    apartment?: string;
    street: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  deliveryDate: string;
  deliverySlot: string;
  deliveryType?: string;
  deliveryNotes?: string;
  giftMessage?: string;
  senderName?: string;
  paymentMethod: 'cod' | 'razorpay' | 'test_mode';
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  couponCode?: string;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  tax: number;
  total: number;
  trackingNumber?: string;
  courierPartner?: string;
  internalNotes?: string;
  timeline?: OrderTimelineEvent[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed' | 'free_delivery';
  value: number;
  minPurchase: number;
  maxDiscount?: number;
  categorySlug?: string;
  active: boolean;
  usageLimit?: number;
  usedCount?: number;
  validFrom?: string;
  validUntil?: string;
  description?: string;
  updatedAt?: unknown;
}

export interface DeliveryZone {
  pincode: string;
  city: string;
  state: string;
  serviceable: boolean;
  deliveryFee: number;
  freeDeliveryAbove?: number;
  sameDayEligible: boolean;
  midnightEligible: boolean;
  fixedTimeEligible?: boolean;
  cutoffHour?: number;
  slots: string[];
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  productId: string;
  productTitle?: string;
  userId: string;
  userName: string;
  rating: number;
  text: string;
  imageUrl?: string;
  verifiedPurchase: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'hidden';
  featured?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  published: boolean;
  updatedAt?: unknown;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  order: number;
  enabled: boolean;
  updatedAt?: unknown;
}

export interface BrandItem {
  id: string;
  name: string;
  slug: string;
  tagline?: string;
  featured?: boolean;
  order: number;
  updatedAt?: unknown;
}

export interface SearchTrend {
  id: string;
  term: string;
  categorySlug?: string;
  priority: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  announcementText: string;
  supportPhone: string;
  supportEmail: string;
  address: string;
  taxRatePercent: number;
  codEnabled: boolean;
  testPaymentModeEnabled: boolean;
  razorpayConfigured: boolean;
  freeDeliveryThreshold: number;
  defaultDeliveryFee: number;
  midnightDeliveryFee: number;
  instagramUrl: string;
  facebookUrl: string;
  pinterestUrl: string;
  linkedinUrl: string;
  seoDefaultTitle: string;
  seoDefaultDescription: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  name?: string;
  role: 'super_admin' | 'catalog_manager' | 'order_manager';
  addedAt?: unknown;
}

export interface AdminActivityLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt?: unknown;
}
