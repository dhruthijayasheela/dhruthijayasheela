import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Coins, Info, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { CropCategory, MarketPriceRecord, MarketTrendSeries } from '../types';
import { formatInr } from '../utils/format';

export function MarketIntelligencePage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [prices, setPrices] = useState<MarketPriceRecord[]>([]);
  const [trends, setTrends] = useState<MarketTrendSeries[]>([]);
  const [notice, setNotice] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [category, setCategory] = useState<'All' | CropCategory>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claimingCheckin, setClaimingCheckin] = useState(false);

  const loadMarketData = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (category !== 'All') params.set('category', category);
      if (search.trim()) params.set('search', search.trim());

      const [priceRes, trendRes] = await Promise.all([
        apiRequest<{ datasetNotice: string; prices: MarketPriceRecord[] }>(
          `/api/market/prices?${params.toString()}`
        ),
        apiRequest<{ trends: MarketTrendSeries[] }>('/api/market/trends'),
      ]);

      setPrices(priceRes.prices);
      setNotice(priceRes.datasetNotice);
      setTrends(trendRes.trends);
      setSelectedCrop((prev) => prev || trendRes.trends[0]?.cropName || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load market intelligence.');
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  const activeTrend = useMemo(
    () => trends.find((t) => t.cropName === selectedCrop) || trends[0],
    [trends, selectedCrop]
  );

  const comparisonChartData = useMemo(
    () =>
      prices.map((p) => ({
        label: `${p.cropName.split(' ').slice(0, 2).join(' ')} (${p.state.slice(0, 2).toUpperCase()})`,
        modalPrice: p.modalPrice,
        maxPrice: p.maxPrice,
      })),
    [prices]
  );

  const handleDailyCheckin = async () => {
    setClaimingCheckin(true);
    try {
      const res = await apiRequest<{ awardedPoints: number }>('/api/rewards/earn', {
        method: 'POST',
        body: JSON.stringify({ action: 'MARKET_CHECKIN' }),
      });
      showToast(`Daily market check-in recorded! +${res.awardedPoints} reward points.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to claim daily check-in.', 'info');
    } finally {
      setClaimingCheckin(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Market Intelligence</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Regional mandi benchmarks, seasonal price curves, demand signals, and selling tips.
          </p>
        </div>

        {isAuthenticated && (
          <button
            type="button"
            disabled={claimingCheckin}
            onClick={handleDailyCheckin}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-700 text-emerald-800 bg-white text-xs font-medium hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Coins className="w-4 h-4" />
            <span>{claimingCheckin ? 'Claiming...' : 'Daily Market Check-In (+5 pts)'}</span>
          </button>
        )}
      </div>

      {/* Explicit Sample Data Banner */}
      <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 flex items-start gap-3 text-xs text-amber-950">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>Sample / Reference Dataset:</strong>{' '}
          {notice ||
            'Market figures below are illustrative demo mandi prices for planning and chart exploration. Verify official e-NAM or Agmarknet quotes prior to dispatch.'}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-2xl bg-white border border-neutral-200 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#14221B]">
                6-Month Seasonal Price Trend (Sample)
              </h2>
              <p className="text-xs text-neutral-500">
                {activeTrend ? `${activeTrend.cropName} (${activeTrend.unit})` : 'Reference trend'}
              </p>
            </div>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              {trends.map((t) => (
                <option key={t.cropName} value={t.cropName}>
                  {t.cropName}
                </option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={activeTrend?.points || []}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#526059' }} />
                <YAxis tick={{ fontSize: 12, fill: '#526059' }} />
                <Tooltip
                  formatter={(value) => [formatInr(Number(value ?? 0)), 'Avg Modal Price']}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="avgPrice"
                  stroke="#15803D"
                  fill="#DCFCE7"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-neutral-200 p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#14221B]">
              Location-Based Mandi Price Comparison (Sample)
            </h2>
            <p className="text-xs text-neutral-500">Modal vs. upper-band realization across markets</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526059' }} />
                <YAxis tick={{ fontSize: 12, fill: '#526059' }} />
                <Tooltip
                  formatter={(value) => formatInr(Number(value ?? 0))}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                />
                <Bar dataKey="modalPrice" name="Modal Price" fill="#15803D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="maxPrice" name="Upper Band" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <div className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="p-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter crop, mandi, or state..."
              className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Grains & Cereals', 'Spices', 'Fruits'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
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

        {loading ? (
          <div className="p-8 text-sm text-neutral-500">Loading market intelligence...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500 bg-[#F8F7F4]">
                  <th className="py-3 px-4">Crop</th>
                  <th className="py-3 px-4">Mandi / State</th>
                  <th className="py-3 px-4 text-right">Modal Price</th>
                  <th className="py-3 px-4 text-right">Range</th>
                  <th className="py-3 px-4 text-right">Weekly</th>
                  <th className="py-3 px-4">Demand</th>
                  <th className="py-3 px-4">Market Guidance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm">
                {prices.map((row) => (
                  <tr key={row.id} className="hover:bg-neutral-50/70">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#14221B]">{row.cropName}</p>
                      <p className="text-xs text-neutral-500">{row.category} · Sample</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-700">
                      <p className="font-medium text-[#14221B]">{row.mandiLocation}</p>
                      <p className="text-neutral-500">{row.state}</p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatInr(row.modalPrice)}/{row.unit}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-neutral-600">
                      {formatInr(row.minPrice)}–{formatInr(row.maxPrice)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
                        row.changePercent >= 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {row.changePercent >= 0 ? `+${row.changePercent}%` : `${row.changePercent}%`}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span
                        className={
                          row.demandLevel === 'High'
                            ? 'text-emerald-700'
                            : row.demandLevel === 'Moderate'
                            ? 'text-amber-700'
                            : 'text-neutral-600'
                        }
                      >
                        {row.demandLevel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-neutral-600 max-w-xs leading-relaxed">
                      {row.recommendation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
