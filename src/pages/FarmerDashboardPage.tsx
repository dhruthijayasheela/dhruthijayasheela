import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, ArrowRight } from 'lucide-react';
import { ProductFormModal, type ProductFormValues } from '../components/ProductFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { apiRequest } from '../services/apiClient';
import type { CropBid, CropOrder, CropProduct, RewardSummary } from '../types';
import { formatDateTime, formatInr } from '../utils/format';

export function FarmerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<CropProduct[]>([]);
  const [bids, setBids] = useState<CropBid[]>([]);
  const [orders, setOrders] = useState<CropOrder[]>([]);
  const [rewards, setRewards] = useState<RewardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setError('');
    try {
      const [prodRes, bidRes, ordRes, rewRes] = await Promise.all([
        apiRequest<{ products: CropProduct[] }>(`/api/products?farmerId=${encodeURIComponent(user.id)}`),
        apiRequest<{ bids: CropBid[] }>('/api/bids'),
        apiRequest<{ orders: CropOrder[] }>('/api/orders'),
        apiRequest<RewardSummary>('/api/rewards'),
      ]);
      setProducts(prodRes.products);
      setBids(bidRes.bids);
      setOrders(ordRes.orders);
      setRewards(rewRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useRealtimeUpdates(Boolean(user), loadDashboard);

  const handleCreateProduct = async (values: ProductFormValues) => {
    setSubmitting(true);
    try {
      const res = await apiRequest<{ product: CropProduct; awardedPoints: number }>('/api/products', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setModalOpen(false);
      showToast(`${res.product.cropName} listed! +${res.awardedPoints} reward points earned.`);
      await loadDashboard();
    } finally {
      setSubmitting(false);
    }
  };

  const activeListings = products.filter((p) => p.status !== 'Sold').length;
  const acceptedBidsCount = bids.filter((b) => b.status === 'Accepted').length;
  const totalEarnings = orders
    .filter((o) => o.farmerId === user?.id)
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const chartData = useMemo(() => {
    return products.slice(0, 6).map((p) => ({
      name: p.cropName.length > 16 ? `${p.cropName.slice(0, 14)}…` : p.cropName,
      expectedValue: Math.round(p.expectedPrice * p.quantity),
      bidsReceived: p.bidsCount,
    }));
  }, [products]);

  const recentActivity = useMemo(() => {
    const items = [
      ...bids.map((b) => ({
        id: `b_${b.id}`,
        title: `Bid ${b.status}: ${b.cropName}`,
        detail: `${b.buyerBusinessName || b.buyerName} · ${formatInr(b.offeredPrice)}/${b.unit} × ${b.quantity}`,
        time: b.updatedAt,
        link: '/bidding',
      })),
      ...orders.map((o) => ({
        id: `o_${o.id}`,
        title: `Order Confirmed: ${o.cropName}`,
        detail: `${formatInr(o.totalAmount)} · Buyer: ${o.buyerName}`,
        time: o.createdAt,
        link: '/bidding',
      })),
    ];
    return items.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 6);
  }, [bids, orders]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-white border border-neutral-200 animate-pulse" />
          ))}
        </div>
        <div className="h-80 rounded-xl bg-white border border-neutral-200 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Farmer Overview</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Track active harvest lots, incoming buyer offers, sales revenue, and earned points.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Crop Listing</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Active Listings</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#14221B]">
            {activeListings}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Total Bids Received</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#14221B]">
            {bids.length}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Accepted Bids</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {acceptedBidsCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Total Sales Earnings</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#14221B]">
            {formatInr(totalEarnings)}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Reward Points</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {rewards?.totalPoints ?? 0}
          </p>
        </div>
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#14221B]">
                Crop Listing Valuation (₹)
              </h2>
              <p className="text-xs text-neutral-500">
                Expected inventory value across your current crop lots
              </p>
            </div>
            <Link
              to="/listings"
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              <span>All Listings</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {chartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-neutral-500">
              <p>No crop listings yet.</p>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="mt-3 text-emerald-700 font-medium hover:underline"
              >
                Publish your first harvest lot
              </button>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#526059' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#526059' }} />
                  <Tooltip
                    formatter={(value) => [formatInr(Number(value ?? 0)), 'Lot Value']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E5E7EB',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="expectedValue" fill="#15803D" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-neutral-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#14221B]">Recent Activity</h2>
            <Link
              to="/bidding"
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
            >
              Open Bidding
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <p className="text-sm text-neutral-500 py-8 text-center">
              Incoming buyer bids and confirmed orders will appear here.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {recentActivity.map((act) => (
                <Link
                  key={act.id}
                  to={act.link}
                  className="block py-3 hover:bg-neutral-50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#14221B] truncate">{act.title}</span>
                    <span className="text-[11px] font-mono text-neutral-500 shrink-0">
                      {formatDateTime(act.time)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-0.5 truncate">{act.detail}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <ProductFormModal
        open={modalOpen}
        defaultLocation={
          user?.farmerProfile
            ? [user.farmerProfile.district, user.farmerProfile.state].filter(Boolean).join(', ')
            : ''
        }
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateProduct}
      />
    </div>
  );
}
