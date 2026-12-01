import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { ensureRewardAccount, redeemRewardPoints } from '../services/rewardService.ts';
import type { StoredEquipmentOrder } from '../types/models.ts';
import { generateId } from '../utils/crypto.ts';

export function listEquipment(req: Request, res: Response): void {
  const { category, search } = req.query;
  let items = [...db.getState().equipment];

  if (typeof category === 'string' && category !== 'All' && category.trim()) {
    items = items.filter((item) => item.category === category.trim());
  }
  if (typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }

  res.json({ equipment: items });
}

export function listEquipmentOrders(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const orders = db
    .getState()
    .equipmentOrders.filter((o) => o.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ orders });
}

export function createEquipmentOrder(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { items, pointsToRedeem, shippingAddress } = req.body ?? {};
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }
  if (typeof shippingAddress !== 'string' || shippingAddress.trim().length < 5) {
    res.status(400).json({ error: 'Please provide a valid delivery address.' });
    return;
  }

  const requestedPoints =
    typeof pointsToRedeem === 'number' && Number.isInteger(pointsToRedeem) && pointsToRedeem >= 0
      ? pointsToRedeem
      : 0;

  const state = db.getState();
  const resolvedItems: {
    equipmentId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    maxPoints: number;
  }[] = [];

  for (const entry of items) {
    if (
      !entry ||
      typeof entry.equipmentId !== 'string' ||
      typeof entry.quantity !== 'number' ||
      !Number.isInteger(entry.quantity) ||
      entry.quantity <= 0
    ) {
      res.status(400).json({ error: 'Invalid equipment order item.' });
      return;
    }
    const product = state.equipment.find((e) => e.id === entry.equipmentId);
    if (!product) {
      res.status(404).json({ error: `Equipment item not found: ${entry.equipmentId}` });
      return;
    }
    if (product.stock < entry.quantity) {
      res.status(400).json({
        error: `Insufficient stock for ${product.name} (${product.stock} remaining).`,
      });
      return;
    }
    resolvedItems.push({
      equipmentId: product.id,
      name: product.name,
      quantity: entry.quantity,
      unitPrice: product.price,
      maxPoints: product.maxRedeemablePoints * entry.quantity,
    });
  }

  const subtotal = resolvedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const maxAllowedPoints = resolvedItems.reduce((sum, i) => sum + i.maxPoints, 0);

  if (requestedPoints > maxAllowedPoints) {
    res.status(400).json({
      error: `At most ${maxAllowedPoints} reward points can be redeemed for this cart.`,
    });
    return;
  }

  const rewardAccount = ensureRewardAccount(state, req.user.id);
  if (requestedPoints > rewardAccount.totalPoints) {
    res.status(400).json({
      error: `You only have ${rewardAccount.totalPoints} reward points available.`,
    });
    return;
  }

  const pointsDiscountInr = Math.min(subtotal, requestedPoints * 5);
  const netPaidInr = Math.max(0, subtotal - pointsDiscountInr);

  const wallet = state.wallets.find((w) => w.userId === req.user!.id);
  const currentBalance = wallet?.balance ?? 0;
  if (currentBalance < netPaidInr) {
    res.status(400).json({
      error: `Insufficient demo wallet balance (₹${currentBalance.toLocaleString('en-IN')} available, ₹${netPaidInr.toLocaleString('en-IN')} needed). Use the Wallet page to add simulated demo funds.`,
    });
    return;
  }

  const now = new Date().toISOString();
  const orderId = generateId('eqord');
  let createdOrder: StoredEquipmentOrder | undefined;

  db.mutate((draft) => {
    for (const item of resolvedItems) {
      const equip = draft.equipment.find((e) => e.id === item.equipmentId)!;
      equip.stock -= item.quantity;
    }

    if (requestedPoints > 0) {
      redeemRewardPoints(draft, {
        userId: req.user!.id,
        points: requestedPoints,
        action: 'EQUIPMENT_CHECKOUT',
        description: `Applied ${requestedPoints} pts (₹${pointsDiscountInr} discount) on order ${orderId}`,
      });
    }

    if (netPaidInr > 0) {
      const userWallet = draft.wallets.find((w) => w.userId === req.user!.id)!;
      userWallet.balance -= netPaidInr;

      draft.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: req.user!.id,
        type: 'debit',
        category: 'equipment_purchase',
        amount: netPaidInr,
        description: `Equipment Order ${orderId} (${resolvedItems.map((i) => i.name).join(', ')})`,
        referenceId: orderId,
        isDemoTransaction: true,
        createdAt: now,
      });
    }

    const order: StoredEquipmentOrder = {
      id: orderId,
      userId: req.user!.id,
      items: resolvedItems.map(({ equipmentId, name, quantity, unitPrice }) => ({
        equipmentId,
        name,
        quantity,
        unitPrice,
      })),
      subtotal,
      pointsRedeemed: requestedPoints,
      pointsDiscountInr,
      netPaidInr,
      shippingAddress: shippingAddress.trim().slice(0, 300),
      status: 'Confirmed',
      createdAt: now,
    };
    draft.equipmentOrders.unshift(order);
    createdOrder = order;

    draft.notifications.unshift({
      id: generateId('notif'),
      userId: req.user!.id,
      title: 'Equipment Order Confirmed',
      message: `Order ${orderId} confirmed for ₹${netPaidInr.toLocaleString('en-IN')} (Demo Checkout).`,
      link: '/equipment',
      read: false,
      createdAt: now,
    });
  });

  res.status(201).json({ order: createdOrder });
}
