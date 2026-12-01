import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MediaArtwork } from '../components/MediaArtwork';
import { ProductFormModal, type ProductFormValues } from '../components/ProductFormModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { CropProduct } from '../types';
import { formatDate, formatInr } from '../utils/format';

export function MyListingsPage() {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<CropProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CropProduct | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CropProduct | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMyListings = useCallback(async () => {
    if (!user || user.role !== 'farmer') {
      setLoading(false);
      return;
    }
    setError('');
    try {
      const res = await apiRequest<{ products: CropProduct[] }>(
        `/api/products?farmerId=${encodeURIComponent(user.id)}`
      );
      setProducts(res.products);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your crop listings.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadMyListings();
  }, [loadMyListings]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl bg-white border border-neutral-200 p-8 text-center">
        <h1 className="text-xl font-bold text-[#14221B]">Farmer Crop Listings</h1>
        <p className="text-sm text-neutral-600 mt-2">
          Sign in with a Farmer account to publish, edit, and track your agricultural products.
        </p>
        <Link
          to="/auth"
          state={{ from: '/listings' }}
          className="mt-5 inline-flex px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  if (user?.role !== 'farmer') {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl bg-white border border-neutral-200 p-8 text-center">
        <h1 className="text-xl font-bold text-[#14221B]">Farmer Listings Workspace</h1>
        <p className="text-sm text-neutral-600 mt-2">
          You are currently signed in as a <strong>Buyer</strong>. Buyers browse crop lots in the
          Marketplace and track offers in Live Bidding.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            to="/marketplace"
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
          >
            Browse Marketplace
          </Link>
          <Link
            to="/bidding"
            className="px-4 py-2 rounded-lg border border-neutral-300 text-sm font-medium text-[#14221B] hover:bg-neutral-50"
          >
            My Bids
          </Link>
        </div>
      </div>
    );
  }

  const handleSave = async (values: ProductFormValues) => {
    setSubmitting(true);
    try {
      if (editingProduct) {
        await apiRequest(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(values),
        });
        showToast('Crop listing updated.');
      } else {
        const res = await apiRequest<{ product: CropProduct; awardedPoints: number }>(
          '/api/products',
          {
            method: 'POST',
            body: JSON.stringify(values),
          }
        );
        showToast(`${res.product.cropName} listed! +${res.awardedPoints} reward points earned.`);
      }
      setModalOpen(false);
      setEditingProduct(null);
      await loadMyListings();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/products/${deleteTarget.id}`, { method: 'DELETE' });
      showToast(`${deleteTarget.cropName} removed from marketplace.`);
      setDeleteTarget(null);
      await loadMyListings();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete listing.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">My Crop Listings</h1>
          <p className="text-sm text-neutral-600 mt-0.5">
            Manage harvest quantities, expected prices, and quality grades across your farm lots.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-white border border-neutral-200 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-white border border-neutral-200 p-12 text-center">
          <h3 className="text-lg font-semibold text-[#14221B]">No crop listings published yet</h3>
          <p className="text-sm text-neutral-600 mt-1">
            Add your first harvest lot to start receiving direct bids and earn +10 reward points.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            className="mt-4 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800"
          >
            Add First Crop
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <article
              key={product.id}
              className="rounded-2xl bg-white border border-neutral-200 overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                <MediaArtwork
                  src={product.imageUrl}
                  alt={product.cropName}
                  title={product.cropName}
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <span>{product.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{product.qualityGrade}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700">{product.status}</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-[#14221B]">{product.cropName}</h2>
                  <p className="text-xs text-neutral-500 mt-1">
                    {product.location} · Harvest {formatDate(product.harvestDate)}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-neutral-100 space-y-3">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-mono font-bold text-[#14221B]">
                      {formatInr(product.expectedPrice)}/{product.unit}
                    </span>
                    <span className="font-mono text-neutral-600">
                      {product.quantity} {product.unit} left
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>Bids received: {product.bidsCount}</span>
                    {product.highestBid && (
                      <span className="font-mono text-emerald-700 font-medium">
                        Top offer {formatInr(product.highestBid)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(product);
                        setModalOpen(true);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-300 text-xs font-medium text-[#14221B] hover:bg-neutral-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        initialProduct={editingProduct}
        defaultLocation={
          user?.farmerProfile
            ? [user.farmerProfile.district, user.farmerProfile.state].filter(Boolean).join(', ')
            : ''
        }
        submitting={submitting}
        onClose={() => {
          setModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Crop Listing"
        description={`Remove "${deleteTarget?.cropName}" from the marketplace? Pending bids on this lot will be cancelled.`}
        confirmLabel="Delete Listing"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
