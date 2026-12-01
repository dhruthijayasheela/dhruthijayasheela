import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Coins, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { RewardSummary } from '../types';
import { formatDateTime, formatInr } from '../utils/format';

const EARN_RULES = [
  { action: 'Create a crop product listing', points: '+10 pts' },
  { action: 'Complete a verified crop sale', points: '+50 pts' },
  { action: 'Complete your farmer or buyer profile', points: '+10 pts' },
  { action: 'Participate in live crop bidding', points: '+5 pts' },
  { action: 'Daily market intelligence check-in', points: '+5 pts' },
];

export function RewardsPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [rewards, setRewards] = useState<RewardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [redeemAmount, setRedeemAmount] = useState('20');
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState('');

  const loadRewards = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const res = await apiRequest<RewardSummary>('/api/rewards');
      setRewards(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rewards ledger.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadRewards();
  }, [loadRewards]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl bg-white border border-neutral-200 p-8 text-center">
        <h1 className="text-xl font-bold text-[#14221B]">AgriDirect Rewards</h1>
        <p className="text-sm text-neutral-600 mt-2">
          Sign in to track points earned from listings, bids, and completed sales, and redeem them
          for agricultural equipment.
        </p>
        <Link
          to="/auth"
          state={{ from: '/rewards' }}
          className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
        >
          Sign In to View Rewards
        </Link>
      </div>
    );
  }

  const handleRedeemToWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    const pts = Number(redeemAmount);
    if (!Number.isInteger(pts) || pts <= 0) {
      showToast('Enter a positive whole number of points.', 'error');
      return;
    }
    setRedeeming(true);
    try {
      const res = await apiRequest<{
        redeemedPoints: number;
        creditedInr: number;
        totalPoints: number;
      }>('/api/rewards/redeem', {
        method: 'POST',
        body: JSON.stringify({ points: pts }),
      });
      showToast(
        `Redeemed ${res.redeemedPoints} points for ${formatInr(res.creditedInr)} store credit!`
      );
      await loadRewards();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Redemption failed.', 'error');
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Rewards Dashboard</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Every point is server-verified (1 point = ₹5 value toward agricultural inputs and tools).
          </p>
        </div>
        <Link
          to="/equipment"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Spend in Equipment Store</span>
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Available Points</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-emerald-700">
            {loading ? '—' : rewards?.totalPoints ?? 0}
          </p>
          <p className="mt-1 text-xs text-neutral-600 font-mono">
            Worth {formatInr((rewards?.totalPoints ?? 0) * 5)} in equipment credit
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Lifetime Earned</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#14221B]">
            {loading ? '—' : rewards?.lifetimeEarned ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-neutral-200 p-5">
          <p className="text-xs font-medium text-neutral-500">Lifetime Redeemed</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-amber-700">
            {loading ? '—' : rewards?.lifetimeRedeemed ?? 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Earn Rules & Quick Redeem */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white border border-neutral-200 p-6">
            <h2 className="text-base font-semibold text-[#14221B] flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-700" />
              <span>How Points Are Awarded</span>
            </h2>
            <div className="mt-4 divide-y divide-neutral-100 text-sm">
              {EARN_RULES.map((rule) => (
                <div key={rule.action} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-neutral-700">{rule.action}</span>
                  <span className="font-mono font-semibold text-emerald-700 shrink-0">
                    {rule.points}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleRedeemToWallet}
            className="rounded-2xl bg-white border border-neutral-200 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#14221B] flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-700" />
              <span>Convert Points to Demo Store Credit</span>
            </h2>
            <p className="text-xs text-neutral-600">
              Convert points directly into demo wallet credit (₹5 per point) or apply points at
              checkout in the Equipment Store.
            </p>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max={Math.max(1, rewards?.totalPoints ?? 0)}
                step="1"
                value={redeemAmount}
                onChange={(e) => setRedeemAmount(e.target.value)}
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              <button
                type="submit"
                disabled={redeeming || (rewards?.totalPoints ?? 0) === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 disabled:opacity-50"
              >
                <span>{redeeming ? 'Redeeming...' : 'Convert'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>

        {/* Transaction History */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-neutral-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200">
            <h2 className="text-base font-semibold text-[#14221B]">Points Ledger</h2>
          </div>
          {loading ? (
            <div className="p-8 text-sm text-neutral-500">Loading history...</div>
          ) : !rewards || rewards.transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-500">
              No reward transactions recorded yet. List a crop or place a bid to earn your first points.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {rewards.transactions.map((tx) => (
                <div key={tx.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#14221B]">{tx.description}</p>
                    <p className="text-xs text-neutral-500 font-mono mt-0.5">
                      {tx.action} · {formatDateTime(tx.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                      tx.type === 'earn' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {tx.type === 'earn' ? `+${tx.points}` : `-${tx.points}`} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
