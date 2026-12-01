import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { generateId } from '../utils/crypto.ts';

export function getWallet(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  let wallet = db.getState().wallets.find((w) => w.userId === req.user!.id);
  if (!wallet) {
    db.mutate((draft) => {
      wallet = { userId: req.user!.id, balance: 0 };
      draft.wallets.push(wallet);
    });
  }

  const transactions = db
    .getState()
    .walletTransactions.filter((t) => t.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({
    userId: req.user.id,
    balance: wallet!.balance,
    isDemoMode: true,
    transactions,
  });
}

export function getWalletTransactions(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const transactions = db
    .getState()
    .walletTransactions.filter((t) => t.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ isDemoMode: true, transactions });
}

export function demoTopupWallet(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { amount } = req.body ?? {};
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 100 || amount > 500000) {
    res.status(400).json({ error: 'Simulated top-up amount must be between ₹100 and ₹5,00,000.' });
    return;
  }

  const cleanAmount = Math.round(amount);
  let newBalance = 0;

  db.mutate((draft) => {
    let wallet = draft.wallets.find((w) => w.userId === req.user!.id);
    if (!wallet) {
      wallet = { userId: req.user!.id, balance: 0 };
      draft.wallets.push(wallet);
    }
    wallet.balance += cleanAmount;
    newBalance = wallet.balance;

    draft.walletTransactions.unshift({
      id: generateId('wtx'),
      userId: req.user!.id,
      type: 'credit',
      category: 'demo_topup',
      amount: cleanAmount,
      description: 'Simulated Demo Wallet Top-Up (No real payment provider)',
      isDemoTransaction: true,
      createdAt: new Date().toISOString(),
    });
  });

  res.json({
    balance: newBalance,
    isDemoTransaction: true,
    message: `Added ₹${cleanAmount.toLocaleString('en-IN')} in simulated demo funds.`,
  });
}
