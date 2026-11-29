import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { createOrder, fetchUserAddresses } from '../services/storefrontService';
import { processCheckoutPayment, type PaymentMethod } from '../services/paymentService';
import { ResilientImage } from '../components/ResilientImage';
import { SeoHead } from '../components/SeoHead';
import type { Address } from '../types';
import { formatPrice, generateSafeId, getTodayIsoDate, getTomorrowIsoDate } from '../utils/format';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, profile, signInWithGoogle, resendVerificationEmail } = useAuth();
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    appliedCoupon,
    deliveryZones,
    selectedPincode,
    currency,
    settings,
    clearCart,
    showToast,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

  // Step 1: Customer info
  const [customerName, setCustomerName] = useState(profile?.fullName || user?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');

  // Step 2: Delivery info
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [apartment, setApartment] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState(selectedPincode || '');
  const [country, setCountry] = useState('India');

  // Step 3: Delivery scheduling
  const [deliveryDate, setDeliveryDate] = useState(getTodayIsoDate());
  const [deliverySlot, setDeliverySlot] = useState('Standard (10 AM – 6 PM)');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Step 4: Gift details
  const [giftMessage, setGiftMessage] = useState('');
  const [senderName, setSenderName] = useState('');

  // Step 6: Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.codEnabled ? 'cod' : 'test_mode'
  );
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || profile?.fullName || user.displayName || '');
      setCustomerEmail((prev) => prev || profile?.email || user.email || '');
      setCustomerPhone((prev) => prev || profile?.phone || '');
      setSenderName((prev) => prev || profile?.fullName || user.displayName || '');
      void fetchUserAddresses(user.uid)
        .then((addrs) => setSavedAddresses(addrs))
        .catch(() => {});
    }
  }, [user, profile]);

  const matchedZone = useMemo(
    () => deliveryZones.find((z) => z.pincode === pincode.trim()) || null,
    [deliveryZones, pincode]
  );

  useEffect(() => {
    if (matchedZone) {
      setCity(matchedZone.city);
      setStateName(matchedZone.state);
      if (matchedZone.slots?.length && !matchedZone.slots.includes(deliverySlot)) {
        setDeliverySlot(matchedZone.slots[0]);
      }
    }
  }, [matchedZone]);

  const allSameDay = cart.every((i) => i.sameDayEligible);
  const allMidnight = cart.every((i) => i.midnightEligible);

  const hasConfiguredZones = deliveryZones.length > 0;
  const isPincodeAllowed = hasConfiguredZones
    ? Boolean(matchedZone && matchedZone.serviceable)
    : /^\d{6}$/.test(pincode.trim());

  const availableSlots = useMemo(() => {
    if (!hasConfiguredZones) {
      return ['Morning (9 AM – 1 PM)', 'Afternoon (1 PM – 5 PM)', 'Evening (5 PM – 9 PM)'];
    }
    if (!matchedZone || !matchedZone.serviceable) return [];
    const base = matchedZone.slots || [];
    return allMidnight ? base : base.filter((s) => !s.toLowerCase().includes('midnight'));
  }, [hasConfiguredZones, matchedZone, allMidnight]);

  const isMidnightSlot = deliverySlot.toLowerCase().includes('midnight');

  const deliveryCharge = useMemo(() => {
    if (isMidnightSlot) return settings.midnightDeliveryFee;
    if (appliedCoupon?.type === 'free_delivery') return 0;
    const freeAbove = matchedZone?.freeDeliveryAbove ?? settings.freeDeliveryThreshold;
    if (cartSubtotal >= freeAbove) return 0;
    return matchedZone?.deliveryFee ?? settings.defaultDeliveryFee;
  }, [isMidnightSlot, settings, appliedCoupon, matchedZone, cartSubtotal]);

  const taxableBase = Math.max(0, cartSubtotal - cartDiscount);
  const tax = Math.round((taxableBase * settings.taxRatePercent) / 100);
  const grandTotal = taxableBase + deliveryCharge + tax;

  const applySavedAddress = (addr: Address) => {
    setRecipientName(addr.recipientName);
    setRecipientPhone(addr.recipientPhone);
    setApartment(addr.apartment || '');
    setStreet(addr.street);
    setLandmark(addr.landmark || '');
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
    setCountry(addr.country || 'India');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!user) {
      setError('Please sign in first to place your order securely.');
      return;
    }
    if (!user.emailVerified) {
      setError('Please verify your email address before completing checkout.');
      return;
    }
    if (cart.length === 0) {
      setError('Your shopping bag is empty.');
      return;
    }
    if (!isPincodeAllowed) {
      setError(
        hasConfiguredZones
          ? `PIN code "${pincode}" is not configured as serviceable in store delivery zones.`
          : 'Please enter a valid 6-digit delivery PIN code.'
      );
      return;
    }
    if (!recipientName.trim() || !recipientPhone.trim() || !street.trim() || !city.trim()) {
      setError('Please fill in all required recipient delivery address fields.');
      return;
    }

    setPlacingOrder(true);
    try {
      const orderId = generateSafeId('ord');
      const orderNumber = `PC-${Date.now().toString().slice(-6)}`;

      const paymentRes = await processCheckoutPayment({
        method: paymentMethod,
        amount: grandTotal,
        orderNumber,
      });

      if (!paymentRes.success) {
        setError(paymentRes.message);
        setPlacingOrder(false);
        return;
      }

      const chosenSlot = deliverySlot || availableSlots[0] || 'Standard Daytime Slot';

      await createOrder({
        id: orderId,
        orderNumber,
        customerUid: user.uid,
        customerName: customerName.trim() || user.displayName || 'Customer',
        customerEmail: customerEmail.trim() || user.email || '',
        customerPhone: customerPhone.trim(),
        items: cart,
        deliveryAddress: {
          recipientName: recipientName.trim(),
          recipientPhone: recipientPhone.trim(),
          apartment: apartment.trim(),
          street: street.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          country: country.trim() || 'India',
        },
        deliveryDate,
        deliverySlot: chosenSlot,
        deliveryType: isMidnightSlot
          ? 'Midnight Delivery'
          : deliveryDate === getTodayIsoDate()
            ? 'Same-Day Delivery'
            : 'Scheduled Delivery',
        deliveryNotes: deliveryNotes.trim(),
        giftMessage: giftMessage.trim(),
        senderName: senderName.trim(),
        paymentMethod,
        paymentStatus: paymentRes.paymentStatus,
        orderStatus: 'Pending',
        couponCode: appliedCoupon?.code || '',
        subtotal: cartSubtotal,
        discount: cartDiscount,
        deliveryCharge,
        tax,
        total: grandTotal,
        timeline: [
          {
            status: 'Pending',
            note: paymentRes.message,
            timestamp: new Date().toISOString(),
          },
        ],
      });

      clearCart();
      showToast(`Order ${orderNumber} placed successfully!`);
      navigate(`/order-confirmation/${orderId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create order. Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#18211C]">Your bag is empty</h1>
        <p className="text-sm text-[#5A645E]">Add gifts to your bag before proceeding to checkout.</p>
        <Link to="/category/all" className="inline-block px-6 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg">
          Explore Gifts
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F7] min-h-[80vh] py-10">
      <SeoHead title="Secure Checkout" description="Complete delivery details, gift note, and payment." />

      <div className="max-w-[1240px] mx-auto px-4 lg:px-6">
        <div className="flex items-center justify-between gap-4 mb-8">
          <h1 className="font-display text-3xl lg:text-4xl font-semibold text-[#18211C]">
            Secure Checkout
          </h1>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#5A645E]">
            <Lock className="w-3.5 h-3.5 text-[#1F4E3D]" />
            Protected by Firebase Auth &amp; Verified Rules
          </span>
        </div>

        {/* Auth Gate Banner if not logged in */}
        {!user && (
          <div className="mb-8 p-6 bg-white border border-[#E7E2DA] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-[#18211C] font-sans">Sign in to complete your order</h2>
              <p className="text-xs text-[#5A645E] mt-0.5">
                Orders are linked to your verified account for live tracking, receipts, and privacy protection.
              </p>
            </div>
            <div className="flex gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                Continue with Google
              </button>
              <Link
                to="/login?next=/checkout"
                className="px-4 py-2 text-xs font-medium border border-[#E7E2DA] text-[#18211C] rounded-lg hover:bg-[#FAF9F7]"
              >
                Email Login
              </Link>
            </div>
          </div>
        )}

        {user && !user.emailVerified && (
          <div className="mb-6 p-4 bg-[#FBF1F3] border border-[#F0D0D8] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#8E2A41]">
            <span>Please verify your email address ({user.email}) before placing an order.</span>
            <button
              type="button"
              onClick={() => {
                void resendVerificationEmail();
                showToast('Verification email resent.');
              }}
              className="px-3 py-1.5 bg-white border border-[#E7E2DA] rounded-md text-[#18211C] font-medium"
            >
              Resend Verification Link
            </button>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-[#FBF1F3] border border-[#F0D0D8] text-sm text-[#8E2A41] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Customer Information */}
            <section className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                1. Customer Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
              </div>
            </section>

            {/* Step 2: Delivery Information */}
            <section className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                  2. Recipient Delivery Address
                </h2>
                {savedAddresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => applySavedAddress(a)}
                        className="px-3 py-1 text-xs bg-[#EFF5F2] text-[#1F4E3D] rounded-md font-medium hover:bg-[#E1ECE6]"
                      >
                        Use: {a.label || a.recipientName} ({a.pincode})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Recipient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Who is receiving this gift?"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Recipient Mobile *</label>
                  <input
                    type="tel"
                    required
                    value={recipientPhone}
                    onChange={(e) => setRecipientPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Apartment / House / Floor</label>
                  <input
                    type="text"
                    value={apartment}
                    onChange={(e) => setApartment(e.target.value)}
                    placeholder="Flat 4B, Orchid Residency"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Street / Locality *</label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="14 Gulmohar Marg, Hauz Khas"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Landmark</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Metro Gate 2"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="110001"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#5A645E] mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5A645E] mb-1">Country</label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div
                className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
                  isPincodeAllowed
                    ? 'bg-[#EFF5F2] text-[#1F4E3D]'
                    : 'bg-[#FBF1F3] text-[#A63D55]'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0" />
                {matchedZone?.serviceable ? (
                  <span>
                    Deliverable to <strong>{matchedZone.city}, {matchedZone.state}</strong> ·{' '}
                    {matchedZone.sameDayEligible ? 'Same-Day Eligible' : 'Scheduled Delivery'}
                    {matchedZone.midnightEligible ? ' · Midnight Slots Available' : ''}
                  </span>
                ) : !hasConfiguredZones && isPincodeAllowed ? (
                  <span>Delivery available for PIN code {pincode.trim()}.</span>
                ) : (
                  <span>
                    {hasConfiguredZones
                      ? `PIN code ${pincode || '(empty)'} is not currently in the configured delivery zones.`
                      : 'Enter a valid 6-digit PIN code to schedule delivery.'}
                  </span>
                )}
              </div>
            </section>

            {/* Step 3: Delivery Scheduling */}
            <section className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                3. Delivery Scheduling
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Delivery Date *</label>
                  <input
                    type="date"
                    required
                    min={allSameDay && matchedZone?.sameDayEligible ? getTodayIsoDate() : getTomorrowIsoDate()}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Time Slot *</label>
                  <select
                    required
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                  >
                    {availableSlots.length === 0 ? (
                      <option value="">Enter a serviceable PIN code first</option>
                    ) : (
                      availableSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Delivery Instructions (Optional)</label>
                <input
                  type="text"
                  maxLength={300}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="e.g. Call on arrival at security gate, keep surprise discreet"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
            </section>

            {/* Step 4: Gift Details */}
            <section className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                4. Gift Card &amp; Personal Note
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Complimentary Printed Card Message</label>
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                    placeholder="Wishing you a radiant year ahead filled with warmth and joy..."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A645E] mb-1">Sender Display Name (on card)</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Leave blank to send anonymously"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg"
                  />
                </div>
              </div>
            </section>

            {/* Step 6: Payment Selection */}
            <section className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                5. Payment Method
              </h2>

              <div className="space-y-3">
                {settings.codEnabled && (
                  <label
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer ${
                      paymentMethod === 'cod' ? 'border-[#1F4E3D] bg-[#EFF5F2]' : 'border-[#E7E2DA]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 accent-[#1F4E3D]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#18211C]">Cash on Delivery (COD)</p>
                      <p className="text-xs text-[#5A645E] mt-0.5">
                        Pay securely in cash or UPI upon doorstep handover. Status recorded as &ldquo;COD - Pay on Delivery&rdquo;.
                      </p>
                    </div>
                  </label>
                )}

                {settings.testPaymentModeEnabled && (
                  <label
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer ${
                      paymentMethod === 'test_mode' ? 'border-[#1F4E3D] bg-[#EFF5F2]' : 'border-[#E7E2DA]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'test_mode'}
                      onChange={() => setPaymentMethod('test_mode')}
                      className="mt-1 accent-[#1F4E3D]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#18211C]">
                        Test Payment Mode (Explicitly Unverified Sandbox)
                      </p>
                      <p className="text-xs text-[#5A645E] mt-0.5">
                        Creates a real order in Firestore marked &ldquo;Test Mode - Unverified&rdquo; (never falsely marked as Paid). Use to test end-to-end fulfillment before adding live Razorpay keys.
                      </p>
                    </div>
                  </label>
                )}

                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer ${
                    paymentMethod === 'razorpay' ? 'border-[#1F4E3D] bg-[#EFF5F2]' : 'border-[#E7E2DA]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="mt-1 accent-[#1F4E3D]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#18211C]">
                      Razorpay Online Payment (UPI / Cards / NetBanking)
                    </p>
                    <p className="text-xs text-[#5A645E] mt-0.5">
                      Server-verified via <code className="font-mono-tabular">/api/payments/verify</code> HMAC-SHA256 signature validation. Requires <code className="font-mono-tabular">RAZORPAY_KEY_ID</code> &amp; <code className="font-mono-tabular">RAZORPAY_KEY_SECRET</code> configured on your deployment server.
                    </p>
                  </div>
                </label>
              </div>
            </section>
          </div>

          {/* Right Sticky Order Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#18211C]">Order Summary</h2>

              <div className="divide-y divide-[#F4F1EC] max-h-72 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.key} className="py-3 flex gap-3">
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F4F1EC] border border-[#E7E2DA] shrink-0">
                      <ResilientImage src={item.image} alt={item.title} width={140} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#18211C] line-clamp-2">{item.title}</p>
                      <p className="text-[11px] text-[#5A645E]">
                        Qty {item.quantity} {item.variantLabel ? `· ${item.variantLabel}` : ''}
                      </p>
                      <p className="text-xs font-semibold text-[#18211C] tabular-nums mt-0.5">
                        {formatPrice(item.price * item.quantity, currency)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E7E2DA] pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#5A645E]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#18211C]">{formatPrice(cartSubtotal, currency)}</span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-[#1F4E3D]">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">-{formatPrice(cartDiscount, currency)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5A645E]">
                  <span>Delivery ({isMidnightSlot ? 'Midnight' : 'Standard'})</span>
                  <span className="tabular-nums text-[#18211C]">
                    {deliveryCharge === 0 ? 'Complimentary' : formatPrice(deliveryCharge, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#5A645E]">
                  <span>GST ({settings.taxRatePercent}%)</span>
                  <span className="tabular-nums text-[#18211C]">{formatPrice(tax, currency)}</span>
                </div>
                <div className="border-t border-[#E7E2DA] pt-3 flex justify-between text-base font-semibold text-[#18211C]">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatPrice(grandTotal, currency)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={placingOrder || !user || !matchedZone?.serviceable}
                className="w-full py-3 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F] disabled:opacity-50 transition-colors"
              >
                {placingOrder ? 'Confirming Order...' : `Place Order · ${formatPrice(grandTotal, currency)}`}
              </button>

              <div className="space-y-1.5 text-[11px] text-[#5A645E] pt-1">
                <p className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#1F4E3D]" />
                  Price-masked doorstep delivery with gift card
                </p>
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1F4E3D]" />
                  100% freshness guarantee on flowers &amp; cakes
                </p>
                <p className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1F4E3D]" />
                  Instant order ID &amp; live tracking in Account
                </p>
              </div>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
