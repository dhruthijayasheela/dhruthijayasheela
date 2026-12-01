import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { eventBus } from '../services/eventBus.ts';
import { awardRewardPoints } from '../services/rewardService.ts';
import type { StoredBid, StoredOrder } from '../types/models.ts';
import { generateId } from '../utils/crypto.ts';

export function listBids(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required to view bids.' });
    return;
  }

  const state = db.getState();
  const { productId } = req.query;

  let bids = state.bids.filter(
    (b) => b.farmerId === req.user!.id || b.buyerId === req.user!.id
  );

  if (typeof productId === 'string' && productId.trim()) {
    bids = bids.filter((b) => b.productId === productId.trim());
  }

  bids.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ bids });
}

export function createBid(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'buyer') {
    res.status(403).json({ error: 'Only registered buyers can place crop bids.' });
    return;
  }

  const { productId, offeredPrice, quantity, note } = req.body ?? {};
  if (typeof productId !== 'string' || !productId.trim()) {
    res.status(400).json({ error: 'Product ID is required.' });
    return;
  }
  if (typeof offeredPrice !== 'number' || !Number.isFinite(offeredPrice) || offeredPrice <= 0) {
    res.status(400).json({ error: 'Offered price must be greater than zero.' });
    return;
  }
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
    res.status(400).json({ error: 'Quantity must be greater than zero.' });
    return;
  }

  const state = db.getState();
  const product = state.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Crop listing not found.' });
    return;
  }
  if (product.farmerId === req.user.id) {
    res.status(403).json({ error: 'You cannot bid on your own listing.' });
    return;
  }
  if (product.status === 'Sold' || product.quantity <= 0) {
    res.status(400).json({ error: 'This crop lot has already been sold.' });
    return;
  }
  if (quantity > product.quantity) {
    res.status(400).json({
      error: `Requested quantity exceeds available stock (${product.quantity} ${product.unit}).`,
    });
    return;
  }

  const now = new Date().toISOString();
  const bidId = generateId('bid');
  const totalAmount = Math.round(offeredPrice * quantity);

  const newBid: StoredBid = {
    id: bidId,
    productId: product.id,
    cropName: product.cropName,
    unit: product.unit,
    farmerId: product.farmerId,
    farmerName: product.farmerName,
    buyerId: req.user.id,
    buyerName: req.user.name,
    buyerBusinessName: req.user.buyerProfile?.businessName || req.user.name,
    buyerLocation: req.user.buyerProfile?.location || 'India',
    offeredPrice: Number(offeredPrice),
    quantity: Number(quantity),
    totalAmount,
    note: typeof note === 'string' ? note.trim().slice(0, 300) : undefined,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };

  db.mutate((draft) => {
    draft.bids.unshift(newBid);
    awardRewardPoints(draft, {
      userId: req.user!.id,
      action: 'BID_PLACED',
      points: 5,
      description: `Placed bid on ${product.cropName}`,
      milestoneKey: `bid_${bidId}`,
    });
    draft.notifications.unshift({
      id: generateId('notif'),
      userId: product.farmerId,
      title: 'New Bid Received',
      message: `${newBid.buyerBusinessName || newBid.buyerName} offered ₹${newBid.offeredPrice.toLocaleString('en-IN')}/${product.unit} for ${newBid.quantity} ${product.unit} of ${product.cropName}.`,
      link: '/bidding',
      read: false,
      createdAt: now,
    });
  });

  eventBus.emitUpdate({
    type: 'bid_updated',
    targetUserIds: [product.farmerId, req.user.id],
    productId: product.id,
  });

  res.status(201).json({ bid: newBid, awardedPoints: 5 });
}

export function acceptBid(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const state = db.getState();
  const existingBid = state.bids.find((b) => b.id === id);
  if (!existingBid) {
    res.status(404).json({ error: 'Bid not found.' });
    return;
  }
  if (existingBid.farmerId !== req.user.id) {
    res.status(403).json({ error: 'Only the listing owner can accept bids.' });
    return;
  }
  if (existingBid.status !== 'Pending') {
    res.status(400).json({ error: `Cannot accept a bid that is already ${existingBid.status}.` });
    return;
  }

  const product = state.products.find((p) => p.id === existingBid.productId);
  if (!product) {
    res.status(404).json({ error: 'Associated crop listing no longer exists.' });
    return;
  }
  if (existingBid.quantity > product.quantity) {
    res.status(400).json({
      error: `Available quantity (${product.quantity} ${product.unit}) is less than the bid quantity (${existingBid.quantity} ${product.unit}).`,
    });
    return;
  }

  const now = new Date().toISOString();
  let acceptedBid: StoredBid | undefined;
  let createdOrder: StoredOrder | undefined;

  db.mutate((draft) => {
    const bid = draft.bids.find((b) => b.id === id)!;
    const prod = draft.products.find((p) => p.id === bid.productId)!;

    bid.status = 'Accepted';
    bid.updatedAt = now;
    acceptedBid = bid;

    const remaining = Math.max(0, Number((prod.quantity - bid.quantity).toFixed(2)));
    prod.quantity = remaining;
    prod.status = remaining === 0 ? 'Sold' : 'Partially Sold';
    prod.updatedAt = now;

    if (remaining === 0) {
      draft.bids.forEach((other) => {
        if (other.productId === prod.id && other.id !== bid.id && other.status === 'Pending') {
          other.status = 'Rejected';
          other.updatedAt = now;
        }
      });
    }

    const orderId = generateId('ord');
    const order: StoredOrder = {
      id: orderId,
      bidId: bid.id,
      productId: prod.id,
      cropName: prod.cropName,
      quantity: bid.quantity,
      unit: prod.unit,
      unitPrice: bid.offeredPrice,
      totalAmount: bid.totalAmount,
      farmerId: prod.farmerId,
      farmerName: prod.farmerName,
      buyerId: bid.buyerId,
      buyerName: bid.buyerName,
      status: 'Confirmed',
      createdAt: now,
    };
    draft.orders.unshift(order);
    createdOrder = order;

    // Update Demo Wallets
    let farmerWallet = draft.wallets.find((w) => w.userId === prod.farmerId);
    if (!farmerWallet) {
      farmerWallet = { userId: prod.farmerId, balance: 0 };
      draft.wallets.push(farmerWallet);
    }
    farmerWallet.balance += bid.totalAmount;

    let buyerWallet = draft.wallets.find((w) => w.userId === bid.buyerId);
    if (!buyerWallet) {
      buyerWallet = { userId: bid.buyerId, balance: 0 };
      draft.wallets.push(buyerWallet);
    }
    buyerWallet.balance = Math.max(0, buyerWallet.balance - bid.totalAmount);

    draft.walletTransactions.unshift({
      id: generateId('wtx'),
      userId: prod.farmerId,
      type: 'credit',
      category: 'crop_sale',
      amount: bid.totalAmount,
      description: `Accepted bid settlement: ${prod.cropName} (${bid.quantity} ${prod.unit})`,
      referenceId: orderId,
      isDemoTransaction: true,
      createdAt: now,
    });
    draft.walletTransactions.unshift({
      id: generateId('wtx'),
      userId: bid.buyerId,
      type: 'debit',
      category: 'crop_purchase',
      amount: bid.totalAmount,
      description: `Crop purchase settlement: ${prod.cropName} (${bid.quantity} ${prod.unit})`,
      referenceId: orderId,
      isDemoTransaction: true,
      createdAt: now,
    });

    awardRewardPoints(draft, {
      userId: prod.farmerId,
      action: 'SALE_COMPLETED',
      points: 50,
      description: `Completed sale for ${prod.cropName} (${bid.quantity} ${prod.unit})`,
      milestoneKey: `sale_${bid.id}`,
    });

    draft.notifications.unshift({
      id: generateId('notif'),
      userId: bid.buyerId,
      title: 'Bid Accepted',
      message: `${prod.farmerName} accepted your bid of ₹${bid.offeredPrice.toLocaleString('en-IN')}/${prod.unit} for ${prod.cropName}. Order ${orderId} is confirmed.`,
      link: '/bidding',
      read: false,
      createdAt: now,
    });
  });

  eventBus.emitUpdate({
    type: 'bid_updated',
    targetUserIds: [existingBid.farmerId, existingBid.buyerId],
    productId: existingBid.productId,
  });

  res.json({ bid: acceptedBid, order: createdOrder, awardedPoints: 50 });
}

export function rejectBid(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const existingBid = db.getState().bids.find((b) => b.id === id);
  if (!existingBid) {
    res.status(404).json({ error: 'Bid not found.' });
    return;
  }
  if (existingBid.farmerId !== req.user.id) {
    res.status(403).json({ error: 'Only the listing owner can reject bids.' });
    return;
  }
  if (existingBid.status !== 'Pending') {
    res.status(400).json({ error: `Cannot reject a bid that is already ${existingBid.status}.` });
    return;
  }

  const now = new Date().toISOString();
  let updated: StoredBid | undefined;

  db.mutate((draft) => {
    const bid = draft.bids.find((b) => b.id === id)!;
    bid.status = 'Rejected';
    bid.updatedAt = now;
    updated = bid;

    draft.notifications.unshift({
      id: generateId('notif'),
      userId: bid.buyerId,
      title: 'Bid Rejected',
      message: `${bid.farmerName} declined your bid for ${bid.cropName}.`,
      link: '/bidding',
      read: false,
      createdAt: now,
    });
  });

  eventBus.emitUpdate({
    type: 'bid_updated',
    targetUserIds: [existingBid.farmerId, existingBid.buyerId],
    productId: existingBid.productId,
  });

  res.json({ bid: updated });
}

export function cancelBid(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const existingBid = db.getState().bids.find((b) => b.id === id);
  if (!existingBid) {
    res.status(404).json({ error: 'Bid not found.' });
    return;
  }
  if (existingBid.buyerId !== req.user.id) {
    res.status(403).json({ error: 'Only the buyer who placed this bid can cancel it.' });
    return;
  }
  if (existingBid.status !== 'Pending') {
    res.status(400).json({ error: `Cannot cancel a bid that is already ${existingBid.status}.` });
    return;
  }

  const now = new Date().toISOString();
  let updated: StoredBid | undefined;

  db.mutate((draft) => {
    const bid = draft.bids.find((b) => b.id === id)!;
    bid.status = 'Cancelled';
    bid.updatedAt = now;
    updated = bid;
  });

  eventBus.emitUpdate({
    type: 'bid_updated',
    targetUserIds: [existingBid.farmerId, existingBid.buyerId],
    productId: existingBid.productId,
  });

  res.json({ bid: updated });
}

export function listOrders(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const orders = db
    .getState()
    .orders.filter((o) => o.farmerId === req.user!.id || o.buyerId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ orders });
}
