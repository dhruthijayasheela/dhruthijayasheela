import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';
import { awardRewardPoints, ensureRewardAccount } from '../services/rewardService.ts';
import type {
  BuyerProfileFields,
  FarmerProfileFields,
  StoredUser,
  SupportedLanguage,
  UserRole,
} from '../types/models.ts';
import { generateId, hashPassword, signToken, toPublicUser, verifyPassword } from '../utils/crypto.ts';

const VALID_LANGUAGES: SupportedLanguage[] = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'];

function isFarmerProfileComplete(fp?: FarmerProfileFields): boolean {
  if (!fp) return false;
  return Boolean(fp.phone.trim() && fp.village.trim() && fp.district.trim() && fp.state.trim());
}

function isBuyerProfileComplete(bp?: BuyerProfileFields): boolean {
  if (!bp) return false;
  return Boolean(bp.businessName.trim() && bp.phone.trim() && bp.location.trim() && bp.buyerType);
}

export function register(req: Request, res: Response): void {
  const { name, email, password, role, farmerProfile, buyerProfile } = req.body ?? {};

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    return;
  }
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    return;
  }
  if (role !== 'farmer' && role !== 'buyer') {
    res.status(400).json({ error: 'Role must be either farmer or buyer.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const state = db.getState();
  if (state.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const userId = generateId('usr');
  const now = new Date().toISOString();

  const cleanFarmerProfile: FarmerProfileFields | undefined =
    role === 'farmer'
      ? {
          phone: String(farmerProfile?.phone || '').trim().slice(0, 30),
          village: String(farmerProfile?.village || '').trim().slice(0, 80),
          district: String(farmerProfile?.district || '').trim().slice(0, 80),
          state: String(farmerProfile?.state || '').trim().slice(0, 80),
          preferredLanguage: VALID_LANGUAGES.includes(farmerProfile?.preferredLanguage)
            ? farmerProfile.preferredLanguage
            : 'English',
          farmInfo: String(farmerProfile?.farmInfo || '').trim().slice(0, 500),
        }
      : undefined;

  const cleanBuyerProfile: BuyerProfileFields | undefined =
    role === 'buyer'
      ? {
          businessName: String(buyerProfile?.businessName || '').trim().slice(0, 100),
          phone: String(buyerProfile?.phone || '').trim().slice(0, 30),
          location: String(buyerProfile?.location || '').trim().slice(0, 100),
          buyerType: buyerProfile?.buyerType || 'Wholesaler',
        }
      : undefined;

  const completed =
    role === 'farmer'
      ? isFarmerProfileComplete(cleanFarmerProfile)
      : isBuyerProfileComplete(cleanBuyerProfile);

  const newUser: StoredUser = {
    id: userId,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hash,
    passwordSalt: salt,
    role: role as UserRole,
    createdAt: now,
    profileCompleted: completed,
    profileRewardAwarded: completed,
    farmerProfile: cleanFarmerProfile,
    buyerProfile: cleanBuyerProfile,
  };

  db.mutate((draft) => {
    draft.users.push(newUser);
    draft.wallets.push({
      userId,
      balance: role === 'buyer' ? 100000 : 5000,
    });
    draft.walletTransactions.unshift({
      id: generateId('wtx'),
      userId,
      type: 'credit',
      category: 'demo_topup',
      amount: role === 'buyer' ? 100000 : 5000,
      description: 'Welcome Simulated Demo Wallet Balance',
      isDemoTransaction: true,
      createdAt: now,
    });
    ensureRewardAccount(draft, userId);
    if (completed) {
      awardRewardPoints(draft, {
        userId,
        action: 'PROFILE_COMPLETE',
        points: 10,
        description: 'Completed profile during registration',
        milestoneKey: 'profile_completed',
      });
    }
    draft.notifications.unshift({
      id: generateId('notif'),
      userId,
      title: 'Welcome to AgriDirect',
      message:
        role === 'farmer'
          ? 'Your farmer workspace is ready. List your first harvest lot to start receiving direct buyer bids.'
          : 'Your buyer workspace is ready. Browse verified farm lots and place competitive bids.',
      link: role === 'farmer' ? '/listings' : '/marketplace',
      read: false,
      createdAt: now,
    });
  });

  const token = signToken(newUser);
  res.status(201).json({
    token,
    user: toPublicUser(newUser),
  });
}

export function login(req: Request, res: Response): void {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = db.getState().users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(password, user.passwordHash, user.passwordSalt)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken(user);
  res.json({
    token,
    user: toPublicUser(user),
  });
}

export function demoLogin(req: Request, res: Response): void {
  const { role } = req.body ?? {};
  if (role !== 'farmer' && role !== 'buyer') {
    res.status(400).json({ error: 'Specify role as farmer or buyer for demo sign-in.' });
    return;
  }

  const targetId = role === 'farmer' ? 'usr_farmer_ramesh' : 'usr_buyer_freshharvest';
  const user = db.getState().users.find((u) => u.id === targetId);
  if (!user) {
    res.status(404).json({ error: 'Demo account is unavailable.' });
    return;
  }

  const token = signToken(user);
  res.json({
    token,
    user: toPublicUser(user),
  });
}

export function forgotPassword(req: Request, res: Response): void {
  const { email } = req.body ?? {};
  if (typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const exists = db.getState().users.some((u) => u.email.toLowerCase() === normalizedEmail);

  res.json({
    message: exists
      ? 'Password reset instructions are simulated in local mode. No outbound SMTP server is configured; please sign in using your existing password or register a fresh account.'
      : 'If an account matches this email, reset instructions would be dispatched once an SMTP provider is configured.',
  });
}

export function getProfile(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }
  res.json({ user: req.user });
}

export function updateProfile(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const { name, farmerProfile, buyerProfile } = req.body ?? {};
  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80)) {
    res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
    return;
  }

  let updatedUser: StoredUser | undefined;
  let awardedPoints = false;

  db.mutate((draft) => {
    const user = draft.users.find((u) => u.id === req.user!.id);
    if (!user) return;

    if (typeof name === 'string') {
      user.name = name.trim();
    }

    if (user.role === 'farmer' && farmerProfile) {
      user.farmerProfile = {
        phone: String(farmerProfile.phone || '').trim().slice(0, 30),
        village: String(farmerProfile.village || '').trim().slice(0, 80),
        district: String(farmerProfile.district || '').trim().slice(0, 80),
        state: String(farmerProfile.state || '').trim().slice(0, 80),
        preferredLanguage: VALID_LANGUAGES.includes(farmerProfile.preferredLanguage)
          ? farmerProfile.preferredLanguage
          : 'English',
        farmInfo: String(farmerProfile.farmInfo || '').trim().slice(0, 500),
      };
      user.profileCompleted = isFarmerProfileComplete(user.farmerProfile);
    }

    if (user.role === 'buyer' && buyerProfile) {
      user.buyerProfile = {
        businessName: String(buyerProfile.businessName || '').trim().slice(0, 100),
        phone: String(buyerProfile.phone || '').trim().slice(0, 30),
        location: String(buyerProfile.location || '').trim().slice(0, 100),
        buyerType: buyerProfile.buyerType || 'Wholesaler',
      };
      user.profileCompleted = isBuyerProfileComplete(user.buyerProfile);
    }

    if (user.profileCompleted && !user.profileRewardAwarded) {
      const tx = awardRewardPoints(draft, {
        userId: user.id,
        action: 'PROFILE_COMPLETE',
        points: 10,
        description: 'Completed profile details',
        milestoneKey: 'profile_completed',
      });
      if (tx) {
        user.profileRewardAwarded = true;
        awardedPoints = true;
      }
    }

    updatedUser = user;
  });

  if (!updatedUser) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  res.json({
    user: toPublicUser(updatedUser),
    awardedPoints: awardedPoints ? 10 : 0,
  });
}
