import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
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
import type {
  Address,
  AdminActivityLog,
  AdminUser,
  Banner,
  BrandItem,
  Category,
  CmsPage,
  Coupon,
  DeliveryZone,
  FaqItem,
  GiftReminder,
  HomepageSection,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
  SearchTrend,
  SiteSettings,
  UserProfile,
} from '../types';
import { generateSafeId } from '../utils/format';

export const BOOTSTRAP_ADMIN_EMAIL = 'shriyanshsingh7581@gmail.com';

export async function logAdminAction(
  action: string,
  entityType: string,
  entityId?: string,
  details?: string
) {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const id = generateSafeId('log');
  try {
    await setDoc(doc(db, 'adminActivityLogs', id), {
      id,
      adminUid: user.uid,
      adminEmail: user.email.slice(0, 160),
      action: action.slice(0, 120),
      entityType: entityType.slice(0, 60),
      ...(entityId ? { entityId: entityId.slice(0, 128) } : {}),
      ...(details ? { details: details.slice(0, 500) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Admin audit log skipped:', error);
  }
}

export async function seedFullStorefrontToFirestore(): Promise<void> {
  try {
    // Batch 1: Categories & Products
    const batch1 = writeBatch(db);
    for (const cat of SEED_CATEGORIES) {
      batch1.set(doc(db, 'categories', cat.id), {
        ...cat,
        updatedAt: serverTimestamp(),
      });
    }
    for (const prod of SEED_PRODUCTS) {
      batch1.set(doc(db, 'products', prod.id), {
        ...prod,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    // Batch 2: Banners, Homepage Sections, Delivery Zones, Coupons
    const batch2 = writeBatch(db);
    for (const banner of SEED_BANNERS) {
      batch2.set(doc(db, 'banners', banner.id), {
        ...banner,
        updatedAt: serverTimestamp(),
      });
    }
    for (const sec of SEED_HOMEPAGE_SECTIONS) {
      batch2.set(doc(db, 'homepageSections', sec.id), {
        ...sec,
        updatedAt: serverTimestamp(),
      });
    }
    for (const zone of SEED_DELIVERY_ZONES) {
      batch2.set(doc(db, 'deliveryZones', zone.pincode), {
        ...zone,
        updatedAt: serverTimestamp(),
      });
    }
    for (const cpn of SEED_COUPONS) {
      batch2.set(doc(db, 'coupons', cpn.id), {
        ...cpn,
        updatedAt: serverTimestamp(),
      });
    }
    await batch2.commit();

    // Batch 3: CMS Pages, FAQs, Brands, Search Trends, Reviews, Site Settings
    const batch3 = writeBatch(db);
    for (const page of SEED_CMS_PAGES) {
      batch3.set(doc(db, 'pages', page.id), {
        ...page,
        updatedAt: serverTimestamp(),
      });
    }
    for (const faq of SEED_FAQS) {
      batch3.set(doc(db, 'faqs', faq.id), {
        ...faq,
        updatedAt: serverTimestamp(),
      });
    }
    for (const brand of SEED_BRANDS) {
      batch3.set(doc(db, 'brands', brand.id), {
        ...brand,
        updatedAt: serverTimestamp(),
      });
    }
    for (const trend of SEED_SEARCH_TRENDS) {
      batch3.set(doc(db, 'searchTrends', trend.id), {
        ...trend,
        updatedAt: serverTimestamp(),
      });
    }
    for (const rev of SEED_REVIEWS) {
      batch3.set(doc(db, 'reviews', rev.id), {
        ...rev,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch3.set(doc(db, 'settings', 'site'), {
      key: 'site',
      data: DEFAULT_SITE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch3.commit();

    await logAdminAction('Seeded live storefront catalog', 'system', 'initial-seed', 'Populated products, categories, banners, delivery zones, coupons, CMS, and FAQs');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed-storefront');
  }
}

// Products CRUD
export async function saveProduct(product: Product, isNew: boolean): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const clean: Record<string, unknown> = {
      id: product.id.slice(0, 128),
      title: product.title.trim().slice(0, 180),
      slug: product.slug.trim().toLowerCase().slice(0, 180),
      sku: product.sku.trim().slice(0, 64),
      shortDescription: (product.shortDescription || '').slice(0, 360),
      description: (product.description || '').slice(0, 4000),
      price: Number(product.price) || 0,
      originalPrice: Number(product.originalPrice) || Number(product.price) || 0,
      discountPercent: Number(product.discountPercent) || 0,
      categoryId: (product.categoryId || '').slice(0, 128),
      categorySlug: product.categorySlug.slice(0, 128),
      subcategoryId: (product.subcategoryId || '').slice(0, 128),
      subcategoryName: (product.subcategoryName || '').slice(0, 128),
      images: (product.images || []).slice(0, 10),
      tags: (product.tags || []).slice(0, 15),
      occasions: (product.occasions || []).slice(0, 10),
      recipients: (product.recipients || []).slice(0, 10),
      flowerType: (product.flowerType || '').slice(0, 80),
      cakeFlavour: (product.cakeFlavour || '').slice(0, 80),
      variants: (product.variants || []).slice(0, 10),
      stock: Math.max(0, Number(product.stock) || 0),
      inStock: Boolean(product.inStock),
      published: Boolean(product.published),
      isBestseller: Boolean(product.isBestseller),
      isFeatured: Boolean(product.isFeatured),
      isNewArrival: Boolean(product.isNewArrival),
      isPremium: Boolean(product.isPremium),
      showOnHomepage: Boolean(product.showOnHomepage),
      sameDayEligible: Boolean(product.sameDayEligible),
      midnightEligible: Boolean(product.midnightEligible),
      personalisable: Boolean(product.personalisable),
      requiresPhotoUpload: Boolean(product.requiresPhotoUpload),
      rating: Math.min(5, Math.max(0, Number(product.rating) || 4.8)),
      reviewCount: Math.max(0, Number(product.reviewCount) || 0),
      highlights: (product.highlights || []).slice(0, 10),
      weight: (product.weight || '').slice(0, 60),
      seoTitle: (product.seoTitle || '').slice(0, 160),
      seoDescription: (product.seoDescription || '').slice(0, 320),
      seoKeywords: (product.seoKeywords || '').slice(0, 320),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      clean.createdAt = serverTimestamp();
      await setDoc(doc(db, 'products', product.id), clean);
    } else {
      const existingSnap = await getDoc(doc(db, 'products', product.id));
      clean.createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
      await setDoc(doc(db, 'products', product.id), clean);
    }
    await logAdminAction(isNew ? 'Created product' : 'Updated product', 'product', product.id, product.title);
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string, title?: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
    await logAdminAction('Deleted product', 'product', productId, title || productId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Categories CRUD
export async function saveCategory(cat: Category): Promise<void> {
  const path = `categories/${cat.id}`;
  try {
    await setDoc(doc(db, 'categories', cat.id), {
      id: cat.id.slice(0, 128),
      name: cat.name.trim().slice(0, 100),
      slug: cat.slug.trim().toLowerCase().slice(0, 120),
      description: (cat.description || '').slice(0, 600),
      image: (cat.image || '').slice(0, 500),
      bannerImage: (cat.bannerImage || '').slice(0, 500),
      parentId: (cat.parentId || '').slice(0, 128),
      isSubcategory: Boolean(cat.isSubcategory),
      order: Number(cat.order) || 0,
      enabled: Boolean(cat.enabled),
      showInNav: Boolean(cat.showInNav),
      megaMenuGroup: (cat.megaMenuGroup || '').slice(0, 80),
      seoTitle: (cat.seoTitle || '').slice(0, 160),
      seoDescription: (cat.seoDescription || '').slice(0, 320),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved category', 'category', cat.id, cat.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    await logAdminAction('Deleted category', 'category', categoryId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Banners CRUD
export async function saveBanner(banner: Banner): Promise<void> {
  const path = `banners/${banner.id}`;
  try {
    await setDoc(doc(db, 'banners', banner.id), {
      id: banner.id.slice(0, 128),
      title: banner.title.trim().slice(0, 160),
      subtitle: (banner.subtitle || '').slice(0, 320),
      ctaText: (banner.ctaText || 'Shop Now').slice(0, 60),
      ctaLink: (banner.ctaLink || '/category/all').slice(0, 300),
      desktopImage: banner.desktopImage.slice(0, 500),
      mobileImage: (banner.mobileImage || banner.desktopImage).slice(0, 500),
      position: banner.position,
      priority: Number(banner.priority) || 1,
      active: Boolean(banner.active),
      startDate: (banner.startDate || '').slice(0, 40),
      endDate: (banner.endDate || '').slice(0, 40),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved banner', 'banner', banner.id, banner.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBanner(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
    await logAdminAction('Deleted banner', 'banner', bannerId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Homepage Sections CRUD
export async function saveHomepageSection(section: HomepageSection): Promise<void> {
  const path = `homepageSections/${section.id}`;
  try {
    await setDoc(doc(db, 'homepageSections', section.id), {
      id: section.id.slice(0, 128),
      key: section.key.slice(0, 80),
      title: section.title.slice(0, 140),
      subtitle: (section.subtitle || '').slice(0, 280),
      sectionType: section.sectionType.slice(0, 60),
      categorySlug: (section.categorySlug || '').slice(0, 120),
      ctaText: (section.ctaText || '').slice(0, 60),
      ctaLink: (section.ctaLink || '').slice(0, 240),
      image: (section.image || '').slice(0, 500),
      order: Number(section.order) || 0,
      enabled: Boolean(section.enabled),
      limit: Math.min(50, Math.max(1, Number(section.limit) || 8)),
      layout: (section.layout || 'grid').slice(0, 40),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Updated homepage section', 'homepageSection', section.id, section.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHomepageSection(sectionId: string): Promise<void> {
  const path = `homepageSections/${sectionId}`;
  try {
    await deleteDoc(doc(db, 'homepageSections', sectionId));
    await logAdminAction('Deleted homepage section', 'homepageSection', sectionId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Coupons CRUD
export async function saveCoupon(coupon: Coupon): Promise<void> {
  const path = `coupons/${coupon.id}`;
  try {
    await setDoc(doc(db, 'coupons', coupon.id), {
      id: coupon.id.slice(0, 128),
      code: coupon.code.trim().toUpperCase().slice(0, 40),
      type: coupon.type,
      value: Math.max(0, Number(coupon.value) || 0),
      minPurchase: Math.max(0, Number(coupon.minPurchase) || 0),
      maxDiscount: Math.max(0, Number(coupon.maxDiscount) || 0),
      categorySlug: (coupon.categorySlug || '').slice(0, 120),
      active: Boolean(coupon.active),
      usageLimit: Math.max(0, Number(coupon.usageLimit) || 1000),
      usedCount: Math.max(0, Number(coupon.usedCount) || 0),
      validFrom: (coupon.validFrom || '').slice(0, 40),
      validUntil: (coupon.validUntil || '').slice(0, 40),
      description: (coupon.description || '').slice(0, 240),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved coupon', 'coupon', coupon.id, coupon.code);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCoupon(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
    await logAdminAction('Deleted coupon', 'coupon', couponId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Delivery Zones CRUD
export async function saveDeliveryZone(zone: DeliveryZone): Promise<void> {
  const cleanPin = zone.pincode.trim().replace(/[^a-zA-Z0-9-]/g, '').slice(0, 12);
  const path = `deliveryZones/${cleanPin}`;
  try {
    await setDoc(doc(db, 'deliveryZones', cleanPin), {
      pincode: cleanPin,
      city: zone.city.trim().slice(0, 80),
      state: zone.state.trim().slice(0, 80),
      serviceable: Boolean(zone.serviceable),
      deliveryFee: Math.max(0, Number(zone.deliveryFee) || 0),
      freeDeliveryAbove: Math.max(0, Number(zone.freeDeliveryAbove) || 1499),
      sameDayEligible: Boolean(zone.sameDayEligible),
      midnightEligible: Boolean(zone.midnightEligible),
      fixedTimeEligible: Boolean(zone.fixedTimeEligible),
      cutoffHour: Math.min(23, Math.max(0, Number(zone.cutoffHour) || 18)),
      slots: (zone.slots || []).slice(0, 12),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved delivery zone', 'deliveryZone', cleanPin, `${zone.city} (${cleanPin})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDeliveryZone(pincode: string): Promise<void> {
  const path = `deliveryZones/${pincode}`;
  try {
    await deleteDoc(doc(db, 'deliveryZones', pincode));
    await logAdminAction('Deleted delivery zone', 'deliveryZone', pincode);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// CMS Pages, FAQs, Brands, Search Trends, Settings
export async function saveCmsPage(page: CmsPage): Promise<void> {
  const path = `pages/${page.id}`;
  try {
    await setDoc(doc(db, 'pages', page.id), {
      id: page.id.slice(0, 128),
      slug: page.slug.trim().toLowerCase().slice(0, 128),
      title: page.title.trim().slice(0, 160),
      content: page.content.slice(0, 15000),
      seoTitle: (page.seoTitle || '').slice(0, 160),
      seoDescription: (page.seoDescription || '').slice(0, 320),
      published: Boolean(page.published),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Updated CMS page', 'cmsPage', page.id, page.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveFaq(faq: FaqItem): Promise<void> {
  const path = `faqs/${faq.id}`;
  try {
    await setDoc(doc(db, 'faqs', faq.id), {
      id: faq.id.slice(0, 128),
      question: faq.question.trim().slice(0, 300),
      answer: faq.answer.trim().slice(0, 2000),
      category: (faq.category || 'General').slice(0, 60),
      order: Number(faq.order) || 1,
      enabled: Boolean(faq.enabled),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved FAQ', 'faq', faq.id, faq.question.slice(0, 80));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFaq(faqId: string): Promise<void> {
  const path = `faqs/${faqId}`;
  try {
    await deleteDoc(doc(db, 'faqs', faqId));
    await logAdminAction('Deleted FAQ', 'faq', faqId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBrand(brand: BrandItem): Promise<void> {
  const path = `brands/${brand.id}`;
  try {
    await setDoc(doc(db, 'brands', brand.id), {
      id: brand.id.slice(0, 128),
      name: brand.name.trim().slice(0, 100),
      slug: brand.slug.trim().toLowerCase().slice(0, 120),
      tagline: (brand.tagline || '').slice(0, 200),
      featured: Boolean(brand.featured),
      order: Number(brand.order) || 1,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved brand', 'brand', brand.id, brand.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBrand(brandId: string): Promise<void> {
  const path = `brands/${brandId}`;
  try {
    await deleteDoc(doc(db, 'brands', brandId));
    await logAdminAction('Deleted brand', 'brand', brandId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSearchTrend(trend: SearchTrend): Promise<void> {
  const path = `searchTrends/${trend.id}`;
  try {
    await setDoc(doc(db, 'searchTrends', trend.id), {
      id: trend.id.slice(0, 128),
      term: trend.term.trim().slice(0, 80),
      categorySlug: (trend.categorySlug || '').slice(0, 120),
      priority: Number(trend.priority) || 1,
      active: Boolean(trend.active),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Saved search trend', 'searchTrend', trend.id, trend.term);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSearchTrend(trendId: string): Promise<void> {
  const path = `searchTrends/${trendId}`;
  try {
    await deleteDoc(doc(db, 'searchTrends', trendId));
    await logAdminAction('Deleted search trend', 'searchTrend', trendId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      key: 'site',
      data: settings,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Updated site settings', 'settings', 'site');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Newsletter
export async function subscribeNewsletter(email: string): Promise<void> {
  const id = generateSafeId('sub');
  const path = `newsletterSubscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      id,
      email: email.trim().toLowerCase().slice(0, 160),
      subscribedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Orders
export async function createOrder(order: Omit<Order, 'createdAt' | 'updatedAt'>): Promise<Order> {
  const path = `orders/${order.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: order.id.slice(0, 128),
      orderNumber: order.orderNumber.slice(0, 40),
      customerUid: order.customerUid,
      customerName: order.customerName.slice(0, 120),
      customerEmail: order.customerEmail.slice(0, 160),
      customerPhone: (order.customerPhone || '').slice(0, 30),
      items: order.items.slice(0, 50),
      deliveryAddress: order.deliveryAddress,
      deliveryDate: order.deliveryDate.slice(0, 30),
      deliverySlot: order.deliverySlot.slice(0, 80),
      deliveryType: (order.deliveryType || 'Standard').slice(0, 40),
      deliveryNotes: (order.deliveryNotes || '').slice(0, 400),
      giftMessage: (order.giftMessage || '').slice(0, 500),
      senderName: (order.senderName || '').slice(0, 120),
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: 'Pending',
      couponCode: (order.couponCode || '').slice(0, 40),
      subtotal: Number(order.subtotal) || 0,
      discount: Number(order.discount) || 0,
      deliveryCharge: Number(order.deliveryCharge) || 0,
      tax: Number(order.tax) || 0,
      total: Number(order.total) || 0,
      timeline: order.timeline || [
        {
          status: 'Pending',
          note: `Order placed via ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})`,
          timestamp: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'orders', order.id), payload);
    return { ...order, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  updates: {
    orderStatus: OrderStatus;
    paymentStatus: PaymentStatus;
    trackingNumber?: string;
    courierPartner?: string;
    internalNotes?: string;
    timelineNote?: string;
    existingTimeline?: { status: string; note: string; timestamp: string }[];
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    const timeline = [...(updates.existingTimeline || [])];
    if (updates.timelineNote) {
      timeline.push({
        status: updates.orderStatus,
        note: updates.timelineNote,
        timestamp: new Date().toISOString(),
      });
    }
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: updates.orderStatus,
      paymentStatus: updates.paymentStatus,
      trackingNumber: (updates.trackingNumber || '').slice(0, 80),
      courierPartner: (updates.courierPartner || '').slice(0, 80),
      internalNotes: (updates.internalNotes || '').slice(0, 1000),
      timeline: timeline.slice(-30),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(
      `Updated order status to ${updates.orderStatus}`,
      'order',
      orderId,
      `Payment: ${updates.paymentStatus}${updates.trackingNumber ? ` · Tracking: ${updates.trackingNumber}` : ''}`
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCustomerOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), where('customerUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Order)
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
        const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(collection(db, 'orders'));
    return snap.docs
      .map((d) => d.data() as Order)
      .sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number })?.seconds || 0;
        const tb = (b.createdAt as { seconds?: number })?.seconds || 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Reviews
export async function submitCustomerReview(params: {
  productId: string;
  productTitle: string;
  userId: string;
  userName: string;
  rating: number;
  text: string;
  imageUrl?: string;
}): Promise<void> {
  const id = generateSafeId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      productId: params.productId,
      productTitle: params.productTitle.slice(0, 180),
      userId: params.userId,
      userName: params.userName.slice(0, 120),
      rating: Math.min(5, Math.max(1, params.rating)),
      text: params.text.trim().slice(0, 1200),
      ...(params.imageUrl ? { imageUrl: params.imageUrl.slice(0, 500) } : {}),
      verifiedPurchase: false,
      status: 'pending',
      featured: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminModerateReview(
  reviewId: string,
  updates: { status: Review['status']; featured: boolean; verifiedPurchase: boolean }
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status: updates.status,
      featured: updates.featured,
      verifiedPurchase: updates.verifiedPurchase,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(`Moderated review (${updates.status})`, 'review', reviewId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
    await logAdminAction('Deleted review', 'review', reviewId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Addresses & Reminders
export async function saveAddress(uid: string, addr: Address): Promise<void> {
  const path = `users/${uid}/addresses/${addr.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'addresses', addr.id), {
      id: addr.id.slice(0, 128),
      uid,
      label: (addr.label || 'Home').slice(0, 60),
      recipientName: addr.recipientName.trim().slice(0, 120),
      recipientPhone: addr.recipientPhone.trim().slice(0, 24),
      apartment: (addr.apartment || '').slice(0, 140),
      street: addr.street.trim().slice(0, 220),
      landmark: (addr.landmark || '').slice(0, 140),
      city: addr.city.trim().slice(0, 80),
      state: addr.state.trim().slice(0, 80),
      pincode: addr.pincode.trim().slice(0, 12),
      country: (addr.country || 'India').slice(0, 80),
      isDefault: Boolean(addr.isDefault),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserAddresses(uid: string): Promise<Address[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'addresses'));
    return snap.docs.map((d) => d.data() as Address);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveReminder(uid: string, reminder: GiftReminder, isNew: boolean): Promise<void> {
  const path = `users/${uid}/reminders/${reminder.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: reminder.id.slice(0, 128),
      uid,
      occasion: reminder.occasion,
      recipientName: reminder.recipientName.trim().slice(0, 120),
      date: reminder.date.slice(0, 20),
      notes: (reminder.notes || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      payload.createdAt = serverTimestamp();
    } else {
      const existingSnap = await getDoc(doc(db, 'users', uid, 'reminders', reminder.id));
      payload.createdAt = existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp();
    }
    await setDoc(doc(db, 'users', uid, 'reminders', reminder.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteReminder(uid: string, reminderId: string): Promise<void> {
  const path = `users/${uid}/reminders/${reminderId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'reminders', reminderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserReminders(uid: string): Promise<GiftReminder[]> {
  const path = `users/${uid}/reminders`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'reminders'));
    return snap.docs.map((d) => d.data() as GiftReminder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Admin Customer & Admin Management
export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateCustomer(
  uid: string,
  updates: { status: 'active' | 'suspended'; adminNotes: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      status: updates.status,
      adminNotes: updates.adminNotes.slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction('Updated customer record', 'customer', uid, `Status: ${updates.status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => d.data() as AdminUser);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUser(adminUser: AdminUser): Promise<void> {
  const path = `admins/${adminUser.uid}`;
  try {
    await setDoc(doc(db, 'admins', adminUser.uid), {
      uid: adminUser.uid.trim().slice(0, 128),
      email: adminUser.email.trim().toLowerCase().slice(0, 160),
      name: (adminUser.name || '').trim().slice(0, 120),
      role: adminUser.role,
      addedAt: serverTimestamp(),
    });
    await logAdminAction('Added admin user', 'admin', adminUser.uid, `${adminUser.email} (${adminUser.role})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUser(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
    await logAdminAction('Removed admin user', 'admin', uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAdminLogs(): Promise<AdminActivityLog[]> {
  const path = 'adminActivityLogs';
  try {
    const q = query(collection(db, 'adminActivityLogs'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminActivityLog).slice(0, 100);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchNewsletterSubscribersAdmin(): Promise<{ id: string; email: string; subscribedAt?: unknown }[]> {
  const path = 'newsletterSubscribers';
  try {
    const snap = await getDocs(collection(db, 'newsletterSubscribers'));
    return snap.docs.map((d) => d.data() as { id: string; email: string; subscribedAt?: unknown });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const snap = await getDocs(collection(db, 'reviews'));
    return snap.docs.map((d) => d.data() as Review);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchWishlistInsightsAdmin(): Promise<{ uid: string; productIds: string[] }[]> {
  const path = 'wishlists';
  try {
    const snap = await getDocs(collection(db, 'wishlists'));
    return snap.docs.map((d) => d.data() as { uid: string; productIds: string[] });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
