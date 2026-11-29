import React, { useState } from 'react';
import { CheckCircle2, MapPin, X, AlertCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../utils/format';

export function LocationModal() {
  const {
    locationModalOpen,
    setLocationModalOpen,
    selectedPincode,
    setSelectedPincode,
    deliveryZones,
    currency,
  } = useStore();

  const [inputPin, setInputPin] = useState(selectedPincode);
  const matched = deliveryZones.find((z) => z.pincode === inputPin.trim());

  if (!locationModalOpen) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPin.trim()) return;
    setSelectedPincode(inputPin.trim());
    setLocationModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/45" onClick={() => setLocationModalOpen(false)} />
      <div className="relative bg-white border border-[#E7E2DA] rounded-xl max-w-lg w-full p-6 shadow-2xl z-10 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#18211C]">
              Select Delivery Location
            </h2>
            <p className="text-xs text-[#5A645E] mt-1">
              Enter your recipient’s 6-digit PIN code to check live same-day and midnight delivery slots.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            aria-label="Close modal"
            className="p-1.5 text-[#5A645E] hover:text-[#18211C] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleApply} className="flex gap-2">
          <input
            type="text"
            value={inputPin}
            onChange={(e) => setInputPin(e.target.value)}
            placeholder="Enter 6-digit PIN code (e.g. 110001)"
            maxLength={10}
            className="flex-1 px-3.5 py-2.5 text-sm border border-[#E7E2DA] rounded-lg focus:border-[#1F4E3D] focus:outline-none font-mono-tabular"
          />
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
          >
            Apply
          </button>
        </form>

        {inputPin.trim().length >= 4 && (
          <div
            className={`p-3.5 rounded-lg border text-xs ${
              (matched && matched.serviceable) || (deliveryZones.length === 0 && /^\d{6}$/.test(inputPin.trim()))
                ? 'bg-[#EFF5F2] border-[#CFE1D7] text-[#1F4E3D]'
                : 'bg-[#FBF1F3] border-[#F0D3DA] text-[#A63D55]'
            }`}
          >
            {matched && matched.serviceable ? (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Serviceable: {matched.city}, {matched.state} ({matched.pincode})
                  </p>
                  <p>
                    Delivery fee: {formatPrice(matched.deliveryFee, currency)} ·{' '}
                    {matched.sameDayEligible ? 'Same-Day Eligible' : 'Next-Day Scheduled'}
                    {matched.midnightEligible ? ' · Midnight Delivery Available' : ''}
                  </p>
                </div>
              </div>
            ) : deliveryZones.length === 0 ? (
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  {/^\d{6}$/.test(inputPin.trim())
                    ? `PIN code ${inputPin.trim()} is ready for delivery.`
                    : 'Please enter a valid 6-digit PIN code.'}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>
                  PIN code &ldquo;{inputPin.trim()}&rdquo; is not configured in delivery zones yet.
                </p>
              </div>
            )}
          </div>
        )}

        {deliveryZones.filter((z) => z.serviceable).length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#5A645E]">Configured Serviceable Cities</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {deliveryZones
                .filter((z) => z.serviceable)
                .map((zone) => (
                  <button
                    key={zone.pincode}
                    type="button"
                    onClick={() => {
                      setInputPin(zone.pincode);
                      setSelectedPincode(zone.pincode);
                      setLocationModalOpen(false);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-2 text-left text-xs border rounded-lg transition-colors ${
                      selectedPincode === zone.pincode
                        ? 'border-[#1F4E3D] bg-[#EFF5F2] text-[#1F4E3D] font-medium'
                        : 'border-[#E7E2DA] hover:border-[#1F4E3D]/50 text-[#18211C]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {zone.city} <span className="text-[#5A645E] font-mono-tabular">{zone.pincode}</span>
                    </span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
