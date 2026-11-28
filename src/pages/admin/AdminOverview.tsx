import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import {
  fetchAdminLogs,
  fetchAllCustomersAdmin,
  fetchAllOrdersAdmin,
} from '../../services/storefrontService';
import type { AdminActivityLog, Order, UserProfile } from '../../types';
import { formatPrice, formatTimestamp } from '../../utils/format';

export function AdminOverview() {
  const { products, currency, isLiveFirestoreSeeded, seedingDatabase, seedDatabaseNow } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchAllOrdersAdmin().catch(() => []),
      fetchAllCustomersAdmin().catch(() => []),
      fetchAdminLogs().catch(() => []),
    ])
      .then(([ords, custs, actLogs]) => {
        setOrders(ords);
        setCustomers(custs);
        setLogs(actLogs);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const nonCancelled = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = nonCancelled.reduce((s, o) => s + (o.total || 0), 0);
    const pending = orders.filter((o) => o.orderStatus === 'Pending').length;
    const confirmed = orders.filter((o) => o.orderStatus === 'Confirmed').length;
    const delivered = orders.filter((o) => o.orderStatus === 'Delivered').length;
    const cancelled = orders.filter((o) => o.orderStatus === 'Cancelled').length;
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
    const outOfStock = products.filter((p) => !p.inStock || p.stock <= 0).length;
    const aov = nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;
    return {
      totalRevenue,
      totalOrders: orders.length,
      pending,
      confirmed,
      delivered,
      cancelled,
      totalCustomers: customers.length,
      totalProducts: products.length,
      lowStock,
      outOfStock,
      aov,
    };
  }, [orders, customers, products]);

  const statusChartData = useMemo(() => {
    const statuses = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    return statuses.map((status) => ({
      status,
      count: orders.filter((o) => o.orderStatus === status).length,
    }));
  }, [orders]);

  const revenueChartData = useMemo(() => {
    if (orders.length === 0) {
      return [
        { day: 'Day 1', revenue: 0 },
        { day: 'Day 2', revenue: 0 },
        { day: 'Today', revenue: 0 },
      ];
    }
    const byDate = new Map<string, number>();
    for (const ord of orders) {
      if (ord.orderStatus === 'Cancelled') continue;
      const key = ord.deliveryDate || 'Recent';
      byDate.set(key, (byDate.get(key) || 0) + (ord.total || 0));
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([day, revenue]) => ({ day, revenue }));
  }, [orders]);

  const topProducts = useMemo(() => {
    const counts = new Map<string, { title: string; sold: number; revenue: number }>();
    for (const o of orders) {
      if (o.orderStatus === 'Cancelled') continue;
      for (const item of o.items || []) {
        const cur = counts.get(item.productId) || { title: item.title, sold: 0, revenue: 0 };
        cur.sold += item.quantity;
        cur.revenue += item.price * item.quantity;
        counts.set(item.productId, cur);
      }
    }
    const list = Array.from(counts.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
    if (list.length > 0) return list;
    return products
      .filter((p) => p.isBestseller)
      .slice(0, 5)
      .map((p) => ({ title: p.title, sold: p.reviewCount, revenue: p.price * Math.min(10, p.stock) }));
  }, [orders, products]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#18211C]">Executive Overview</h1>
          <p className="text-xs text-[#5A645E] mt-0.5">
            Live Firebase metrics across orders, inventory, customers, and storefront operations.
          </p>
        </div>
        {!isLiveFirestoreSeeded && (
          <button
            type="button"
            disabled={seedingDatabase}
            onClick={() => void seedDatabaseNow()}
            className="px-4 py-2 text-xs font-medium bg-[#1F4E3D] text-white rounded-lg hover:bg-[#173D2F]"
          >
            {seedingDatabase ? 'Seeding Database...' : 'Initialize Live Firebase Catalog'}
          </button>
        )}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Revenue', value: formatPrice(stats.totalRevenue, currency) },
          { label: 'Total Orders', value: String(stats.totalOrders) },
          { label: 'Avg Order Value', value: formatPrice(stats.aov, currency) },
          { label: 'Customers', value: String(stats.totalCustomers) },
          { label: 'Catalog Products', value: String(stats.totalProducts) },
          { label: 'Pending Orders', value: String(stats.pending) },
          { label: 'Confirmed Orders', value: String(stats.confirmed) },
          { label: 'Delivered Orders', value: String(stats.delivered) },
          { label: 'Cancelled Orders', value: String(stats.cancelled) },
          { label: 'Low / Out of Stock', value: `${stats.lowStock} / ${stats.outOfStock}` },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4 bg-white border border-[#E7E2DA] rounded-xl">
            <p className="text-xs text-[#5A645E]">{kpi.label}</p>
            <p className="text-2xl font-semibold text-[#18211C] mt-1 font-mono-tabular">
              {loading ? '—' : kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#18211C] font-sans">Sales Revenue by Delivery Date</h2>
            <p className="text-xs text-[#5A645E]">Live revenue aggregated from non-cancelled Firestore orders</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EC" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#5A645E' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5A645E' }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#1F4E3D" fill="#EFF5F2" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-[#18211C] font-sans">Order Pipeline Breakdown</h2>
            <p className="text-xs text-[#5A645E]">Live counts across fulfilment statuses</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EC" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#5A645E' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A645E' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1F4E3D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-7 p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18211C] font-sans">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs font-medium text-[#1F4E3D] hover:underline">
              Manage all orders
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#5A645E] py-6">No customer orders recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E7E2DA] text-[#5A645E]">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Order #</th>
                    <th className="py-2 pr-3 font-medium">Customer</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F1EC]">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-3 font-mono-tabular font-medium text-[#18211C]">{o.orderNumber}</td>
                      <td className="py-2.5 pr-3 text-[#18211C]">{o.customerName}</td>
                      <td className="py-2.5 pr-3 text-[#1F4E3D] font-medium">{o.orderStatus}</td>
                      <td className="py-2.5 text-right font-mono-tabular font-semibold">
                        {formatPrice(o.total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top Products & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3">
            <h2 className="text-sm font-semibold text-[#18211C] font-sans">Top Products</h2>
            <div className="divide-y divide-[#F4F1EC] text-xs">
              {topProducts.map((tp) => (
                <div key={tp.title} className="py-2 flex items-center justify-between gap-2">
                  <span className="truncate text-[#18211C] font-medium">{tp.title}</span>
                  <span className="font-mono-tabular text-[#5A645E] shrink-0">
                    {formatPrice(tp.revenue, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-white border border-[#E7E2DA] rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18211C] font-sans">Recent Admin Activity</h2>
              <Link to="/admin/admins" className="text-xs text-[#1F4E3D] hover:underline">
                View all
              </Link>
            </div>
            {logs.length === 0 ? (
              <p className="text-xs text-[#5A645E]">Administrative changes will appear here automatically.</p>
            ) : (
              <div className="divide-y divide-[#F4F1EC] text-xs">
                {logs.slice(0, 5).map((log) => (
                  <div key={log.id} className="py-2">
                    <p className="text-[#18211C] font-medium">{log.action}</p>
                    <p className="text-[#5A645E] text-[11px]">
                      {log.adminEmail} · {formatTimestamp(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
