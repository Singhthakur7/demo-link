import React, { useEffect, useMemo, useState } from 'react';
import { Download, Printer, Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  adminUpdateCustomer,
  adminUpdateOrder,
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
} from '../../services/storefrontService';
import type { Order, OrderStatus, PaymentStatus, UserProfile } from '../../types';
import { formatPrice, formatTimestamp } from '../../utils/format';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Payment Failed',
  'Refund Pending',
  'Refunded',
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  'Pending',
  'COD - Pay on Delivery',
  'Test Mode - Unverified',
  'Paid',
  'Payment Failed',
  'Refund Pending',
  'Refunded',
];

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminOrders() {
  const { currency, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [editStatus, setEditStatus] = useState<OrderStatus>('Pending');
  const [editPayment, setEditPayment] = useState<PaymentStatus>('Pending');
  const [editTracking, setEditTracking] = useState('');
  const [editCourier, setEditCourier] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [timelineNote, setTimelineNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrders = async () => {
    setLoading(true);
    try {
      setOrders(await fetchAllOrdersAdmin());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter && o.orderStatus !== statusFilter) return false;
      if (paymentFilter && o.paymentStatus !== paymentFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q) ||
        o.deliveryAddress.recipientName.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const openOrder = (o: Order) => {
    setSelectedOrder(o);
    setEditStatus(o.orderStatus);
    setEditPayment(o.paymentStatus);
    setEditTracking(o.trackingNumber || '');
    setEditCourier(o.courierPartner || '');
    setEditNotes(o.internalNotes || '');
    setTimelineNote('');
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await adminUpdateOrder(selectedOrder.id, {
        orderStatus: editStatus,
        paymentStatus: editPayment,
        trackingNumber: editTracking,
        courierPartner: editCourier,
        internalNotes: editNotes,
        timelineNote: timelineNote.trim() || `Status updated to ${editStatus}`,
        existingTimeline: selectedOrder.timeline || [],
      });
      showToast(`Order ${selectedOrder.orderNumber} updated.`);
      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Order Control Center</h1>
          <p className="text-xs text-[#5A645E]">Search, filter, update fulfilment status, assign tracking, print invoices, and export.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'petal-crumb-orders.csv',
              filtered.map((o) => ({
                orderNumber: o.orderNumber,
                customerName: o.customerName,
                customerEmail: o.customerEmail,
                deliveryDate: o.deliveryDate,
                deliverySlot: o.deliverySlot,
                city: o.deliveryAddress.city,
                pincode: o.deliveryAddress.pincode,
                orderStatus: o.orderStatus,
                paymentStatus: o.paymentStatus,
                total: o.total,
              }))
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E7E2DA] bg-white rounded-lg hover:bg-[#FAF9F7] self-start"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, recipient, phone..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
        >
          <option value="">All Order Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
        >
          <option value="">All Payment Statuses</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E7E2DA] rounded-xl overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5A645E]">Loading orders...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5A645E]">No matching orders found.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF9F7] border-b border-[#E7E2DA] text-[#5A645E]">
              <tr>
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-3 font-medium">Customer</th>
                <th className="py-3 px-3 font-medium">Delivery Schedule</th>
                <th className="py-3 px-3 font-medium">Order Status</th>
                <th className="py-3 px-3 font-medium">Payment</th>
                <th className="py-3 px-3 text-right font-medium">Total</th>
                <th className="py-3 px-4 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F1EC]">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAF9F7]/60">
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-[#18211C]">{o.orderNumber}</td>
                  <td className="py-3 px-3">
                    <p className="font-medium text-[#18211C]">{o.customerName}</p>
                    <p className="text-[11px] text-[#5A645E]">{o.deliveryAddress.city} ({o.deliveryAddress.pincode})</p>
                  </td>
                  <td className="py-3 px-3 text-[#5A645E]">
                    <p className="text-[#18211C]">{o.deliveryDate}</p>
                    <p className="text-[11px]">{o.deliverySlot}</p>
                  </td>
                  <td className="py-3 px-3 font-medium text-[#1F4E3D]">{o.orderStatus}</td>
                  <td className="py-3 px-3 text-[#5A645E]">{o.paymentStatus}</td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-semibold">
                    {formatPrice(o.total, currency)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="px-3 py-1.5 text-xs font-medium bg-[#EFF5F2] text-[#1F4E3D] rounded-md hover:bg-[#E0ECE5]"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Manage Order Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSelectedOrder(null)} />
          <form
            onSubmit={handleSaveOrder}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 z-10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#18211C]">
                  Order #{selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#5A645E]">
                  Placed {formatTimestamp(selectedOrder.createdAt)} · {selectedOrder.customerEmail}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-[#E7E2DA] rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
                <button type="button" onClick={() => setSelectedOrder(null)} className="p-1.5 text-[#5A645E]">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#FAF9F7] p-4 rounded-xl border border-[#E7E2DA]">
              <div>
                <p className="font-semibold text-[#18211C]">Recipient &amp; Address</p>
                <p className="mt-1">{selectedOrder.deliveryAddress.recipientName}</p>
                <p>{selectedOrder.deliveryAddress.street}, {selectedOrder.deliveryAddress.city} {selectedOrder.deliveryAddress.pincode}</p>
                <p>Phone: {selectedOrder.deliveryAddress.recipientPhone}</p>
              </div>
              <div>
                <p className="font-semibold text-[#18211C]">Delivery &amp; Gift Note</p>
                <p className="mt-1">{selectedOrder.deliveryDate} · {selectedOrder.deliverySlot}</p>
                {selectedOrder.giftMessage && <p className="text-[#1F4E3D] mt-1">Note: &ldquo;{selectedOrder.giftMessage}&rdquo;</p>}
              </div>
            </div>

            <div className="divide-y divide-[#F4F1EC] border border-[#E7E2DA] rounded-xl px-4 text-xs">
              {selectedOrder.items.map((item) => (
                <div key={item.key} className="py-2.5 flex justify-between">
                  <div>
                    <p className="font-semibold text-[#18211C]">{item.title} × {item.quantity}</p>
                    {item.personalisationText && <p className="text-[#1F4E3D]">Personalisation: {item.personalisationText}</p>}
                  </div>
                  <span className="font-mono-tabular font-semibold">{formatPrice(item.price * item.quantity, currency)}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Order Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Payment / Refund Status</label>
                <select
                  value={editPayment}
                  onChange={(e) => setEditPayment(e.target.value as PaymentStatus)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
                >
                  {PAYMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Tracking Number</label>
                <input
                  type="text"
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Courier / Rider Partner</label>
                <input
                  type="text"
                  value={editCourier}
                  onChange={(e) => setEditCourier(e.target.value)}
                  placeholder="Atelier Concierge Fleet / BlueDart"
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Internal Admin Notes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#5A645E] mb-1">Timeline Update Note</label>
                <input
                  type="text"
                  value={timelineNote}
                  onChange={(e) => setTimelineNote(e.target.value)}
                  placeholder="e.g. Bouquet conditioned and handed to local courier"
                  className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[#F4F1EC]">
              <button type="button" onClick={() => setSelectedOrder(null)} className="px-4 py-2 text-xs border border-[#E7E2DA] rounded-lg">
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
              >
                {saving ? 'Updating...' : 'Save Order Update'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminCustomers() {
  const { currency, showToast } = useStore();
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserProfile | null>(null);
  const [statusEdit, setStatusEdit] = useState<'active' | 'suspended'>('active');
  const [notesEdit, setNotesEdit] = useState('');

  const loadData = async () => {
    const [custs, ords] = await Promise.all([
      fetchAllCustomersAdmin().catch(() => []),
      fetchAllOrdersAdmin().catch(() => []),
    ]);
    setCustomers(custs);
    setOrders(ords);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .map((c) => {
        const custOrders = orders.filter((o) => o.customerUid === c.uid);
        const totalSpent = custOrders
          .filter((o) => o.orderStatus !== 'Cancelled')
          .reduce((sum, o) => sum + (o.total || 0), 0);
        return { ...c, computedOrders: custOrders.length, computedSpent: totalSpent, custOrders };
      })
      .filter(
        (c) =>
          !q ||
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.phone || '').toLowerCase().includes(q)
      );
  }, [customers, orders, search]);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await adminUpdateCustomer(selected.uid, { status: statusEdit, adminNotes: notesEdit });
      showToast('Customer record updated.');
      setSelected(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update customer.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Customer Directory</h1>
          <p className="text-xs text-[#5A645E]">
            Authorized admin view of customer profiles and order history. Passwords and auth secrets are never stored or accessible.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadCsv(
              'petal-crumb-customers.csv',
              enriched.map((c) => ({
                uid: c.uid,
                fullName: c.fullName,
                email: c.email,
                phone: c.phone || '',
                status: c.status,
                orders: c.computedOrders,
                totalSpent: c.computedSpent,
              }))
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#E7E2DA] bg-white rounded-lg"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#5A645E] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, email, or phone..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E7E2DA] rounded-lg"
        />
      </div>

      <div className="bg-white border border-[#E7E2DA] rounded-xl overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#FAF9F7] border-b border-[#E7E2DA] text-[#5A645E]">
            <tr>
              <th className="py-3 px-4 font-medium">Customer</th>
              <th className="py-3 px-3 font-medium">UID</th>
              <th className="py-3 px-3 font-medium">Status</th>
              <th className="py-3 px-3 font-medium">Orders</th>
              <th className="py-3 px-3 text-right font-medium">Total Spent</th>
              <th className="py-3 px-4 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F4F1EC]">
            {enriched.map((c) => (
              <tr key={c.uid}>
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#18211C]">{c.fullName}</p>
                  <p className="text-[11px] text-[#5A645E]">{c.email} {c.phone ? `· ${c.phone}` : ''}</p>
                </td>
                <td className="py-3 px-3 font-mono-tabular text-[11px] text-[#5A645E]">{c.uid.slice(0, 12)}...</td>
                <td className="py-3 px-3 capitalize font-medium text-[#1F4E3D]">{c.status}</td>
                <td className="py-3 px-3 font-mono-tabular">{c.computedOrders}</td>
                <td className="py-3 px-3 text-right font-mono-tabular font-semibold">
                  {formatPrice(c.computedSpent, currency)}
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(c);
                      setStatusEdit(c.status);
                      setNotesEdit(c.adminNotes || '');
                    }}
                    className="px-3 py-1.5 text-xs font-medium bg-[#EFF5F2] text-[#1F4E3D] rounded-md"
                  >
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSelected(null)} />
          <form
            onSubmit={handleSaveCustomer}
            className="relative bg-white border border-[#E7E2DA] rounded-2xl max-w-lg w-full p-6 space-y-4 z-10 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#F4F1EC] pb-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#18211C]">{selected.fullName}</h2>
                <p className="text-xs text-[#5A645E]">{selected.email}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="p-1.5 text-[#5A645E]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A645E] mb-1">Account Status</label>
              <select
                value={statusEdit}
                onChange={(e) => setStatusEdit(e.target.value as 'active' | 'suspended')}
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg bg-white"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A645E] mb-1">Internal Administrative Notes</label>
              <textarea
                rows={3}
                value={notesEdit}
                onChange={(e) => setNotesEdit(e.target.value)}
                placeholder="VIP preferences, corporate invoicing contact, etc."
                className="w-full px-3 py-2 text-sm border border-[#E7E2DA] rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 text-xs border border-[#E7E2DA] rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
