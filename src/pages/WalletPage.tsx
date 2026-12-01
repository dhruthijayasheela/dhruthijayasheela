import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, Info, PlusCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { WalletSummary } from '../types';
import { formatDateTime, formatInr } from '../utils/format';

const PRESET_TOPUPS = [2500, 10000, 25000, 50000];

export function WalletPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [topupAmount, setTopupAmount] = useState('10000');
  const [processing, setProcessing] = useState(false);

  const loadWallet = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const res = await apiRequest<WalletSummary>('/api/wallet');
      setWallet(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load digital wallet.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl bg-white border border-neutral-200 p-8 text-center">
        <h1 className="text-xl font-bold text-[#14221B]">Digital Wallet</h1>
        <p className="text-sm text-neutral-600 mt-2">
          Sign in to view your demo wallet balance, bid settlements, equipment purchases, and
          transaction ledger.
        </p>
        <Link
          to="/auth"
          state={{ from: '/wallet' }}
          className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
        >
          Sign In to Access Wallet
        </Link>
      </div>
    );
  }

  const handleSimulatedTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(topupAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      showToast('Enter at least ₹100 for a simulated demo top-up.', 'error');
      return;
    }
    setProcessing(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      showToast(res.message);
      await loadWallet();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Top-up failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#14221B]">Digital Wallet (Demo Ledger)</h1>
        <p className="text-sm text-neutral-600 mt-0.5">
          Track crop bid settlements, equipment purchases, and simulated wallet funds.
        </p>
      </div>

      {/* Explicit Demo Payment Notice */}
      <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 flex items-start gap-3 text-xs text-amber-950">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>Simulated Demo Transactions:</strong> No real banking rail or payment gateway
          (UPI/Razorpay/Stripe) is connected. Balances and top-ups below simulate agricultural
          settlements for testing workflows safely.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-[#14221B] text-white p-6">
            <p className="text-xs text-emerald-300 font-medium">Available Demo Balance</p>
            <p className="mt-2 text-3xl font-bold font-mono tabular-nums">
              {loading ? '—' : formatInr(wallet?.balance ?? 0)}
            </p>
            <p className="mt-2 text-xs text-neutral-300">
              Used for simulated bid settlements and Equipment Store orders.
            </p>
          </div>

          <form
            onSubmit={handleSimulatedTopup}
            className="rounded-2xl bg-white border border-neutral-200 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-[#14221B] flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-emerald-700" />
              <span>Simulated Add Money (Demo)</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {PRESET_TOPUPS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopupAmount(String(amt))}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                    Number(topupAmount) === amt
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-800 font-semibold'
                      : 'border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  +{formatInr(amt)}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min="100"
                max="500000"
                step="100"
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
              <button
                type="submit"
                disabled={processing}
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
              >
                {processing ? 'Adding...' : 'Add Demo Funds'}
              </button>
            </div>
          </form>
        </div>

        {/* Transaction Ledger */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-neutral-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14221B]">Transaction History</h2>
            <span className="text-xs font-mono text-neutral-500">
              {wallet?.transactions.length ?? 0} entries
            </span>
          </div>

          {loading ? (
            <div className="p-8 text-sm text-neutral-500">Loading transactions...</div>
          ) : !wallet || wallet.transactions.length === 0 ? (
            <div className="p-10 text-center text-sm text-neutral-500">
              No wallet activity yet.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {wallet.transactions.map((tx) => (
                <div key={tx.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        tx.type === 'credit'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {tx.type === 'credit' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#14221B] truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-neutral-500 font-mono mt-0.5">
                        Demo Transaction · {formatDateTime(tx.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-sm font-semibold shrink-0 ${
                      tx.type === 'credit' ? 'text-emerald-700' : 'text-[#14221B]'
                    }`}
                  >
                    {tx.type === 'credit' ? '+' : '-'}
                    {formatInr(tx.amount)}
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
