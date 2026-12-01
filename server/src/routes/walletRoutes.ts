import { Router } from 'express';
import {
  demoTopupWallet,
  getWallet,
  getWalletTransactions,
} from '../controllers/walletController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, getWallet);
router.get('/transactions', requireAuth, getWalletTransactions);
router.post('/topup', requireAuth, demoTopupWallet);

export default router;
