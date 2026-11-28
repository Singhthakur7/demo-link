import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  deleteBanner,
  deleteCategory,
  deleteHomepageSection,
  saveBanner,
  saveCategory,
  saveHomepageSection,
} from '../../services/storefrontService';
import { CloudinaryUpload } from '../../components/CloudinaryUpload';
import { ResilientImage } from '../../components/ResilientImage';
import type { Banner, Category, HomepageSection } from '../../types';
import { generateSafeId, slugify } from '../../utils/format';

export function AdminCategories() {
  const { categories, showToast } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);

  const topCategories = categories.filter((c) => !c.isSubcategory);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await saveCategory({ ...editing, slug: slugify(editing.slug || editing.name) });
      showToast(`Saved category "${editing.name}"`);
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Categories &amp; Subcategories</h1>
          <p className="text-xs text-[#5A645E]">Create categories, subcategories, navigation ordering, Cloudinary banners, and SEO settings.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: generateSafeId('cat'),
              name: '',
              slug: '',
              description: '',
              image: '',
              bannerImage: '',
              parentId: '',
              isSubcategory: false,
              order: categories.length + 1,
              enabled: true,
              showInNav: true,
              seoTitle: '',
              seoDescription: '',
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      <div className="bg-white border border-[#E7E2DA] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF9F7] border-b border-[#E7E2DA] text-[#5A645E]">
            <tr>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-3">Slug</th>
              <th className="py-3 px-3">Type</th>
              <th className="py-3 px-3">Order</th>
              <th className="py-3 px-3">Nav</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F1EC]">
            {categories.map((cat) => (
              <tr key={cat.id}>
                <td className="py-2.5 px-4 font-semibold text-[#18211C]">{cat.name}</td>
                <td className="py-2.5 px-3 font-mono-tabular text-[#5A645E]">{cat.slug}</td>
                <td className="py-2.5 px-3 text-[#5A645E]">{cat.isSubcategory ? 'Subcategory' : 'Primary'}</td>
                <td className="py-2.5 px-3 font-mono-tabular">{cat.order}</td>
                <td className="py-2.5 px-3">{cat.showInNav ? 'In Header' : 'Hidden'}</td>
                <td className="py-2.5 px-3 text-[#1F4E3D]">{cat.enabled ? 'Enabled' : 'Disabled'}</td>
                <td className="py-2.5 px-4 text-right">
                  <div className="inline-flex gap-1">
                    <button type="button" onClick={() => setEditing(cat)} className="p-1.5 hover:text-[#1F4E3D]">
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCategory(cat.id);
                        showToast('Category deleted.', 'info');
                      }}
                      className="p-1.5 text-[#5A645E] hover:text-[#A63D55]"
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

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 z-10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Category Details</h2>
              <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Slug *</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Parent Category (for Subcategories)</label>
                <select
                  value={editing.parentId || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      parentId: e.target.value,
                      isSubcategory: Boolean(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  <option value="">None (Top-Level Category)</option>
                  {topCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Display Order</label>
                <input
                  type="number"
                  value={editing.order}
                  onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
            </div>

            <CloudinaryUpload
              value={editing.image ? [editing.image] : []}
              onChange={(urls) => setEditing({ ...editing, image: urls[0] || '' })}
              folder="petal-and-crumb/categories"
              label="Category Thumbnail"
            />

            <div className="flex gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                  className="accent-[#1F4E3D]"
                />
                Enabled
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.showInNav}
                  onChange={(e) => setEditing({ ...editing, showInNav: e.target.checked })}
                  className="accent-[#1F4E3D]"
                />
                Show in Header Navigation
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F4F1EC]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs border border-[#E7E2DA] rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
                Save Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminBanners() {
  const { banners, showToast } = useStore();
  const [editing, setEditing] = useState<Banner | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.desktopImage) {
      showToast('Please upload or provide a desktop banner image.', 'error');
      return;
    }
    try {
      await saveBanner(editing);
      showToast('Banner saved to Firebase.');
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Banner Management</h1>
          <p className="text-xs text-[#5A645E]">Upload hero and campaign banners via Cloudinary and control priority and schedule.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: generateSafeId('banner'),
              title: '',
              subtitle: '',
              ctaText: 'Shop Now',
              ctaLink: '/category/flowers',
              desktopImage: '',
              mobileImage: '',
              position: 'hero',
              priority: banners.length + 1,
              active: true,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          New Banner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-[#E7E2DA] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#F4F1EC]">
              <ResilientImage src={b.desktopImage} alt={b.title} width={600} />
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#5A645E]">
                  {b.position} · Priority {b.priority} · {b.active ? 'Active' : 'Inactive'}
                </p>
                <h3 className="text-sm font-semibold text-[#18211C] mt-0.5 font-sans">{b.title}</h3>
                {b.subtitle && <p className="text-xs text-[#5A645E] line-clamp-2 mt-1">{b.subtitle}</p>}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#F4F1EC] text-xs">
                <button type="button" onClick={() => setEditing(b)} className="text-[#1F4E3D] font-medium hover:underline">
                  Edit Banner
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteBanner(b.id);
                    showToast('Banner deleted.', 'info');
                  }}
                  className="text-[#A63D55] hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 z-10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Configure Banner</h2>
              <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button>
            </div>

            <CloudinaryUpload
              value={editing.desktopImage ? [editing.desktopImage] : []}
              onChange={(urls) => setEditing({ ...editing, desktopImage: urls[0] || '' })}
              folder="petal-and-crumb/banners"
              label="Desktop Banner Image *"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editing.subtitle || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">CTA Text</label>
                <input
                  type="text"
                  value={editing.ctaText || ''}
                  onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">CTA Link</label>
                <input
                  type="text"
                  value={editing.ctaLink || ''}
                  onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Position</label>
                <select
                  value={editing.position}
                  onChange={(e) => setEditing({ ...editing, position: e.target.value as Banner['position'] })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  <option value="hero">Hero Slider</option>
                  <option value="promo_mid">Mid-Page Promo</option>
                  <option value="festive">Festive Campaign</option>
                  <option value="corporate">Corporate Feature</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Priority</label>
                <input
                  type="number"
                  value={editing.priority}
                  onChange={(e) => setEditing({ ...editing, priority: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-[#1F4E3D]"
              />
              Active on Storefront
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F4F1EC]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs border border-[#E7E2DA] rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
                Save Banner
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminHomepageBuilder() {
  const { homepageSections, categories, showToast } = useStore();
  const [editing, setEditing] = useState<HomepageSection | null>(null);

  const ordered = [...homepageSections].sort((a, b) => a.order - b.order);

  const handleToggle = async (sec: HomepageSection) => {
    try {
      await saveHomepageSection({ ...sec, enabled: !sec.enabled });
      showToast(`${sec.title} ${sec.enabled ? 'hidden' : 'enabled'} on homepage.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= ordered.length) return;
    const current = ordered[index];
    const swap = ordered[targetIdx];
    try {
      await Promise.all([
        saveHomepageSection({ ...current, order: swap.order }),
        saveHomepageSection({ ...swap, order: current.order }),
      ]);
      showToast('Homepage section order updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reorder failed.', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await saveHomepageSection(editing);
      showToast('Homepage section saved.');
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Dynamic Homepage Builder</h1>
          <p className="text-xs text-[#5A645E]">
            Enable, disable, reorder, edit, or add homepage sections. Changes reflect immediately on the public storefront.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: generateSafeId('sec'),
              key: `custom-${Date.now().toString().slice(-4)}`,
              title: 'New Featured Collection',
              subtitle: 'Handpicked gifts for the season',
              sectionType: 'product_collection',
              categorySlug: 'flowers',
              ctaText: 'View all',
              ctaLink: '/category/flowers',
              order: ordered.length + 1,
              enabled: true,
              limit: 4,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg self-start"
        >
          <Plus className="w-4 h-4" />
          Add Section
        </button>
      </div>

      <div className="bg-white border border-[#E7E2DA] rounded-xl divide-y divide-[#F4F1EC]">
        {ordered.map((sec, idx) => (
          <div key={sec.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#18211C]">
                {sec.order}. {sec.title}
              </p>
              <p className="text-xs text-[#5A645E]">
                Type: {sec.sectionType} {sec.categorySlug ? `· Source: ${sec.categorySlug}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleMove(idx, -1)}
                disabled={idx === 0}
                aria-label="Move up"
                className="p-1.5 border border-[#E7E2DA] rounded disabled:opacity-40"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleMove(idx, 1)}
                disabled={idx === ordered.length - 1}
                aria-label="Move down"
                className="p-1.5 border border-[#E7E2DA] rounded disabled:opacity-40"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void handleToggle(sec)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                  sec.enabled ? 'bg-[#EFF5F2] text-[#1F4E3D]' : 'bg-[#F4F1EC] text-[#5A645E]'
                }`}
              >
                {sec.enabled ? 'Visible' : 'Hidden'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(sec)}
                className="px-3 py-1.5 text-xs border border-[#E7E2DA] rounded-md"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteHomepageSection(sec.id);
                  showToast('Section removed.', 'info');
                }}
                className="p-1.5 text-[#5A645E] hover:text-[#A63D55]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setEditing(null)} />
          <form
            onSubmit={handleSave}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-xl w-full p-6 space-y-4 z-10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Edit Homepage Section</h2>
              <button type="button" onClick={() => setEditing(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Section Heading *</label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editing.subtitle || ''}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Section Type</label>
                  <select
                    value={editing.sectionType}
                    onChange={(e) => setEditing({ ...editing, sectionType: e.target.value as HomepageSection['sectionType'] })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                  >
                    <option value="product_collection">Product Collection</option>
                    <option value="occasion_grid">Occasion Grid</option>
                    <option value="relationship_grid">Relationship Grid</option>
                    <option value="price_bands">Price Bands</option>
                    <option value="flower_grid">Flower &amp; Flavour Grid</option>
                    <option value="emotion_grid">Emotion Grid</option>
                    <option value="corporate_banner">Corporate Banner</option>
                    <option value="brand_strip">Brand Strip</option>
                    <option value="reviews_strip">Reviews Strip</option>
                    <option value="trust_features">Trust Features</option>
                    <option value="seo_content">SEO Content</option>
                    <option value="faq_section">FAQ Accordion</option>
                    <option value="newsletter">Newsletter Strip</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Category Source</label>
                  <select
                    value={editing.categorySlug || ''}
                    onChange={(e) => setEditing({ ...editing, categorySlug: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                  >
                    <option value="bestsellers">Bestsellers</option>
                    <option value="new-arrivals">New Arrivals</option>
                    {categories.filter((c) => !c.isSubcategory).map((c) => (
                      <option key={c.id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">CTA Text</label>
                  <input
                    type="text"
                    value={editing.ctaText || ''}
                    onChange={(e) => setEditing({ ...editing, ctaText: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">CTA Link</label>
                  <input
                    type="text"
                    value={editing.ctaLink || ''}
                    onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Item Limit</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editing.limit || 4}
                    onChange={(e) => setEditing({ ...editing, limit: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={editing.order}
                    onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F4F1EC]">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs border border-[#E7E2DA] rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
                Save Section
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
