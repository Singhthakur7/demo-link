import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, Edit2, Plus, Search, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteProduct, saveProduct } from '../../services/storefrontService';
import { CloudinaryUpload } from '../../components/CloudinaryUpload';
import { ResilientImage } from '../../components/ResilientImage';
import type { Product, ProductVariant } from '../../types';
import { formatPrice, generateSafeId, slugify } from '../../utils/format';

function createEmptyProduct(): Product {
  return {
    id: generateSafeId('prod'),
    title: '',
    slug: '',
    sku: `SKU-${Date.now().toString().slice(-5)}`,
    shortDescription: '',
    description: '',
    price: 0,
    originalPrice: 0,
    discountPercent: 0,
    categoryId: 'cat-decorations',
    categoryName: 'Decorations',
    categorySlug: 'decorations',
    subcategoryId: '',
    subcategoryName: '',
    images: [],
    inclusions: [],
    tags: [],
    occasions: [],
    recipients: [],
    flowerType: '',
    cakeFlavour: '',
    variants: [],
    stock: 100,
    inStock: true,
    published: true,
    isBestseller: false,
    isFeatured: false,
    isNewArrival: false,
    isPremium: false,
    showOnHomepage: true,
    sameDayEligible: true,
    midnightEligible: false,
    personalisable: false,
    requiresPhotoUpload: false,
    rating: 0,
    reviewCount: 0,
    highlights: [],
    weight: '',
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
  };
}

export function AdminProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, currency, showToast } = useStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(24);
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  // Comma-separated editors
  const [tagsText, setTagsText] = useState('');
  const [occasionsText, setOccasionsText] = useState('');
  const [recipientsText, setRecipientsText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openEditor(createEmptyProduct(), true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const openEditor = (prod: Product, creating: boolean) => {
    setEditing({ ...prod, variants: prod.variants?.length ? [...prod.variants] : [{ label: 'Standard', priceDelta: 0 }] });
    setIsNew(creating);
    setTagsText((prod.tags || []).join(', '));
    setOccasionsText((prod.occasions || []).join(', '));
    setRecipientsText((prod.recipients || []).join(', '));
    setHighlightsText((prod.highlights || []).join('\n'));
  };

  useEffect(() => {
    setVisibleCount(24);
  }, [search, categoryFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.categorySlug !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.categorySlug.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const topCategories = categories.filter((c) => !c.isSubcategory);
  const subcategories = categories.filter((c) => c.isSubcategory);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const price = Math.max(0, Number(editing.price) || 0);
      const orig = Math.max(price, Number(editing.originalPrice) || price);
      const discountPercent = orig > price ? Math.round(((orig - price) / orig) * 100) : 0;

      const payload: Product = {
        ...editing,
        slug: editing.slug.trim() ? slugify(editing.slug) : slugify(editing.title),
        price,
        originalPrice: orig,
        discountPercent,
        tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 15),
        occasions: occasionsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
        recipients: recipientsText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
        highlights: highlightsText.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 10),
      };

      await saveProduct(payload, isNew);
      showToast(isNew ? `Created "${payload.title}"` : `Updated "${payload.title}"`);
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (prod: Product) => {
    const copy: Product = {
      ...prod,
      id: generateSafeId('prod'),
      title: `${prod.title} (Copy)`,
      slug: `${prod.slug}-copy-${Date.now().toString().slice(-4)}`,
      sku: `${prod.sku}-CP`,
      published: false,
    };
    try {
      await saveProduct(copy, true);
      showToast(`Duplicated "${prod.title}" as draft.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Duplicate failed.', 'error');
    }
  };

  const handleTogglePublished = async (prod: Product) => {
    try {
      await saveProduct({ ...prod, published: !prod.published }, false);
      showToast(prod.published ? 'Product unpublished.' : 'Product published live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDelete = async (prod: Product) => {
    try {
      await deleteProduct(prod.id, prod.title);
      showToast(`Deleted "${prod.title}"`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const updateVariant = (idx: number, patch: Partial<ProductVariant>) => {
    if (!editing) return;
    const next = editing.variants.map((v, i) => (i === idx ? { ...v, ...patch } : v));
    setEditing({ ...editing, variants: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Products &amp; Inventory</h1>
          <p className="text-xs text-[#5A645E]">
            Add, edit, duplicate, publish, manage stock, variants, SEO, and Cloudinary galleries.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor(createEmptyProduct(), true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] self-start"
        >
          <Plus className="w-4 h-4" />
          Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, SKU, or category..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
        >
          <option value="">All Categories</option>
          {topCategories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white border border-[#E7E2DA] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF9F7] border-b border-[#E7E2DA] text-[#5A645E]">
            <tr>
              <th className="py-3 px-4 font-medium">Product</th>
              <th className="py-3 px-3 font-medium">SKU</th>
              <th className="py-3 px-3 font-medium">Category</th>
              <th className="py-3 px-3 font-medium">Price</th>
              <th className="py-3 px-3 font-medium">Stock</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-4 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F1EC]">
            {filtered.slice(0, visibleCount).map((prod) => (
              <tr key={prod.id} className="hover:bg-[#FAF9F7]/60">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3 max-w-xs">
                    <div className="w-11 h-11 rounded overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] shrink-0">
                      <ResilientImage src={prod.images[0]} alt={prod.title} width={100} />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#18211C] truncate">{prod.title}</p>
                      <p className="text-[11px] text-[#5A645E]">
                        {prod.inclusions.length > 0 ? `${prod.inclusions.length} inclusions` : prod.categoryName}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 font-mono-tabular text-[#5A645E]">{prod.sku}</td>
                <td className="py-3 px-3 text-[#18211C]">{prod.categoryName || prod.categorySlug.replace(/-/g, ' ')}</td>
                <td className="py-3 px-3 font-mono-tabular font-semibold text-[#18211C]">
                  {formatPrice(prod.price, currency)}
                </td>
                <td className="py-3 px-3 font-mono-tabular">
                  <span className={prod.stock <= 10 ? 'text-[#A63D55] font-semibold' : 'text-[#18211C]'}>
                    {prod.stock}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => void handleTogglePublished(prod)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                      prod.published
                        ? 'bg-[#EFF5F2] text-[#1F4E3D]'
                        : 'bg-[#F4F1EC] text-[#5A645E]'
                    }`}
                  >
                    {prod.published ? 'Published' : 'Draft'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditor(prod, false)}
                      title="Edit"
                      className="p-1.5 text-[#18211C] hover:text-[#1F4E3D] rounded hover:bg-[#EFF5F2]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(prod)}
                      title="Duplicate"
                      className="p-1.5 text-[#5A645E] hover:text-[#18211C] rounded hover:bg-[#F4F1EC]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(prod)}
                      title="Delete"
                      className="p-1.5 text-[#5A645E] hover:text-[#A63D55] rounded hover:bg-[#FBF1F3]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {visibleCount < filtered.length && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 24)}
            className="px-5 py-2 text-xs font-medium border border-[#1F4E3D] text-[#1F4E3D] rounded-lg hover:bg-[#EFF5F2]"
          >
            Load More ({(filtered.length - visibleCount).toLocaleString('en-IN')} remaining)
          </button>
        </div>
      )}

      {/* Product Create/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl z-10 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-4">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                {isNew ? 'Add New Product' : `Edit: ${editing.title}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 text-[#5A645E]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <CloudinaryUpload
              value={editing.images}
              onChange={(images) => setEditing({ ...editing, images })}
              multiple
              folder="petal-and-crumb/products"
              label="Product Gallery Images (Cloudinary)"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                      slug: isNew ? slugify(e.target.value) : editing.slug,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Category *</label>
                <select
                  value={editing.categorySlug}
                  onChange={(e) => {
                    const cat = topCategories.find((c) => c.slug === e.target.value);
                    setEditing({ ...editing, categorySlug: e.target.value, categoryId: cat?.id || '' });
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  {topCategories.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Subcategory</label>
                <select
                  value={editing.subcategoryId || ''}
                  onChange={(e) => {
                    const sub = subcategories.find((s) => s.id === e.target.value);
                    setEditing({
                      ...editing,
                      subcategoryId: sub?.id || '',
                      subcategoryName: sub?.name || '',
                    });
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  <option value="">None</option>
                  {subcategories.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3 sm:col-span-2">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editing.price}
                    onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Original Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.originalPrice}
                    onChange={(e) => setEditing({ ...editing, originalPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.stock}
                    onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Short Description</label>
                <input
                  type="text"
                  maxLength={350}
                  value={editing.shortDescription}
                  onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Full Description</label>
                <textarea
                  rows={3}
                  maxLength={3800}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Occasions (comma separated)</label>
                <input
                  type="text"
                  value={occasionsText}
                  onChange={(e) => setOccasionsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Recipients (comma separated)</label>
                <input
                  type="text"
                  value={recipientsText}
                  onChange={(e) => setRecipientsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Flower Type</label>
                  <input
                    type="text"
                    value={editing.flowerType || ''}
                    onChange={(e) => setEditing({ ...editing, flowerType: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Cake Flavour</label>
                  <input
                    type="text"
                    value={editing.cakeFlavour || ''}
                    onChange={(e) => setEditing({ ...editing, cakeFlavour: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Highlights (one per line)</label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
            </div>

            {/* Variants Editor */}
            <div className="space-y-2 border-t border-[#F4F1EC] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#18211C]">Product Variants / Sizes</span>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      variants: [...editing.variants, { label: 'New Option', priceDelta: 0, weight: '' }],
                    })
                  }
                  className="text-xs font-medium text-[#1F4E3D] hover:underline"
                >
                  + Add Variant
                </button>
              </div>
              {editing.variants.map((v, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={v.label}
                    onChange={(e) => updateVariant(idx, { label: e.target.value })}
                    placeholder="Label (e.g. 1 kg Eggless)"
                    className="col-span-5 px-2.5 py-1.5 text-xs border border-[#E7E2DA] rounded-lg"
                  />
                  <input
                    type="number"
                    value={v.priceDelta}
                    onChange={(e) => updateVariant(idx, { priceDelta: Number(e.target.value) })}
                    placeholder="Price +/-"
                    className="col-span-3 px-2.5 py-1.5 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={v.weight || ''}
                    onChange={(e) => updateVariant(idx, { weight: e.target.value })}
                    placeholder="Weight"
                    className="col-span-3 px-2.5 py-1.5 text-xs border border-[#E7E2DA] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({ ...editing, variants: editing.variants.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 text-[#A63D55] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Boolean Flags */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[#F4F1EC] pt-4 text-xs">
              {(
                [
                  ['published', 'Published'],
                  ['inStock', 'In Stock'],
                  ['isBestseller', 'Bestseller'],
                  ['isFeatured', 'Featured'],
                  ['isNewArrival', 'New Arrival'],
                  ['isPremium', 'Premium / LUXE'],
                  ['sameDayEligible', 'Same-Day Eligible'],
                  ['midnightEligible', 'Midnight Eligible'],
                  ['personalisable', 'Personalisable'],
                  ['requiresPhotoUpload', 'Requires Photo Upload'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing[field])}
                    onChange={(e) => setEditing({ ...editing, [field]: e.target.checked })}
                    className="accent-[#1F4E3D]"
                  />
                  {label}
                </label>
              ))}
            </div>

            {/* SEO Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#F4F1EC] pt-4">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">SEO Title</label>
                <input
                  type="text"
                  maxLength={150}
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">SEO Keywords</label>
                <input
                  type="text"
                  maxLength={250}
                  value={editing.seoKeywords || ''}
                  onChange={(e) => setEditing({ ...editing, seoKeywords: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">SEO Meta Description</label>
                <input
                  type="text"
                  maxLength={300}
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#F4F1EC]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-60"
              >
                {saving ? 'Saving to Firebase...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
