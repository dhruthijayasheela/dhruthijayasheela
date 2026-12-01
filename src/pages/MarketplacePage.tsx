import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gavel, Plus, Search, X } from 'lucide-react';
import { MediaArtwork } from '../components/MediaArtwork';
import { ProductFormModal, type ProductFormValues } from '../components/ProductFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useRealtimeUpdates } from '../hooks/useRealtimeUpdates';
import { apiRequest } from '../services/apiClient';
import type { CropBid, CropCategory, CropProduct } from '../types';
import { formatDate, formatInr } from '../utils/format';

const CATEGORIES: ('All' | CropCategory)[] = [
  'All',
  'Grains & Cereals',
  'Fruits',
  'Vegetables',
  'Spices',
  'Pulses',
  'Oilseeds',
  'Cash Crops',
];

export function MarketplacePage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<CropProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | CropCategory>('All');
  const [locationFilter, setLocationFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');

  const [selectedProduct, setSelectedProduct] = useState<CropProduct | null>(null);
  const [productBids, setProductBids] = useState<CropBid[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [bidPrice, setBidPrice] = useState('');
  const [bidQuantity, setBidQuantity] = useState('');
  const [bidNote, setBidNote] = useState('');
  const [placingBid, setPlacingBid] = useState(false);
  const [bidError, setBidError] = useState('');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  const loadProducts = useCallback(async () => {
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'All') params.set('category', category);
      if (locationFilter.trim()) params.set('location', locationFilter.trim());
      if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
      if (sort) params.set('sort', sort);

      const res = await apiRequest<{ products: CropProduct[] }>(
        `/api/products?${params.toString()}`
      );
      setProducts(res.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [search, category, locationFilter, maxPrice, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  useRealtimeUpdates(isAuthenticated, loadProducts);

  const openProductDetail = async (product: CropProduct) => {
    setSelectedProduct(product);
    setBidPrice(String(product.expectedPrice));
    setBidQuantity(String(Math.min(10, product.quantity)));
    setBidNote('');
    setBidError('');
    setDetailLoading(true);
    try {
      const res = await apiRequest<{ product: CropProduct; bids: CropBid[] }>(
        `/api/products/${product.id}`
      );
      setSelectedProduct(res.product);
      setProductBids(res.bids);
    } catch {
      setProductBids([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setBidError('');
    const offeredPrice = Number(bidPrice);
    const quantity = Number(bidQuantity);

    if (!Number.isFinite(offeredPrice) || offeredPrice <= 0) {
      setBidError('Enter a valid price greater than zero.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > selectedProduct.quantity) {
      setBidError(`Quantity must be between 1 and ${selectedProduct.quantity} ${selectedProduct.unit}.`);
      return;
    }

    setPlacingBid(true);
    try {
      const res = await apiRequest<{ bid: CropBid; awardedPoints: number }>('/api/bids', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProduct.id,
          offeredPrice,
          quantity,
          note: bidNote.trim(),
        }),
      });
      showToast(`Bid submitted for ${selectedProduct.cropName}! +${res.awardedPoints} reward points.`);
      await openProductDetail(selectedProduct);
      await loadProducts();
    } catch (err) {
      setBidError(err instanceof Error ? err.message : 'Unable to submit bid.');
    } finally {
      setPlacingBid(false);
    }
  };

  const handleCreateProduct = async (values: ProductFormValues) => {
    setSavingProduct(true);
    try {
      const res = await apiRequest<{ product: CropProduct; awardedPoints: number }>('/api/products', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setAddModalOpen(false);
      showToast(`${res.product.cropName} published! +${res.awardedPoints} reward points earned.`);
      await loadProducts();
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Agricultural Marketplace</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Browse verified crop lots directly from Indian farms and place competitive bids.
          </p>
        </div>

        {user?.role === 'farmer' && (
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Plus className="w-4 h-4" />
            <span>Add Crop Listing</span>
          </button>
        )}
      </div>

      {/* Filters Bar */}
      <div className="rounded-xl bg-white border border-neutral-200 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crop name, variety, or farmer..."
              className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by state / district..."
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max ₹ price"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <option value="newest">Newest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-96 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-white border border-neutral-200 p-12 text-center">
          <h3 className="text-lg font-semibold text-[#14221B]">No matching crop lots found</h3>
          <p className="text-sm text-neutral-600 mt-1">
            Adjust your search keywords, location, or price filters to view available harvests.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setLocationFilter('');
              setMaxPrice('');
            }}
            className="mt-4 px-4 py-2 rounded-lg border border-neutral-300 text-sm font-medium text-[#14221B] hover:bg-neutral-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <article
              key={product.id}
              className="rounded-2xl bg-white border border-neutral-200 overflow-hidden flex flex-col hover:shadow-sm transition-shadow"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                <MediaArtwork
                  src={product.imageUrl}
                  alt={product.cropName}
                  title={product.cropName}
                  className="w-full h-full"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.qualityGrade}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        product.status === 'Sold'
                          ? 'text-neutral-500 font-medium'
                          : 'text-emerald-700 font-medium'
                      }
                    >
                      {product.status}
                    </span>
                  </div>

                  <h2 className="mt-1.5 text-lg font-semibold text-[#14221B] leading-snug">
                    {product.cropName}
                  </h2>

                  <p className="mt-1 text-xs text-neutral-600">
                    {product.farmerName} · {product.location}
                  </p>

                  <p className="mt-2.5 text-sm text-neutral-600 line-clamp-2 leading-relaxed">
                    {product.description || 'Verified direct farm lot ready for buyer inspection.'}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-neutral-100">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-xs text-neutral-500 block">Expected Price</span>
                      <span className="text-lg font-bold font-mono tabular-nums text-[#14221B]">
                        {formatInr(product.expectedPrice)}
                        <span className="text-xs font-normal text-neutral-500">/{product.unit}</span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-neutral-500 block">Available</span>
                      <span className="text-sm font-semibold font-mono tabular-nums text-[#14221B]">
                        {product.quantity} {product.unit}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
                    <span>Harvest: {formatDate(product.harvestDate)}</span>
                    <span className="font-mono tabular-nums">
                      {product.bidsCount} {product.bidsCount === 1 ? 'bid' : 'bids'}
                      {product.highestBid ? ` · High ${formatInr(product.highestBid)}` : ''}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openProductDetail(product)}
                    className="mt-4 w-full py-2.5 px-4 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors"
                  >
                    {user?.role === 'buyer' ? 'View Lot & Place Bid' : 'View Lot Details'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Product Detail & Bid Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white border border-neutral-200 overflow-hidden shadow-xl my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
              <div>
                <p className="text-xs text-neutral-500">
                  {selectedProduct.category} · {selectedProduct.qualityGrade} · {selectedProduct.status}
                </p>
                <h2 className="text-xl font-bold text-[#14221B]">{selectedProduct.cropName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                aria-label="Close detail dialog"
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 max-h-[80vh] overflow-y-auto">
              <div className="md:col-span-5 space-y-4">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-neutral-200">
                  <MediaArtwork
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.cropName}
                    title={selectedProduct.cropName}
                  />
                </div>
                <div className="rounded-xl bg-[#F8F7F4] border border-neutral-200 p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Farmer</span>
                    <span className="font-medium text-[#14221B]">{selectedProduct.farmerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Location</span>
                    <span className="font-medium text-[#14221B]">{selectedProduct.location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Harvest Date</span>
                    <span className="font-mono text-[#14221B]">
                      {formatDate(selectedProduct.harvestDate)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Available Stock</span>
                    <span className="font-mono font-semibold text-[#14221B]">
                      {selectedProduct.quantity} {selectedProduct.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Expected Price</span>
                    <span className="font-mono font-semibold text-emerald-700">
                      {formatInr(selectedProduct.expectedPrice)}/{selectedProduct.unit}
                    </span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-7 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-[#14221B]">Lot Notes</h3>
                  <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
                    {selectedProduct.description || 'No additional description provided.'}
                  </p>
                </div>

                {/* Bid Form */}
                {selectedProduct.status !== 'Sold' && selectedProduct.quantity > 0 && (
                  <div className="rounded-xl border border-neutral-200 p-4 bg-[#F8F7F4]">
                    <h3 className="text-sm font-semibold text-[#14221B] flex items-center gap-2">
                      <Gavel className="w-4 h-4 text-emerald-700" />
                      <span>Submit Competitive Bid</span>
                    </h3>

                    {!isAuthenticated ? (
                      <div className="mt-3 text-sm text-neutral-600">
                        <Link to="/auth" className="font-medium text-emerald-700 hover:underline">
                          Sign in as a Buyer
                        </Link>{' '}
                        to submit a competitive price offer on this crop lot.
                      </div>
                    ) : user?.role !== 'buyer' ? (
                      <p className="mt-2 text-xs text-neutral-600">
                        You are signed in with a Farmer account. Buyers place bids on crop lots;
                        manage your own offers in{' '}
                        <Link to="/bidding" className="text-emerald-700 font-medium hover:underline">
                          Live Bidding
                        </Link>
                        .
                      </p>
                    ) : (
                      <form onSubmit={handlePlaceBid} className="mt-3 space-y-3">
                        {bidError && (
                          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                            {bidError}
                          </div>
                        )}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-neutral-700 mb-1">
                              Your Offer (₹/{selectedProduct.unit})
                            </label>
                            <input
                              type="number"
                              min="1"
                              step="any"
                              required
                              value={bidPrice}
                              onChange={(e) => setBidPrice(e.target.value)}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-neutral-700 mb-1">
                              Quantity ({selectedProduct.unit})
                            </label>
                            <input
                              type="number"
                              min="1"
                              max={selectedProduct.quantity}
                              step="any"
                              required
                              value={bidQuantity}
                              onChange={(e) => setBidQuantity(e.target.value)}
                              className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-neutral-700 mb-1">
                            Pickup / Quality Note (Optional)
                          </label>
                          <input
                            type="text"
                            value={bidNote}
                            onChange={(e) => setBidNote(e.target.value)}
                            placeholder="e.g., Pickup within 48h, digital weighbridge..."
                            className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs font-mono text-neutral-700">
                            Total:{' '}
                            <strong>
                              {formatInr(
                                Math.max(0, (Number(bidPrice) || 0) * (Number(bidQuantity) || 0))
                              )}
                            </strong>
                          </span>
                          <button
                            type="submit"
                            disabled={placingBid}
                            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 disabled:opacity-60"
                          >
                            {placingBid ? 'Submitting...' : 'Place Bid (+5 pts)'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Recent Bids on this Lot */}
                <div>
                  <h3 className="text-sm font-semibold text-[#14221B]">
                    Recent Bid Activity ({productBids.length})
                  </h3>
                  {detailLoading ? (
                    <p className="text-xs text-neutral-500 mt-2">Loading bids...</p>
                  ) : productBids.length === 0 ? (
                    <p className="text-xs text-neutral-500 mt-2">
                      No bids placed on this lot yet.
                    </p>
                  ) : (
                    <div className="mt-2 divide-y divide-neutral-100 border border-neutral-200 rounded-xl bg-white">
                      {productBids.map((b) => (
                        <div key={b.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-medium text-[#14221B]">
                              {b.buyerBusinessName || b.buyerName}
                            </p>
                            <p className="text-neutral-500">
                              {b.quantity} {b.unit} · {formatDate(b.createdAt)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-semibold text-[#14221B]">
                              {formatInr(b.offeredPrice)}/{b.unit}
                            </p>
                            <p
                              className={`font-medium ${
                                b.status === 'Accepted'
                                  ? 'text-emerald-700'
                                  : b.status === 'Rejected' || b.status === 'Cancelled'
                                  ? 'text-neutral-500'
                                  : 'text-amber-700'
                              }`}
                            >
                              {b.status}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProductFormModal
        open={addModalOpen}
        defaultLocation={
          user?.farmerProfile
            ? [user.farmerProfile.district, user.farmerProfile.state].filter(Boolean).join(', ')
            : ''
        }
        submitting={savingProduct}
        onClose={() => setAddModalOpen(false)}
        onSubmit={handleCreateProduct}
      />
    </div>
  );
}
