import type { DatabaseSchema, StoredRewardAccount, StoredRewardTransaction } from '../types/models.ts';
import { generateId } from '../utils/crypto.ts';

export const REWARD_RULES = {
  PROFILE_COMPLETE: { points: 10, label: 'Completed user profile' },
  PRODUCT_LISTING: { points: 10, label: 'Created a new crop listing' },
  BID_PLACED: { points: 5, label: 'Participated in live crop bidding' },
  SALE_COMPLETED: { points: 50, label: 'Completed a successful crop sale' },
  MARKET_CHECKIN: { points: 5, label: 'Daily market intelligence check-in' },
} as const;

export function ensureRewardAccount(state: DatabaseSchema, userId: string): StoredRewardAccount {
  let account = state.rewards.find((r) => r.userId === userId);
  if (!account) {
    account = {
      userId,
      totalPoints: 0,
      lifetimeEarned: 0,
      lifetimeRedeemed: 0,
      claimedMilestones: [],
    };
    state.rewards.push(account);
  }
  return account;
}

export function awardRewardPoints(
  state: DatabaseSchema,
  params: {
    userId: string;
    action: keyof typeof REWARD_RULES;
    points: number;
    description: string;
    milestoneKey?: string;
  }
): StoredRewardTransaction | null {
  const account = ensureRewardAccount(state, params.userId);
  if (params.milestoneKey) {
    if (account.claimedMilestones.includes(params.milestoneKey)) {
      return null;
    }
    account.claimedMilestones.push(params.milestoneKey);
  }

  account.totalPoints += params.points;
  account.lifetimeEarned += params.points;

  const tx: StoredRewardTransaction = {
    id: generateId('rtx'),
    userId: params.userId,
    type: 'earn',
    points: params.points,
    action: params.action,
    description: params.description,
    createdAt: new Date().toISOString(),
  };
  state.rewardTransactions.unshift(tx);
  return tx;
}

export function redeemRewardPoints(
  state: DatabaseSchema,
  params: {
    userId: string;
    points: number;
    action: string;
    description: string;
  }
): StoredRewardTransaction {
  const account = ensureRewardAccount(state, params.userId);
  if (params.points <= 0 || !Number.isInteger(params.points)) {
    throw new Error('Points to redeem must be a positive integer.');
  }
  if (account.totalPoints < params.points) {
    throw new Error('Insufficient reward points balance.');
  }

  account.totalPoints -= params.points;
  account.lifetimeRedeemed += params.points;

  const tx: StoredRewardTransaction = {
    id: generateId('rtx'),
    userId: params.userId,
    type: 'redeem',
    points: params.points,
    action: params.action,
    description: params.description,
    createdAt: new Date().toISOString(),
  };
  state.rewardTransactions.unshift(tx);
  return tx;
}
