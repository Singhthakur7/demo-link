import React, { useEffect, useState } from 'react';
import { Plus, Star, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  addAdminUser,
  adminModerateReview,
  deleteBrand,
  deleteCoupon,
  deleteDeliveryZone,
  deleteFaq,
  deleteReview,
  deleteSearchTrend,
  fetchAdminLogs,
  fetchAdminUsers,
  fetchAllReviewsAdmin,
  fetchNewsletterSubscribersAdmin,
  fetchWishlistInsightsAdmin,
  removeAdminUser,
  saveBrand,
  saveCmsPage,
  saveCoupon,
  saveDeliveryZone,
  saveFaq,
  saveSearchTrend,
  saveSiteSettings,
} from '../../services/storefrontService';
import type {
  AdminActivityLog,
  AdminUser,
  BrandItem,
  CmsPage,
  Coupon,
  DeliveryZone,
  FaqItem,
  Review,
  SearchTrend,
  SiteSettings,
} from '../../types';
import { formatTimestamp, generateSafeId, slugify } from '../../utils/format';

export function AdminCoupons() {
  const { coupons, showToast } = useStore();
  const [code, setCode] = useState('');
  const [type, setType] = useState<Coupon['type']>('percentage');
  const [value, setValue] = useState(10);
  const [minPurchase, setMinPurchase] = useState(999);
  const [maxDiscount, setMaxDiscount] = useState(500);
  const [description, setDescription] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveCoupon({
        id: generateSafeId('cpn'),
        code: code.trim().toUpperCase(),
        type,
        value,
        minPurchase,
        maxDiscount,
        active: true,
        usageLimit: 1000,
        usedCount: 0,
        description,
      });
      setCode('');
      setDescription('');
      showToast('Coupon created.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create coupon.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Coupons &amp; Promotions</h1>

      <form onSubmit={handleCreate} className="p-5 bg-white border border-[#E7E2DA] rounded-xl grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-xs text-[#5A645E] mb-1">Code *</label>
          <input type="text" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="SAVE15" className="w-full px-3 py-2 text-xs uppercase border border-[#E7E2DA] rounded-lg font-mono-tabular" />
        </div>
        <div>
          <label className="block text-xs text-[#5A645E] mb-1">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value as Coupon['type'])} className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
            <option value="free_delivery">Free Delivery</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-[#5A645E] mb-1">Value</label>
          <input type="number" min={0} value={value} onChange={(e) => setValue(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
        </div>
        <div>
          <label className="block text-xs text-[#5A645E] mb-1">Min Order (₹)</label>
          <input type="number" min={0} value={minPurchase} onChange={(e) => setMinPurchase(Number(e.target.value))} className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
        </div>
        <div>
          <label className="block text-xs text-[#5A645E] mb-1">Description</label>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Festive offer" className="w-full px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
        </div>
        <button type="submit" className="py-2 px-4 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]">
          Create Coupon
        </button>
      </form>

      <div className="bg-white border border-[#E7E2DA] rounded-xl divide-y divide-[#F4F1EC]">
        {coupons.map((c) => (
          <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-mono-tabular font-semibold text-sm text-[#18211C]">{c.code}</p>
              <p className="text-[#5A645E]">
                {c.type === 'percentage' ? `${c.value}% off` : c.type === 'fixed' ? `₹${c.value} off` : 'Free Delivery'} · Min ₹{c.minPurchase}
                {c.description ? ` · ${c.description}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await saveCoupon({ ...c, active: !c.active });
                  showToast(`Coupon ${c.code} ${c.active ? 'disabled' : 'enabled'}.`);
                }}
                className={`px-3 py-1 rounded ${c.active ? 'bg-[#EFF5F2] text-[#1F4E3D]' : 'bg-[#F4F1EC] text-[#5A645E]'}`}
              >
                {c.active ? 'Active' : 'Disabled'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteCoupon(c.id);
                  showToast('Coupon deleted.', 'info');
                }}
                className="p-1.5 text-[#5A645E] hover:text-[#A63D55]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDeliveryZones() {
  const { deliveryZones, showToast } = useStore();
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [fee, setFee] = useState(149);
  const [sameDay, setSameDay] = useState(true);
  const [midnight, setMidnight] = useState(true);
  const [cutoffHour, setCutoffHour] = useState(18);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const slots = [
        'Morning (9:00 AM - 12:00 PM)',
        'Afternoon (12:00 PM - 4:00 PM)',
        'Evening (4:00 PM - 8:00 PM)',
        ...(midnight ? ['Midnight (11:00 PM - 12:00 AM)'] : []),
      ];
      await saveDeliveryZone({
        pincode,
        city,
        state: stateName,
        serviceable: true,
        deliveryFee: fee,
        freeDeliveryAbove: 1499,
        sameDayEligible: sameDay,
        midnightEligible: midnight,
        fixedTimeEligible: true,
        cutoffHour,
        slots,
      });
      setPincode('');
      setCity('');
      setStateName('');
      showToast(`Delivery zone ${pincode} saved.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Delivery PIN Zones &amp; Slots</h1>

      <form onSubmit={handleSave} className="p-5 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input type="text" required value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="PIN Code (e.g. 201301)" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City (e.g. Noida)" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <input type="text" required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <input type="number" min={0} value={fee} onChange={(e) => setFee(Number(e.target.value))} placeholder="Fee (₹)" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          <input type="number" min={0} max={23} value={cutoffHour} onChange={(e) => setCutoffHour(Number(e.target.value))} placeholder="Cutoff Hr (0-23)" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex gap-5">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={sameDay} onChange={(e) => setSameDay(e.target.checked)} className="accent-[#1F4E3D]" />
              Same-Day Delivery
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={midnight} onChange={(e) => setMidnight(e.target.checked)} className="accent-[#1F4E3D]" />
              Midnight Delivery
            </label>
          </div>
          <button type="submit" className="px-5 py-2 bg-[#1F4E3D] text-white rounded-lg font-medium">
            Save Delivery Zone
          </button>
        </div>
      </form>

      <div className="bg-white border border-[#E7E2DA] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF9F7] border-b border-[#E7E2DA] text-[#5A645E]">
            <tr>
              <th className="py-3 px-4">PIN</th>
              <th className="py-3 px-3">City / State</th>
              <th className="py-3 px-3">Fee</th>
              <th className="py-3 px-3">Same-Day</th>
              <th className="py-3 px-3">Midnight</th>
              <th className="py-3 px-3">Cutoff</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F1EC]">
            {deliveryZones.map((z) => (
              <tr key={z.pincode}>
                <td className="py-2.5 px-4 font-mono-tabular font-semibold">{z.pincode}</td>
                <td className="py-2.5 px-3">{z.city}, {z.state}</td>
                <td className="py-2.5 px-3 font-mono-tabular">₹{z.deliveryFee}</td>
                <td className="py-2.5 px-3">{z.sameDayEligible ? 'Yes' : 'No'}</td>
                <td className="py-2.5 px-3">{z.midnightEligible ? 'Yes' : 'No'}</td>
                <td className="py-2.5 px-3 font-mono-tabular">{z.cutoffHour || 18}:00</td>
                <td className="py-2.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDeliveryZone(z.pincode);
                      showToast(`Removed zone ${z.pincode}`, 'info');
                    }}
                    className="p-1.5 text-[#5A645E] hover:text-[#A63D55]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminReviews() {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState<Review[]>([]);

  const load = async () => {
    setReviews(await fetchAllReviewsAdmin().catch(() => []));
  };

  useEffect(() => {
    void load();
  }, []);

  const moderate = async (r: Review, status: Review['status'], verifiedPurchase = r.verifiedPurchase, featured = Boolean(r.featured)) => {
    try {
      await adminModerateReview(r.id, { status, verifiedPurchase, featured });
      showToast(`Review marked as ${status}.`);
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Moderation failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Review Moderation</h1>

      <div className="space-y-3">
        {reviews.length === 0 ? (
          <div className="p-8 bg-white border border-[#E7E2DA] rounded-xl text-sm text-[#5A645E]">
            No reviews in Firestore yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="p-5 bg-white border border-[#E7E2DA] rounded-xl flex flex-col sm:flex-row justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center text-[#C88A2B] font-semibold">
                    <Star className="w-3.5 h-3.5 fill-current mr-0.5" />
                    {r.rating}
                  </span>
                  <span className="font-semibold text-[#18211C]">{r.userName}</span>
                  <span className="text-[#5A645E]">· {r.productTitle || r.productId}</span>
                  <span className="text-[#1F4E3D] font-medium uppercase text-[10px]">[{r.status}]</span>
                </div>
                <p className="text-sm text-[#18211C]">{r.text}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
                <button type="button" onClick={() => void moderate(r, 'approved')} className="px-3 py-1.5 text-xs bg-[#EFF5F2] text-[#1F4E3D] rounded-md font-medium">
                  Approve
                </button>
                <button type="button" onClick={() => void moderate(r, 'rejected')} className="px-3 py-1.5 text-xs bg-[#FBF1F3] text-[#A63D55] rounded-md font-medium">
                  Reject
                </button>
                <button type="button" onClick={() => void moderate(r, 'hidden')} className="px-3 py-1.5 text-xs border border-[#E7E2DA] rounded-md">
                  Hide
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteReview(r.id);
                    await load();
                  }}
                  className="p-1.5 text-[#5A645E] hover:text-[#A63D55]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminCmsAndSeo() {
  const { cmsPages, faqs, showToast } = useStore();
  const [selectedPage, setSelectedPage] = useState<CmsPage | null>(cmsPages[0] || null);
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPage) return;
    try {
      await saveCmsPage(selectedPage);
      showToast(`Saved "${selectedPage.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveFaq({
        id: generateSafeId('faq'),
        question: faqQ,
        answer: faqA,
        category: 'General',
        order: faqs.length + 1,
        enabled: true,
      });
      setFaqQ('');
      setFaqA('');
      showToast('FAQ added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">CMS Pages, Policies &amp; FAQs</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E7E2DA] rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-[#F4F1EC]">
            <span className="text-xs font-semibold text-[#18211C]">CMS Pages</span>
            <button
              type="button"
              onClick={() =>
                setSelectedPage({
                  id: generateSafeId('page'),
                  slug: 'new-page',
                  title: 'New Custom Page',
                  content: '',
                  published: true,
                })
              }
              className="text-xs text-[#1F4E3D] font-medium"
            >
              + New
            </button>
          </div>
          {cmsPages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPage(p)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs ${
                selectedPage?.id === p.id ? 'bg-[#EFF5F2] text-[#1F4E3D] font-semibold' : 'hover:bg-[#FAF9F7]'
              }`}
            >
              {p.title}
            </button>
          ))}
        </div>

        {selectedPage && (
          <form onSubmit={handleSavePage} className="lg:col-span-8 p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#5A645E] mb-1">Page Title</label>
                <input
                  type="text"
                  required
                  value={selectedPage.title}
                  onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5A645E] mb-1">Slug (/page/...)</label>
                <input
                  type="text"
                  required
                  value={selectedPage.slug}
                  onChange={(e) => setSelectedPage({ ...selectedPage, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#5A645E] mb-1">Page Content</label>
              <textarea
                rows={7}
                required
                value={selectedPage.content}
                onChange={(e) => setSelectedPage({ ...selectedPage, content: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={selectedPage.seoTitle || ''}
                onChange={(e) => setSelectedPage({ ...selectedPage, seoTitle: e.target.value })}
                placeholder="SEO Meta Title"
                className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg"
              />
              <input
                type="text"
                value={selectedPage.seoDescription || ''}
                onChange={(e) => setSelectedPage({ ...selectedPage, seoDescription: e.target.value })}
                placeholder="SEO Meta Description"
                className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg"
              />
            </div>
            <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
              Save CMS Page
            </button>
          </form>
        )}
      </div>

      {/* FAQs */}
      <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#18211C]">Frequently Asked Questions</h2>
        <form onSubmit={handleAddFaq} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input type="text" required value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Question..." className="sm:col-span-5 px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <input type="text" required value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Answer..." className="sm:col-span-5 px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <button type="submit" className="sm:col-span-2 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">Add FAQ</button>
        </form>
        <div className="divide-y divide-[#F4F1EC]">
          {faqs.map((f) => (
            <div key={f.id} className="py-3 flex justify-between gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#18211C]">{f.question}</p>
                <p className="text-[#5A645E] mt-0.5">{f.answer}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteFaq(f.id);
                  showToast('FAQ deleted.', 'info');
                }}
                className="p-1.5 text-[#5A645E] hover:text-[#A63D55] self-start"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminBrandsAndTrends() {
  const { brands, searchTrends, showToast } = useStore();
  const [brandName, setBrandName] = useState('');
  const [brandTagline, setBrandTagline] = useState('');
  const [trendTerm, setTrendTerm] = useState('');

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Brands &amp; Trending Searches</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#18211C]">Brand Collections</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveBrand({
                id: generateSafeId('brand'),
                name: brandName,
                slug: slugify(brandName),
                tagline: brandTagline,
                featured: true,
                order: brands.length + 1,
              });
              setBrandName('');
              setBrandTagline('');
              showToast('Brand added.');
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input type="text" required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Brand name" className="flex-1 px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
            <input type="text" value={brandTagline} onChange={(e) => setBrandTagline(e.target.value)} placeholder="Tagline" className="flex-1 px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
            <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">Add</button>
          </form>
          <div className="divide-y divide-[#F4F1EC] text-xs">
            {brands.map((b: BrandItem) => (
              <div key={b.id} className="py-2.5 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-[#18211C]">{b.name}</p>
                  <p className="text-[#5A645E]">{b.tagline}</p>
                </div>
                <button type="button" onClick={() => void deleteBrand(b.id)} className="text-[#5A645E] hover:text-[#A63D55]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#18211C]">Trending Search Terms</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveSearchTrend({
                id: generateSafeId('tr'),
                term: trendTerm,
                priority: searchTrends.length + 1,
                active: true,
              });
              setTrendTerm('');
              showToast('Trending search saved.');
            }}
            className="flex gap-2"
          >
            <input type="text" required value={trendTerm} onChange={(e) => setTrendTerm(e.target.value)} placeholder="e.g. Midnight Red Roses" className="flex-1 px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
            <button type="submit" className="px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">Add</button>
          </form>
          <div className="divide-y divide-[#F4F1EC] text-xs">
            {searchTrends.map((t: SearchTrend) => (
              <div key={t.id} className="py-2.5 flex justify-between items-center">
                <span className="font-medium text-[#18211C]">{t.term}</span>
                <button type="button" onClick={() => void deleteSearchTrend(t.id)} className="text-[#5A645E] hover:text-[#A63D55]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminInsights() {
  const { products } = useStore();
  const [subscribers, setSubscribers] = useState<{ id: string; email: string; subscribedAt?: unknown }[]>([]);
  const [wishlists, setWishlists] = useState<{ uid: string; productIds: string[] }[]>([]);

  useEffect(() => {
    void fetchNewsletterSubscribersAdmin().then(setSubscribers).catch(() => {});
    void fetchWishlistInsightsAdmin().then(setWishlists).catch(() => {});
  }, []);

  const topWishlisted = products
    .map((p) => ({
      product: p,
      count: wishlists.filter((w) => (w.productIds || []).includes(p.id)).length,
    }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Newsletter &amp; Wishlist Insights</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#18211C]">
            Newsletter Subscribers ({subscribers.length})
          </h2>
          {subscribers.length === 0 ? (
            <p className="text-xs text-[#5A645E]">No subscribers recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#F4F1EC] text-xs max-h-80 overflow-y-auto">
              {subscribers.map((s) => (
                <div key={s.id} className="py-2 flex justify-between">
                  <span className="text-[#18211C]">{s.email}</span>
                  <span className="text-[#5A645E]">{formatTimestamp(s.subscribedAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#18211C]">Most-Wishlisted Gifts</h2>
          {topWishlisted.length === 0 ? (
            <p className="text-xs text-[#5A645E]">Aggregate wishlist demand appears here as signed-in customers save gifts.</p>
          ) : (
            <div className="divide-y divide-[#F4F1EC] text-xs">
              {topWishlisted.map(({ product, count }) => (
                <div key={product.id} className="py-2.5 flex justify-between">
                  <span className="font-medium text-[#18211C]">{product.title}</span>
                  <span className="font-mono-tabular text-[#1F4E3D] font-semibold">{count} saves</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminSettings() {
  const { settings, showToast } = useStore();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSiteSettings(form);
      showToast('Store settings saved to Firebase.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Storefront &amp; Checkout Settings</h1>

      <form onSubmit={handleSave} className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Brand Name</label>
            <input type="text" value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Support Email</label>
            <input type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#5A645E] mb-1">Announcement Bar Copy</label>
            <input type="text" value={form.announcementText} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Support Phone</label>
            <input type="text" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Tax / GST Rate (%)</label>
            <input type="number" min={0} max={28} value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          </div>
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Free Delivery Threshold (₹)</label>
            <input type="number" min={0} value={form.freeDeliveryThreshold} onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          </div>
          <div>
            <label className="block text-xs text-[#5A645E] mb-1">Midnight Delivery Fee (₹)</label>
            <input type="number" min={0} value={form.midnightDeliveryFee} onChange={(e) => setForm({ ...form, midnightDeliveryFee: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-[#5A645E] mb-1">Store Address</label>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg" />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs pt-2 border-t border-[#F4F1EC]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.codEnabled} onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })} className="accent-[#1F4E3D]" />
            Enable Cash on Delivery (COD)
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.testPaymentModeEnabled} onChange={(e) => setForm({ ...form, testPaymentModeEnabled: e.target.checked })} className="accent-[#1F4E3D]" />
            Enable Explicitly Labeled Test Mode
          </label>
        </div>

        <button type="submit" disabled={saving} className="px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]">
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}

export function AdminUsersAndLogs() {
  const { showToast } = useStore();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AdminUser['role']>('catalog_manager');

  const load = async () => {
    const [a, l] = await Promise.all([
      fetchAdminUsers().catch(() => []),
      fetchAdminLogs().catch(() => []),
    ]);
    setAdmins(a);
    setLogs(l);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addAdminUser({ uid, email, name, role });
      setUid('');
      setEmail('');
      setName('');
      showToast('Admin user provisioned.');
      await load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add admin.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-semibold text-[#18211C]">Authorized Admins &amp; Audit Trail</h1>

      <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#18211C]">Provision Staff Admin Role</h2>
        <p className="text-xs text-[#5A645E]">
          Only existing verified admins can add UIDs to the trusted /admins registry. Customers cannot self-assign admin roles.
        </p>
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <input type="text" required value={uid} onChange={(e) => setUid(e.target.value)} placeholder="Firebase User UID *" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg font-mono-tabular" />
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Admin Email *" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff Name" className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg" />
          <select value={role} onChange={(e) => setRole(e.target.value as AdminUser['role'])} className="px-3 py-2 text-xs border border-[#E7E2DA] rounded-lg bg-white">
            <option value="super_admin">Super Admin</option>
            <option value="catalog_manager">Catalog Manager</option>
            <option value="order_manager">Order Manager</option>
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-1 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
            <Plus className="w-3.5 h-3.5" />
            Grant Role
          </button>
        </form>

        <div className="divide-y divide-[#F4F1EC] text-xs pt-2">
          {admins.map((a) => (
            <div key={a.uid} className="py-2.5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-[#18211C]">{a.email} · {a.role}</p>
                <p className="text-[#5A645E] font-mono-tabular text-[11px]">UID: {a.uid}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await removeAdminUser(a.uid);
                  await load();
                }}
                className="text-[#A63D55] hover:underline"
              >
                Revoke
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#18211C]">Immutable Admin Activity Logs</h2>
        <div className="divide-y divide-[#F4F1EC] text-xs">
          {logs.length === 0 ? (
            <p className="text-[#5A645E] py-4">No activity logs recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-semibold text-[#18211C]">{l.action}</span>
                  {l.details && <span className="text-[#5A645E]"> — {l.details}</span>}
                </div>
                <span className="text-[11px] text-[#5A645E] shrink-0">
                  {l.adminEmail} · {formatTimestamp(l.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
