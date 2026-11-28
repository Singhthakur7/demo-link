import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  cancelOwnOrder,
  deleteAddress,
  deleteReminder,
  fetchCustomerOrders,
  fetchUserAddresses,
  fetchUserReminders,
  saveAddress,
  saveReminder,
} from '../services/storefrontService';
import { SeoHead } from '../components/SeoHead';
import type { Address, GiftReminder, Order } from '../types';
import { formatPrice, formatTimestamp, generateSafeId } from '../utils/format';

const TRACKING_STEPS = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];

export function AccountPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile, isAdmin, authReady, logout, updateCustomerProfile, resendVerificationEmail } = useAuth();
  const { currency, wishlistIds, products, showToast } = useStore();

  const activeTab = searchParams.get('tab') || 'orders';

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [reminders, setReminders] = useState<GiftReminder[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Profile form
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  // New Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('New Delhi');
  const [addrState, setAddrState] = useState('Delhi');
  const [addrPin, setAddrPin] = useState('110001');

  // New Reminder form
  const [remOccasion, setRemOccasion] = useState<GiftReminder['occasion']>('Birthday');
  const [remRecipient, setRemRecipient] = useState('');
  const [remDate, setRemDate] = useState('');
  const [remNotes, setRemNotes] = useState('');

  useEffect(() => {
    if (authReady && !user) {
      navigate('/login?next=/account', { replace: true });
    }
  }, [authReady, user, navigate]);

  const loadAccountData = async (uid: string) => {
    setLoadingData(true);
    try {
      const [ordList, addrList, remList] = await Promise.all([
        fetchCustomerOrders(uid).catch(() => []),
        fetchUserAddresses(uid).catch(() => []),
        fetchUserReminders(uid).catch(() => []),
      ]);
      setOrders(ordList);
      setAddresses(addrList);
      setReminders(remList);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      setEditName(profile?.fullName || user.displayName || '');
      setEditPhone(profile?.phone || '');
      void loadAccountData(user.uid);
    }
  }, [user, profile]);

  if (!authReady || !user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateCustomerProfile(editName, editPhone);
      showToast('Profile details updated.');
    } catch {
      showToast('Could not update profile.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = generateSafeId('addr');
    try {
      await saveAddress(user.uid, {
        id,
        uid: user.uid,
        label: addrLabel,
        recipientName: addrName,
        recipientPhone: addrPhone,
        street: addrStreet,
        city: addrCity,
        state: addrState,
        pincode: addrPin,
        country: 'India',
        isDefault: addresses.length === 0,
      });
      setAddrName('');
      setAddrPhone('');
      setAddrStreet('');
      showToast('Address saved to your book.');
      await loadAccountData(user.uid);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address.', 'error');
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = generateSafeId('rem');
    try {
      await saveReminder(
        user.uid,
        {
          id,
          uid: user.uid,
          occasion: remOccasion,
          recipientName: remRecipient,
          date: remDate,
          notes: remNotes,
        },
        true
      );
      setRemRecipient('');
      setRemDate('');
      setRemNotes('');
      showToast('Gift reminder saved!');
      await loadAccountData(user.uid);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save reminder.', 'error');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelOwnOrder(orderId);
      showToast('Order cancelled.');
      await loadAccountData(user.uid);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  const tabs = [
    { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
    { id: 'reminders', label: `Gift Reminders (${reminders.length})`, icon: Bell },
    { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
    { id: 'profile', label: 'Profile & Settings', icon: User },
  ];

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="bg-[#FAF9F7] min-h-[75vh] py-10">
      <SeoHead title="My Account" description="Manage your Petal & Crumb orders, saved addresses, and gift reminders." />

      <div className="max-w-[1240px] mx-auto px-4 lg:px-6 space-y-6">
        {/* Account Header */}
        <div className="p-6 bg-white border border-[#E7E2DA] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#5A645E]">Customer Dashboard</p>
            <h1 className="font-display text-3xl font-semibold text-[#18211C]">
              {profile?.fullName || user.displayName || 'Welcome'}
            </h1>
            <p className="text-xs text-[#5A645E] mt-0.5">
              {user.email} · {user.emailVerified ? 'Verified Account' : 'Email Unverified'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                <ShieldCheck className="w-4 h-4" />
                Open Admin Dashboard
              </Link>
            )}
            <Link
              to="/wishlist"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E7E2DA] bg-white rounded-lg text-[#18211C]"
            >
              <Heart className="w-3.5 h-3.5 text-[#A63D55]" />
              Wishlist ({savedProducts.length})
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#E7E2DA] text-[#5A645E] hover:text-[#A63D55] rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg border whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#1F4E3D] text-white border-[#1F4E3D]'
                  : 'bg-white text-[#18211C] border-[#E7E2DA] hover:border-[#1F4E3D]/50'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {loadingData ? (
              <div className="p-10 bg-white border border-[#E7E2DA] rounded-xl text-center text-sm text-[#5A645E]">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 bg-white border border-[#E7E2DA] rounded-xl text-center space-y-3">
                <p className="font-display text-2xl font-semibold text-[#18211C]">No orders yet</p>
                <p className="text-sm text-[#5A645E]">Once you send your first gift, live delivery tracking will appear here.</p>
                <Link to="/category/all" className="inline-block px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg">
                  Shop Gifts
                </Link>
              </div>
            ) : (
              orders.map((order) => {
                const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus);
                return (
                  <div key={order.id} className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F1EC] pb-4">
                      <div>
                        <p className="font-mono-tabular text-sm font-semibold text-[#18211C]">
                          Order #{order.orderNumber}
                        </p>
                        <p className="text-xs text-[#5A645E] mt-0.5">
                          Placed {formatTimestamp(order.createdAt)} · Delivery: {order.deliveryDate} ({order.deliverySlot})
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-semibold text-[#18211C] tabular-nums">
                          {formatPrice(order.total, currency)}
                        </p>
                        <p className="text-xs text-[#1F4E3D] font-medium">
                          {order.orderStatus} · {order.paymentStatus}
                        </p>
                      </div>
                    </div>

                    {/* Visual Order Tracking Timeline */}
                    {currentStepIdx >= 0 && (
                      <div className="grid grid-cols-7 gap-1 pt-1">
                        {TRACKING_STEPS.map((step, idx) => (
                          <div key={step} className="text-center space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                idx <= currentStepIdx ? 'bg-[#1F4E3D]' : 'bg-[#EAE4DA]'
                              }`}
                            />
                            <span className="hidden sm:block text-[10px] text-[#5A645E] truncate">{step}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-xs text-[#5A645E] space-y-1">
                      <p>
                        <strong className="text-[#18211C]">Recipient:</strong> {order.deliveryAddress.recipientName} —{' '}
                        {order.deliveryAddress.street}, {order.deliveryAddress.city} ({order.deliveryAddress.pincode})
                      </p>
                      {order.trackingNumber && (
                        <p className="font-mono-tabular text-[#1F4E3D]">
                          Tracking: {order.trackingNumber} {order.courierPartner ? `(${order.courierPartner})` : ''}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F4F1EC]">
                      <Link
                        to={`/order-confirmation/${order.id}`}
                        className="text-xs font-medium text-[#1F4E3D] hover:underline"
                      >
                        View Printable Receipt
                      </Link>
                      {order.orderStatus === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(order.id)}
                          className="text-xs font-medium text-[#A63D55] hover:underline"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Gift Reminders Tab */}
        {activeTab === 'reminders' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddReminder}
              className="lg:col-span-5 p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4 self-start"
            >
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Add Gift Reminder</h2>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Occasion</label>
                <select
                  value={remOccasion}
                  onChange={(e) => setRemOccasion(e.target.value as GiftReminder['occasion'])}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  <option value="Birthday">Birthday</option>
                  <option value="Anniversary">Anniversary</option>
                  <option value="Wedding">Wedding</option>
                  <option value="Festival">Festival</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Recipient Name *</label>
                <input
                  type="text"
                  required
                  value={remRecipient}
                  onChange={(e) => setRemRecipient(e.target.value)}
                  placeholder="e.g. Mom & Dad"
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={remDate}
                  onChange={(e) => setRemDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Gift Notes</label>
                <input
                  type="text"
                  value={remNotes}
                  onChange={(e) => setRemNotes(e.target.value)}
                  placeholder="Loves white lilies and eggless red velvet"
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                <Plus className="w-4 h-4" />
                Save Reminder
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {reminders.length === 0 ? (
                <div className="p-10 bg-white border border-[#E7E2DA] rounded-xl text-center text-sm text-[#5A645E]">
                  No reminders saved yet. Add birthdays and anniversaries so you never miss a milestone.
                </div>
              ) : (
                reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-5 bg-white border border-[#E7E2DA] rounded-xl flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#1F4E3D]">
                        {rem.occasion} · {rem.date}
                      </p>
                      <h3 className="text-base font-semibold text-[#18211C] mt-0.5 font-sans">
                        {rem.recipientName}
                      </h3>
                      {rem.notes && <p className="text-xs text-[#5A645E] mt-1">{rem.notes}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteReminder(user.uid, rem.id);
                        await loadAccountData(user.uid);
                      }}
                      aria-label="Delete reminder"
                      className="p-2 text-[#5A645E] hover:text-[#A63D55]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Saved Addresses Tab */}
        {activeTab === 'addresses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddAddress}
              className="lg:col-span-5 p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3.5 self-start"
            >
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Save New Address</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Office)"
                  className="px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={addrPin}
                  onChange={(e) => setAddrPin(e.target.value)}
                  placeholder="PIN Code"
                  className="px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
              <input
                type="text"
                required
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Name *"
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              />
              <input
                type="tel"
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Recipient Phone *"
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              />
              <input
                type="text"
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Street & Locality *"
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City *"
                  className="px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State *"
                  className="px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Save Address
              </button>
            </form>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
              {addresses.length === 0 ? (
                <div className="sm:col-span-2 p-10 bg-white border border-[#E7E2DA] rounded-xl text-center text-sm text-[#5A645E]">
                  No saved addresses yet.
                </div>
              ) : (
                addresses.map((addr) => (
                  <div key={addr.id} className="p-5 bg-white border border-[#E7E2DA] rounded-xl flex flex-col justify-between gap-3">
                    <div className="space-y-1 text-sm">
                      <p className="text-xs font-semibold text-[#1F4E3D]">{addr.label || 'Saved Address'}</p>
                      <p className="font-semibold text-[#18211C]">{addr.recipientName}</p>
                      <p className="text-xs text-[#5A645E]">
                        {addr.street}, {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                      <p className="text-xs text-[#5A645E]">{addr.recipientPhone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteAddress(user.uid, addr.id);
                        await loadAccountData(user.uid);
                      }}
                      className="text-xs text-[#A63D55] hover:underline self-start"
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Profile & Account Settings Tab */}
        {activeTab === 'profile' && (
          <div className="max-w-xl p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#18211C]">Personal Details</h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Email (Managed by Firebase Auth)</label>
                <input
                  type="email"
                  disabled
                  value={user.email || ''}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg bg-[#FAF9F7] text-[#5A645E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Save Changes
              </button>
            </form>

            {!user.emailVerified && (
              <div className="pt-4 border-t border-[#F4F1EC] flex items-center justify-between gap-3">
                <span className="text-xs text-[#A63D55]">Your email is not verified yet.</span>
                <button
                  type="button"
                  onClick={() => {
                    void resendVerificationEmail();
                    showToast('Verification link sent.');
                  }}
                  className="px-3 py-1.5 text-xs font-medium border border-[#E7E2DA] rounded-lg"
                >
                  Resend Verification Email
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
