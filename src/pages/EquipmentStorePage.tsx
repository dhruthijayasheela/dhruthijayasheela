import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import { MediaArtwork } from '../components/MediaArtwork';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type {
  EquipmentCategory,
  EquipmentItem,
  EquipmentOrder,
  RewardSummary,
  WalletSummary,
} from '../types';
import { formatDateTime, formatInr } from '../utils/format';

const EQUIPMENT_CATEGORIES: ('All' | EquipmentCategory)[] = [
  'All',
  'Seeds',
  'Fertilizers',
  'Sprayers',
  'Irrigation',
  'Farming Tools',
  'Protective Gear',
];

export function EquipmentStorePage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [orders, setOrders] = useState<EquipmentOrder[]>([]);
  const [rewards, setRewards] = useState<RewardSummary | null>(null);
  const [wallet, setWallet] = useState<WalletSummary | null>(null);

  const [category, setCategory] = useState<'All' | EquipmentCategory>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [cart, setCart] = useState<{ item: EquipmentItem; quantity: number }[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [useRewardPoints, setUseRewardPoints] = useState(true);
  const [shippingAddress, setShippingAddress] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  const loadStore = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('search', search.trim());

      const eqRes = await apiRequest<{ equipment: EquipmentItem[] }>(
        `/api/equipment?${params.toString()}`
      );
      setEquipment(eqRes.equipment);

      if (isAuthenticated) {
        const [ordRes, rewRes, walRes] = await Promise.all([
          apiRequest<{ orders: EquipmentOrder[] }>('/api/equipment/orders'),
          apiRequest<RewardSummary>('/api/rewards'),
          apiRequest<WalletSummary>('/api/wallet'),
        ]);
        setOrders(ordRes.orders);
        setRewards(rewRes);
        setWallet(walRes);
      }
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }, [category, search, isAuthenticated]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  useEffect(() => {
    if (user?.farmerProfile) {
      const addr = [user.farmerProfile.village, user.farmerProfile.district, user.farmerProfile.state]
        .filter(Boolean)
        .join(', ');
      if (addr && !shippingAddress) setShippingAddress(addr);
    } else if (user?.buyerProfile?.location && !shippingAddress) {
      setShippingAddress(user.buyerProfile.location);
    }
  }, [user, shippingAddress]);

  const addToCart = (item: EquipmentItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.stock) {
          showToast(`Maximum available stock (${item.stock}) reached.`, 'info');
          return prev;
        }
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
    showToast(`Added ${item.name} to cart.`);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.item.id !== id) return c;
          const next = c.quantity + delta;
          if (next <= 0) return null;
          return { ...c, quantity: Math.min(next, c.item.stock) };
        })
        .filter((x): x is { item: EquipmentItem; quantity: number } => Boolean(x))
    );
  };

  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);
  const subtotal = cart.reduce((sum, c) => sum + c.item.price * c.quantity, 0);
  const maxCartPoints = cart.reduce(
    (sum, c) => sum + c.item.maxRedeemablePoints * c.quantity,
    0
  );
  const availablePoints = rewards?.totalPoints ?? 0;
  const appliedPoints = useRewardPoints ? Math.min(availablePoints, maxCartPoints) : 0;
  const pointsDiscount = Math.min(subtotal, appliedPoints * 5);
  const netPayable = Math.max(0, subtotal - pointsDiscount);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in to complete your equipment order.', 'info');
      return;
    }
    if (cart.length === 0) return;

    setCheckingOut(true);
    try {
      const res = await apiRequest<{ order: EquipmentOrder }>('/api/equipment/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((c) => ({ equipmentId: c.item.id, quantity: c.quantity })),
          pointsToRedeem: appliedPoints,
          shippingAddress: shippingAddress.trim(),
        }),
      });
      setCart([]);
      setCartOpen(false);
      showToast(`Order ${res.order.id} confirmed! Total paid: ${formatInr(res.order.netPaidInr)}.`);
      await loadStore();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Checkout failed.', 'error');
    } finally {
      setCheckingOut(false);
    }
  };

  const orderHistory = useMemo(() => orders.slice(0, 5), [orders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Agricultural Equipment Store</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Seeds, organic fertilizers, sprayers, drip irrigation kits, and field safety gear.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#14221B] text-white text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Cart ({cartCount})</span>
          {subtotal > 0 && (
            <span className="font-mono text-emerald-300">· {formatInr(subtotal)}</span>
          )}
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-white border border-neutral-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search seeds, sprayers, tools..."
            className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {EQUIPMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-emerald-700 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-96 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {equipment.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl bg-white border border-neutral-200 overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                <MediaArtwork src={item.imageUrl} alt={item.name} title={item.name} />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.unitLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.stock} in stock</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-[#14221B]">{item.name}</h2>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{item.description}</p>
                  <p className="mt-2.5 text-xs text-neutral-500">
                    {item.specifications.join(' · ')}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-neutral-100">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-bold font-mono tabular-nums text-[#14221B]">
                      {formatInr(item.price)}
                    </span>
                    <span className="text-xs text-emerald-700 font-medium">
                      Up to {item.maxRedeemablePoints} pts redeemable
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={item.stock === 0}
                    onClick={() => addToCart(item)}
                    className="mt-3 w-full py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-50"
                  >
                    {item.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Recent Equipment Orders */}
      {isAuthenticated && orderHistory.length > 0 && (
        <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200">
            <h2 className="text-base font-semibold text-[#14221B]">Your Equipment Orders</h2>
          </div>
          <div className="divide-y divide-neutral-100 text-sm">
            {orderHistory.map((ord) => (
              <div key={ord.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[#14221B]">
                    {ord.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                  </p>
                  <p className="text-xs text-neutral-500 font-mono mt-0.5">
                    {ord.id} · {formatDateTime(ord.createdAt)} · Ship to: {ord.shippingAddress}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold text-[#14221B]">
                    {formatInr(ord.netPaidInr)}
                  </p>
                  {ord.pointsRedeemed > 0 && (
                    <p className="text-xs text-emerald-700">
                      Saved {formatInr(ord.pointsDiscountInr)} ({ord.pointsRedeemed} pts)
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Slide-Over Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-neutral-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#14221B]">Equipment Cart</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <p className="text-sm text-neutral-500 text-center py-12">
                  Your equipment cart is empty.
                </p>
              ) : (
                cart.map(({ item, quantity }) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 pb-4 border-b border-neutral-100"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#14221B]">{item.name}</p>
                      <p className="text-xs font-mono text-neutral-500 mt-0.5">
                        {formatInr(item.price)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -1)}
                        className="p-1.5 rounded border border-neutral-200 hover:bg-neutral-50"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-sm w-6 text-center">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, 1)}
                        className="p-1.5 rounded border border-neutral-200 hover:bg-neutral-50"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -quantity)}
                        className="p-1.5 rounded text-red-600 hover:bg-red-50"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <form onSubmit={handleCheckout} className="p-6 border-t border-neutral-200 bg-[#F8F7F4] space-y-4">
                {!isAuthenticated ? (
                  <div className="text-sm text-neutral-700">
                    <Link to="/auth" className="font-medium text-emerald-700 hover:underline">
                      Sign in
                    </Link>{' '}
                    to redeem reward points and complete your demo checkout.
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <label className="flex items-center gap-2 font-medium text-[#14221B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useRewardPoints}
                          onChange={(e) => setUseRewardPoints(e.target.checked)}
                          className="rounded border-neutral-300 text-emerald-700 focus:ring-emerald-700"
                        />
                        <span>Redeem {appliedPoints} pts (Avail: {availablePoints})</span>
                      </label>
                      <span className="font-mono text-emerald-700 font-semibold">
                        -{formatInr(pointsDiscount)}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Delivery Address
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Village / Town, District, State"
                        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      />
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between text-neutral-600">
                        <span>Subtotal</span>
                        <span className="font-mono">{formatInr(subtotal)}</span>
                      </div>
                      <div className="flex justify-between font-bold text-[#14221B] pt-1 border-t border-neutral-200">
                        <span>Net Demo Wallet Total</span>
                        <span className="font-mono">{formatInr(netPayable)}</span>
                      </div>
                      <p className="text-[11px] text-neutral-500">
                        Demo Wallet Balance: {formatInr(wallet?.balance ?? 0)}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={checkingOut}
                      className="w-full py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {checkingOut ? 'Confirming Order...' : 'Complete Demo Checkout'}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
