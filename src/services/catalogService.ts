import type { Category, Product, RawCatalogProduct } from '../types';
import { slugify } from '../utils/format';

export interface LoadedCatalog {
  products: Product[];
  categories: Category[];
}

let cachedCatalog: LoadedCatalog | null = null;
let inflightPromise: Promise<LoadedCatalog> | null = null;

function parseInrAmount(value: number | string | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9.]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0;
  }
  return 0;
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      const trimmed = entry.trim();
      if (trimmed) out.push(trimmed);
    }
  }
  return out;
}

function extractSlugFromUrl(url: string | undefined, fallbackName: string, index: number): string {
  if (typeof url === 'string' && url.trim()) {
    try {
      const parsed = new URL(url.trim(), 'https://catalog.local');
      const segments = parsed.pathname
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      const lastSegment = segments[segments.length - 1];
      if (lastSegment) {
        const cleaned = slugify(decodeURIComponent(lastSegment).replace(/\.(html?|php|aspx?)$/i, ''));
        if (cleaned) return cleaned;
      }
    } catch {
      const parts = url
        .trim()
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) {
        const cleaned = slugify(last.replace(/\.(html?|php|aspx?)$/i, ''));
        if (cleaned) return cleaned;
      }
    }
  }
  const fromName = slugify(fallbackName);
  return fromName || `product-${index + 1}`;
}

function stableShortHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).slice(0, 6);
}

function buildShortDescription(description: string, inclusions: string[], categoryName: string): string {
  if (description) {
    const clean = description.replace(/\s+/g, ' ').trim();
    return clean.length > 165 ? `${clean.slice(0, 162).trimEnd()}...` : clean;
  }
  if (inclusions.length > 0) {
    const summary = inclusions.slice(0, 3).join(' · ');
    return summary.length > 165 ? `${summary.slice(0, 162).trimEnd()}...` : summary;
  }
  return categoryName;
}

export function normalizeCatalogData(rawItems: RawCatalogProduct[]): LoadedCatalog {
  const usedSlugs = new Set<string>();
  const products: Product[] = [];
  const categoryMap = new Map<
    string,
    { name: string; slug: string; count: number; firstImage: string }
  >();

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || typeof item !== 'object') continue;

    const title = typeof item.name === 'string' ? item.name.trim() : '';
    if (!title) continue;

    const categoryName =
      typeof item.category === 'string' && item.category.trim()
        ? item.category.trim()
        : 'Decorations';
    const categorySlug = slugify(categoryName) || 'decorations';

    const price = parseInrAmount(item.price);
    const parsedMrp = parseInrAmount(item.mrp);
    const originalPrice = parsedMrp > price ? parsedMrp : price;
    const discountPercent =
      originalPrice > price && originalPrice > 0
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    const description = typeof item.description === 'string' ? item.description.trim() : '';
    const inclusions = normalizeStringArray(item.inclusions);
    const images = normalizeStringArray(item.images);

    // Derive deterministic unique id & slug solely from url (or name fallback) without exposing url
    let baseSlug = extractSlugFromUrl(item.url, title, i).slice(0, 140);
    let uniqueSlug = baseSlug;
    if (usedSlugs.has(uniqueSlug)) {
      const suffix = item.url ? stableShortHash(item.url) : String(i + 1);
      uniqueSlug = `${baseSlug}-${suffix}`;
      let counter = 2;
      while (usedSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${suffix}-${counter++}`;
      }
    }
    usedSlugs.add(uniqueSlug);

    const productId = uniqueSlug;
    const catId = `cat-${categorySlug}`;

    products.push({
      id: productId,
      title,
      slug: uniqueSlug,
      sku: `SKU-${String(i + 1).padStart(4, '0')}`,
      shortDescription: buildShortDescription(description, inclusions, categoryName),
      description,
      price,
      originalPrice,
      discountPercent,
      categoryId: catId,
      categoryName,
      categorySlug,
      images,
      inclusions,
      highlights: inclusions,
      tags: [],
      occasions: [],
      recipients: [],
      variants: [],
      stock: 100,
      inStock: true,
      published: true,
      isBestseller: discountPercent >= 20 || i < 16,
      isFeatured: images.length > 0 && i < 12,
      isNewArrival: false,
      isPremium: price >= 3500,
      showOnHomepage: true,
      sameDayEligible: true,
      midnightEligible: false,
      personalisable: false,
      requiresPhotoUpload: false,
      rating: 0,
      reviewCount: 0,
    });

    const existingCat = categoryMap.get(categorySlug);
    if (existingCat) {
      existingCat.count += 1;
      if (!existingCat.firstImage && images[0]) {
        existingCat.firstImage = images[0];
      }
    } else {
      categoryMap.set(categorySlug, {
        name: categoryName,
        slug: categorySlug,
        count: 1,
        firstImage: images[0] || '',
      });
    }
  }

  const categories: Category[] = Array.from(categoryMap.values())
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((entry, idx) => ({
      id: `cat-${entry.slug}`,
      name: entry.name,
      slug: entry.slug,
      description: `Explore ${entry.count.toLocaleString('en-IN')} curated ${entry.name.toLowerCase()} options.`,
      image: entry.firstImage,
      bannerImage: entry.firstImage,
      productCount: entry.count,
      order: idx + 1,
      enabled: true,
      showInNav: true,
    }));

  return { products, categories };
}

export async function fetchCatalogFromJson(forceReload = false): Promise<LoadedCatalog> {
  if (!forceReload && cachedCatalog) {
    return cachedCatalog;
  }
  if (!forceReload && inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    const response = await fetch('/all_products.json', {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(
        `Could not load /all_products.json (HTTP ${response.status}). Make sure public/all_products.json is present.`
      );
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      throw new Error(
        'public/all_products.json was not found (received HTML fallback instead of JSON).'
      );
    }

    const payload: unknown = await response.json();
    const rawArray: RawCatalogProduct[] = Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object' && Array.isArray((payload as { products?: unknown }).products)
        ? ((payload as { products: RawCatalogProduct[] }).products)
        : [];

    if (!Array.isArray(rawArray)) {
      throw new Error('/all_products.json must contain a JSON array of products.');
    }

    const loaded = normalizeCatalogData(rawArray);
    cachedCatalog = loaded;
    return loaded;
  })().finally(() => {
    inflightPromise = null;
  });

  return inflightPromise;
}
