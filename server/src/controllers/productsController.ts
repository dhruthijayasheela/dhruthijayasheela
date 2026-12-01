import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { eventBus } from '../services/eventBus.ts';
import { awardRewardPoints } from '../services/rewardService.ts';
import type { StoredProduct } from '../types/models.ts';
import { generateId } from '../utils/crypto.ts';

const VALID_CATEGORIES = [
  'Grains & Cereals',
  'Fruits',
  'Vegetables',
  'Spices',
  'Pulses',
  'Oilseeds',
  'Cash Crops',
] as const;

const VALID_UNITS = ['kg', 'quintal', 'ton', 'crates'] as const;
const VALID_GRADES = ['Grade A+', 'Grade A', 'Grade B', 'Organic Certified'] as const;

function sanitizeImageUrl(url: unknown): string {
  if (typeof url !== 'string' || !url.trim()) return 'svg:crop';
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/') || trimmed.startsWith('svg:')) {
    return trimmed;
  }
  if (
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed) &&
    trimmed.length <= 2_000_000
  ) {
    return trimmed;
  }
  return 'svg:crop';
}

export function listProducts(req: Request, res: Response): void {
  const { search, category, location, minPrice, maxPrice, sort, farmerId } = req.query;
  const state = db.getState();

  let items = state.products.map((product) => {
    const productBids = state.bids.filter((b) => b.productId === product.id && b.status !== 'Cancelled');
    const highestBid = productBids.reduce((max, b) => Math.max(max, b.offeredPrice), 0);
    return {
      ...product,
      bidsCount: productBids.length,
      highestBid: highestBid > 0 ? highestBid : undefined,
    };
  });

  if (typeof farmerId === 'string' && farmerId.trim()) {
    items = items.filter((p) => p.farmerId === farmerId.trim());
  }
  if (typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.cropName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.farmerName.toLowerCase().includes(q)
    );
  }
  if (typeof category === 'string' && category !== 'All' && category.trim()) {
    items = items.filter((p) => p.category === category.trim());
  }
  if (typeof location === 'string' && location !== 'All' && location.trim()) {
    const loc = location.trim().toLowerCase();
    items = items.filter((p) => p.location.toLowerCase().includes(loc));
  }
  if (minPrice !== undefined && !Number.isNaN(Number(minPrice)) && Number(minPrice) > 0) {
    items = items.filter((p) => p.expectedPrice >= Number(minPrice));
  }
  if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice)) && Number(maxPrice) > 0) {
    items = items.filter((p) => p.expectedPrice <= Number(maxPrice));
  }

  switch (sort) {
    case 'price_asc':
      items.sort((a, b) => a.expectedPrice - b.expectedPrice);
      break;
    case 'price_desc':
      items.sort((a, b) => b.expectedPrice - a.expectedPrice);
      break;
    case 'oldest':
      items.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    default:
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  res.json({ products: items });
}

export function getProductById(req: Request, res: Response): void {
  const { id } = req.params;
  const state = db.getState();
  const product = state.products.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }

  const bids = state.bids
    .filter((b) => b.productId === product.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const highestBid = bids
    .filter((b) => b.status !== 'Cancelled')
    .reduce((max, b) => Math.max(max, b.offeredPrice), 0);

  res.json({
    product: {
      ...product,
      bidsCount: bids.filter((b) => b.status !== 'Cancelled').length,
      highestBid: highestBid > 0 ? highestBid : undefined,
    },
    bids,
  });
}

export function createProduct(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'farmer') {
    res.status(403).json({ error: 'Only registered farmers can create crop listings.' });
    return;
  }

  const {
    cropName,
    category,
    quantity,
    unit,
    expectedPrice,
    location,
    description,
    qualityGrade,
    harvestDate,
    imageUrl,
  } = req.body ?? {};

  if (typeof cropName !== 'string' || cropName.trim().length < 2 || cropName.trim().length > 100) {
    res.status(400).json({ error: 'Crop name must be between 2 and 100 characters.' });
    return;
  }
  if (!VALID_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Please select a valid crop category.' });
    return;
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) {
    res.status(400).json({ error: 'Quantity must be a positive number.' });
    return;
  }
  if (!VALID_UNITS.includes(unit)) {
    res.status(400).json({ error: 'Please select a valid unit.' });
    return;
  }
  if (
    typeof expectedPrice !== 'number' ||
    !Number.isFinite(expectedPrice) ||
    expectedPrice <= 0 ||
    expectedPrice > 10000000
  ) {
    res.status(400).json({ error: 'Expected price must be greater than zero.' });
    return;
  }
  if (typeof location !== 'string' || location.trim().length < 2 || location.trim().length > 120) {
    res.status(400).json({ error: 'Location is required.' });
    return;
  }
  if (!VALID_GRADES.includes(qualityGrade)) {
    res.status(400).json({ error: 'Please select a valid quality grade.' });
    return;
  }
  if (typeof harvestDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(harvestDate)) {
    res.status(400).json({ error: 'Harvest date must be in YYYY-MM-DD format.' });
    return;
  }

  const now = new Date().toISOString();
  const productId = generateId('prod');
  const farmerLoc = req.user.farmerProfile
    ? [req.user.farmerProfile.district, req.user.farmerProfile.state].filter(Boolean).join(', ')
    : location.trim();

  const newProduct: StoredProduct = {
    id: productId,
    farmerId: req.user.id,
    farmerName: req.user.name,
    farmerLocation: farmerLoc || location.trim(),
    cropName: cropName.trim(),
    category,
    quantity: Number(quantity),
    unit,
    expectedPrice: Number(expectedPrice),
    location: location.trim(),
    description: String(description || '').trim().slice(0, 800),
    qualityGrade,
    harvestDate,
    imageUrl: sanitizeImageUrl(imageUrl),
    status: 'Available',
    createdAt: now,
    updatedAt: now,
  };

  db.mutate((draft) => {
    draft.products.unshift(newProduct);
    awardRewardPoints(draft, {
      userId: req.user!.id,
      action: 'PRODUCT_LISTING',
      points: 10,
      description: `Listed ${newProduct.cropName} (${newProduct.quantity} ${newProduct.unit})`,
      milestoneKey: `listing_${productId}`,
    });
  });

  eventBus.emitUpdate({ type: 'product_updated', productId });

  res.status(201).json({
    product: { ...newProduct, bidsCount: 0 },
    awardedPoints: 10,
  });
}

export function updateProduct(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const state = db.getState();
  const existing = state.products.find((p) => p.id === id);
  if (!existing) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  if (existing.farmerId !== req.user.id) {
    res.status(403).json({ error: 'You can only edit your own crop listings.' });
    return;
  }

  const {
    cropName,
    category,
    quantity,
    unit,
    expectedPrice,
    location,
    description,
    qualityGrade,
    harvestDate,
    imageUrl,
  } = req.body ?? {};

  let updatedProduct: StoredProduct | undefined;

  db.mutate((draft) => {
    const product = draft.products.find((p) => p.id === id);
    if (!product) return;

    if (typeof cropName === 'string' && cropName.trim().length >= 2) {
      product.cropName = cropName.trim().slice(0, 100);
    }
    if (VALID_CATEGORIES.includes(category)) {
      product.category = category;
    }
    if (typeof quantity === 'number' && Number.isFinite(quantity) && quantity > 0) {
      product.quantity = quantity;
      if (product.status === 'Sold' && quantity > 0) {
        product.status = 'Available';
      }
    }
    if (VALID_UNITS.includes(unit)) {
      product.unit = unit;
    }
    if (typeof expectedPrice === 'number' && Number.isFinite(expectedPrice) && expectedPrice > 0) {
      product.expectedPrice = expectedPrice;
    }
    if (typeof location === 'string' && location.trim().length >= 2) {
      product.location = location.trim().slice(0, 120);
    }
    if (typeof description === 'string') {
      product.description = description.trim().slice(0, 800);
    }
    if (VALID_GRADES.includes(qualityGrade)) {
      product.qualityGrade = qualityGrade;
    }
    if (typeof harvestDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(harvestDate)) {
      product.harvestDate = harvestDate;
    }
    if (imageUrl !== undefined) {
      product.imageUrl = sanitizeImageUrl(imageUrl);
    }
    product.updatedAt = new Date().toISOString();
    updatedProduct = product;
  });

  eventBus.emitUpdate({ type: 'product_updated', productId: id });
  res.json({ product: updatedProduct });
}

export function deleteProduct(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const existing = db.getState().products.find((p) => p.id === id);
  if (!existing) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  if (existing.farmerId !== req.user.id) {
    res.status(403).json({ error: 'You can only delete your own crop listings.' });
    return;
  }

  db.mutate((draft) => {
    draft.products = draft.products.filter((p) => p.id !== id);
    draft.bids = draft.bids.map((b) =>
      b.productId === id && b.status === 'Pending'
        ? { ...b, status: 'Cancelled', updatedAt: new Date().toISOString() }
        : b
    );
  });

  eventBus.emitUpdate({ type: 'product_updated', productId: id });
  res.json({ deleted: true, id });
}
