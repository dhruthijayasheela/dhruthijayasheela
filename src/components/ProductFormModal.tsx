import React, { useEffect, useState } from 'react';
import { Upload, X } from 'lucide-react';
import type { CropCategory, CropProduct, CropQualityGrade } from '../types';

const CATEGORIES: CropCategory[] = [
  'Grains & Cereals',
  'Fruits',
  'Vegetables',
  'Spices',
  'Pulses',
  'Oilseeds',
  'Cash Crops',
];

const UNITS: CropProduct['unit'][] = ['quintal', 'kg', 'ton', 'crates'];
const GRADES: CropQualityGrade[] = ['Grade A+', 'Grade A', 'Grade B', 'Organic Certified'];

const PRESET_IMAGES = [
  { label: 'Basmati / Paddy Grains', value: '/src/assets/images/crop_basmati_rice_1796095374960.jpg' },
  { label: 'Alphonso Mangoes', value: '/src/assets/images/crop_alphonso_mango_1796095375723.jpg' },
  { label: 'Organic Turmeric & Spices', value: '/src/assets/images/crop_turmeric_spice_1796095376517.jpg' },
  { label: 'Wheat / Cereal Illustration', value: 'svg:wheat' },
  { label: 'Chilli / Spice Illustration', value: 'svg:chilli' },
  { label: 'Cardamom / Green Crop', value: 'svg:cardamom' },
];

export interface ProductFormValues {
  cropName: string;
  category: CropCategory;
  quantity: number;
  unit: CropProduct['unit'];
  expectedPrice: number;
  location: string;
  description: string;
  qualityGrade: CropQualityGrade;
  harvestDate: string;
  imageUrl: string;
}

interface ProductFormModalProps {
  open: boolean;
  initialProduct?: CropProduct | null;
  defaultLocation?: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}

export function ProductFormModal({
  open,
  initialProduct,
  defaultLocation = '',
  submitting,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [cropName, setCropName] = useState('');
  const [category, setCategory] = useState<CropCategory>('Grains & Cereals');
  const [quantity, setQuantity] = useState('25');
  const [unit, setUnit] = useState<CropProduct['unit']>('quintal');
  const [expectedPrice, setExpectedPrice] = useState('3200');
  const [location, setLocation] = useState(defaultLocation);
  const [description, setDescription] = useState('');
  const [qualityGrade, setQualityGrade] = useState<CropQualityGrade>('Grade A');
  const [harvestDate, setHarvestDate] = useState('2026-11-25');
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0].value);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialProduct) {
      setCropName(initialProduct.cropName);
      setCategory(initialProduct.category);
      setQuantity(String(initialProduct.quantity));
      setUnit(initialProduct.unit);
      setExpectedPrice(String(initialProduct.expectedPrice));
      setLocation(initialProduct.location);
      setDescription(initialProduct.description);
      setQualityGrade(initialProduct.qualityGrade);
      setHarvestDate(initialProduct.harvestDate);
      setImageUrl(initialProduct.imageUrl || PRESET_IMAGES[0].value);
    } else {
      setCropName('');
      setCategory('Grains & Cereals');
      setQuantity('25');
      setUnit('quintal');
      setExpectedPrice('3500');
      setLocation(defaultLocation);
      setDescription('');
      setQualityGrade('Grade A');
      setHarvestDate(new Date().toISOString().slice(0, 10));
      setImageUrl(PRESET_IMAGES[0].value);
    }
  }, [open, initialProduct, defaultLocation]);

  if (!open) return null;

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 1_200_000) {
      setError('Image size must be under 1.2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numQty = Number(quantity);
    const numPrice = Number(expectedPrice);

    if (cropName.trim().length < 2) {
      setError('Please enter a crop name (at least 2 characters).');
      return;
    }
    if (!Number.isFinite(numQty) || numQty <= 0) {
      setError('Available quantity must be greater than zero.');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      setError('Expected price must be greater than zero.');
      return;
    }
    if (location.trim().length < 2) {
      setError('Please specify the farm or mandi location.');
      return;
    }

    try {
      await onSubmit({
        cropName: cropName.trim(),
        category,
        quantity: numQty,
        unit,
        expectedPrice: numPrice,
        location: location.trim(),
        description: description.trim(),
        qualityGrade,
        harvestDate,
        imageUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save crop listing.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-neutral-200 p-6 shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
          <div>
            <h2 id="product-modal-title" className="text-xl font-semibold text-[#14221B]">
              {initialProduct ? 'Edit Crop Listing' : 'Add New Crop Listing'}
            </h2>
            <p className="text-sm text-neutral-600 mt-0.5">
              Publish harvest quantity, quality grade, and expected price for direct buyer bids.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Crop Name</label>
              <input
                type="text"
                required
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g., Aged 1121 Basmati Paddy"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CropCategory)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Available Quantity</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as CropProduct['unit'])}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">
                Expected Price (₹ per {unit})
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Quality Grade</label>
              <select
                value={qualityGrade}
                onChange={(e) => setQualityGrade(e.target.value as CropQualityGrade)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Harvest Date</label>
              <input
                type="date"
                required
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#14221B] mb-1">
              Farm / Dispatch Location
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Hunsur, Mysuru, Karnataka"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#14221B] mb-1">
              Crop Description & Packaging Notes
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Moisture level, curing method, packaging type, pickup readiness..."
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">
                Select Sample Crop Image
              </label>
              <select
                value={PRESET_IMAGES.some((p) => p.value === imageUrl) ? imageUrl : ''}
                onChange={(e) => e.target.value && setImageUrl(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <option value="">Custom uploaded image</option>
                {PRESET_IMAGES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="inline-flex items-center justify-center gap-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Upload Photo (Max 1.2 MB)</span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageFile} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : initialProduct ? 'Save Changes' : 'Publish Crop (+10 pts)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
