import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Ban } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { apiRequest } from '../services/apiClient';
import type { BidStatus, CropBid, CropOrder } from '../types';
import { formatDateTime, formatInr } from '../utils/format';

type StatusFilter = 'All' | BidStatus;

export function LiveBiddingPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [bids, setBids] = useState<CropBid[]>([]);
  const [orders, setOrders] = useState<CropOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pendingAction, setPendingAction] = useState<{
    bid: CropBid;
    action: 'accept' | 'reject' | 'cancel';
  } | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const [bidRes, ordRes] = await Promise.all([
        apiRequest<{ bids: CropBid[] }>('/api/bids'),
        apiRequest<{ orders: CropOrder[] }>('/api/orders'),
      ]);
      setBids(bidRes.bids);
      setOrders(ordRes.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load bidding data.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeUpdates(isAuthenticated, loadData);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl bg-white border border-neutral-200 p-8 text-center">
        <h1 className="text-xl font-bold text-[#14221B]">Live Bidding Desk</h1>
        <p className="text-sm text-neutral-600 mt-2">
          Sign in as a Farmer to accept or reject incoming bids, or as a Buyer to track your live
          offers and confirmed crop orders.
        </p>
        <Link
          to="/auth"
          state={{ from: '/bidding' }}
          className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
        >
          Sign In to Access Bidding
        </Link>
      </div>
    );
  }

  const executeBidAction = async () => {
    if (!pendingAction) return;
    const { bid, action } = pendingAction;
    setProcessing(true);

    try {
      if (action === 'accept') {
        const res = await apiRequest<{ awardedPoints: number }>(`/api/bids/${bid.id}/accept`, {
          method: 'PUT',
        });
        showToast(
          `Bid accepted for ${bid.cropName}! Order confirmed and +${res.awardedPoints} reward points earned.`
        );
      } else if (action === 'reject') {
        await apiRequest(`/api/bids/${bid.id}/reject`, { method: 'PUT' });
        showToast(`Bid from ${bid.buyerBusinessName || bid.buyerName} declined.`);
      } else {
        await apiRequest(`/api/bids/${bid.id}/cancel`, { method: 'PUT' });
        showToast('Pending bid cancelled.');
      }
      setPendingAction(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setProcessing(false);
    }
  };

  const filteredBids =
    statusFilter === 'All' ? bids : bids.filter((b) => b.status === statusFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Live Bidding & Orders</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            {user?.role === 'farmer'
              ? 'Review incoming buyer bids and settle crop orders in real time.'
              : 'Track your submitted crop bids, status updates, and confirmed purchases.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white border border-neutral-200 rounded-lg self-start">
          {(['All', 'Pending', 'Accepted', 'Rejected', 'Cancelled'] as StatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-emerald-700 text-white'
                  : 'text-neutral-600 hover:text-[#14221B]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Bids Table / List */}
      <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#14221B]">
            {user?.role === 'farmer' ? 'Incoming Bids on Your Lots' : 'Your Submitted Bids'}
          </h2>
          <span className="text-xs font-mono text-neutral-500">{filteredBids.length} records</span>
        </div>

        {loading ? (
          <div className="p-8 text-sm text-neutral-500">Loading live bids...</div>
        ) : filteredBids.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-neutral-600">No bids match the current filter.</p>
            {user?.role === 'buyer' && (
              <Link
                to="/marketplace"
                className="mt-3 inline-flex px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
              >
                Browse Marketplace to Bid
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500 bg-[#F8F7F4]">
                  <th className="py-3 px-4">Crop Lot</th>
                  <th className="py-3 px-4">
                    {user?.role === 'farmer' ? 'Buyer' : 'Farmer'}
                  </th>
                  <th className="py-3 px-4 text-right">Offered Price</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4 text-right">Total Value</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {filteredBids.map((bid) => (
                  <tr key={bid.id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#14221B]">{bid.cropName}</p>
                      {bid.note && <p className="text-xs text-neutral-500 mt-0.5 max-w-xs truncate">{bid.note}</p>}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-700">
                      {user?.role === 'farmer' ? (
                        <div>
                          <p className="font-medium text-[#14221B]">
                            {bid.buyerBusinessName || bid.buyerName}
                          </p>
                          <p className="text-neutral-500">{bid.buyerLocation || 'India'}</p>
                        </div>
                      ) : (
                        <p className="font-medium text-[#14221B]">{bid.farmerName}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium">
                      {formatInr(bid.offeredPrice)}/{bid.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {bid.quantity} {bid.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatInr(bid.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-neutral-500 whitespace-nowrap">
                      {formatDateTime(bid.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      <span
                        className={
                          bid.status === 'Accepted'
                            ? 'text-emerald-700'
                            : bid.status === 'Pending'
                            ? 'text-amber-700'
                            : bid.status === 'Rejected'
                            ? 'text-red-700'
                            : 'text-neutral-500'
                        }
                      >
                        {bid.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {user?.role === 'farmer' && bid.farmerId === user.id && bid.status === 'Pending' && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPendingAction({ bid, action: 'accept' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingAction({ bid, action: 'reject' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                      {user?.role === 'buyer' && bid.buyerId === user.id && bid.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => setPendingAction({ bid, action: 'cancel' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-300 text-neutral-700 text-xs font-medium hover:bg-neutral-50"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      )}
                      {bid.status !== 'Pending' && (
                        <span className="text-xs text-neutral-400">Closed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Confirmed Orders */}
      <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#14221B]">Confirmed Crop Orders</h2>
          <span className="text-xs font-mono text-neutral-500">{orders.length} orders</span>
        </div>

        {orders.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Accepted bids automatically create confirmed order records here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500 bg-[#F8F7F4]">
                  <th className="py-3 px-4">Order ID</th>
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">Counterparty</th>
                  <th className="py-3 px-4 text-right">Quantity</th>
                  <th className="py-3 px-4 text-right">Settlement Value</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 px-4 font-mono text-xs text-neutral-600">{ord.id}</td>
                    <td className="py-3 px-4 font-medium text-[#14221B]">{ord.cropName}</td>
                    <td className="py-3 px-4 text-xs text-neutral-700">
                      {user?.role === 'farmer' ? ord.buyerName : ord.farmerName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {ord.quantity} {ord.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatInr(ord.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-neutral-500">
                      {formatDateTime(ord.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-emerald-700">{ord.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === 'accept'
            ? 'Accept Bid & Confirm Order'
            : pendingAction?.action === 'reject'
            ? 'Reject Buyer Bid'
            : 'Cancel Pending Bid'
        }
        description={
          pendingAction?.action === 'accept'
            ? `Accept ${formatInr(pendingAction.bid.offeredPrice)}/${pendingAction.bid.unit} for ${pendingAction.bid.quantity} ${pendingAction.bid.unit} (${formatInr(pendingAction.bid.totalAmount)} total)? This updates your inventory, credits your demo wallet, and awards +50 reward points.`
            : pendingAction?.action === 'reject'
            ? `Decline the bid from ${pendingAction.bid.buyerBusinessName || pendingAction.bid.buyerName}?`
            : `Withdraw your pending bid on ${pendingAction?.bid.cropName}?`
        }
        confirmLabel={
          pendingAction?.action === 'accept'
            ? 'Accept Bid'
            : pendingAction?.action === 'reject'
            ? 'Reject Bid'
            : 'Cancel Bid'
        }
        destructive={pendingAction?.action !== 'accept'}
        loading={processing}
        onConfirm={executeBidAction}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
