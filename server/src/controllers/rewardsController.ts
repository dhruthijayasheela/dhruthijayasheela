import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import {
  awardRewardPoints,
  ensureRewardAccount,
  REWARD_RULES,
  redeemRewardPoints,
} from '../services/rewardService.ts';
import { generateId } from '../utils/crypto.ts';

export function getRewards(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  let accountSummary = db.getState().rewards.find((r) => r.userId === req.user!.id);
  if (!accountSummary) {
    db.mutate((draft) => {
      accountSummary = ensureRewardAccount(draft, req.user!.id);
    });
  }

  const transactions = db
    .getState()
    .rewardTransactions.filter((tx) => tx.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({
    userId: req.user.id,
    totalPoints: accountSummary!.totalPoints,
    lifetimeEarned: accountSummary!.lifetimeEarned,
    lifetimeRedeemed: accountSummary!.lifetimeRedeemed,
    transactions,
  });
}

export function earnReward(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { action } = req.body ?? {};
  // Clients cannot pass custom point amounts; only server-validated actions are allowed.
  if (action !== 'MARKET_CHECKIN') {
    res.status(403).json({
      error:
        'Direct point minting is blocked. Listing, bidding, sale, and profile points are awarded automatically upon verified platform actions.',
    });
    return;
  }

  const todayKey = `checkin_${new Date().toISOString().slice(0, 10)}`;
  let awarded = false;

  db.mutate((draft) => {
    const tx = awardRewardPoints(draft, {
      userId: req.user!.id,
      action: 'MARKET_CHECKIN',
      points: REWARD_RULES.MARKET_CHECKIN.points,
      description: 'Daily Market Intelligence check-in bonus',
      milestoneKey: todayKey,
    });
    awarded = Boolean(tx);
  });

  if (!awarded) {
    res.status(409).json({ error: 'Daily market check-in bonus already claimed today.' });
    return;
  }

  const account = ensureRewardAccount(db.getState(), req.user.id);
  res.json({
    awardedPoints: REWARD_RULES.MARKET_CHECKIN.points,
    totalPoints: account.totalPoints,
  });
}

export function redeemReward(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { points, equipmentId } = req.body ?? {};
  if (typeof points !== 'number' || !Number.isInteger(points) || points <= 0) {
    res.status(400).json({ error: 'Specify a valid positive integer number of points to redeem.' });
    return;
  }

  const state = db.getState();
  const item =
    typeof equipmentId === 'string' ? state.equipment.find((e) => e.id === equipmentId) : undefined;

  if (item && points > item.maxRedeemablePoints) {
    res.status(400).json({
      error: `${item.name} accepts at most ${item.maxRedeemablePoints} points per redemption.`,
    });
    return;
  }

  try {
    const creditInr = points * 5;
    let remainingPoints = 0;

    db.mutate((draft) => {
      redeemRewardPoints(draft, {
        userId: req.user!.id,
        points,
        action: 'WALLET_EQUIPMENT_CREDIT',
        description: item
          ? `Redeemed ${points} pts for ₹${creditInr} voucher towards ${item.name}`
          : `Converted ${points} pts into ₹${creditInr} demo equipment store credit`,
      });

      let wallet = draft.wallets.find((w) => w.userId === req.user!.id);
      if (!wallet) {
        wallet = { userId: req.user!.id, balance: 0 };
        draft.wallets.push(wallet);
      }
      wallet.balance += creditInr;

      draft.walletTransactions.unshift({
        id: generateId('wtx'),
        userId: req.user!.id,
        type: 'credit',
        category: 'demo_topup',
        amount: creditInr,
        description: `Reward Points Redemption (${points} pts = ₹${creditInr} Demo Store Credit)`,
        isDemoTransaction: true,
        createdAt: new Date().toISOString(),
      });

      remainingPoints = ensureRewardAccount(draft, req.user!.id).totalPoints;
    });

    res.json({
      redeemedPoints: points,
      creditedInr: creditInr,
      totalPoints: remainingPoints,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Redemption failed.' });
  }
}
