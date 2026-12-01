import { Router } from 'express';
import {
  acceptBid,
  cancelBid,
  createBid,
  listBids,
  listOrders,
  rejectBid,
} from '../controllers/bidsController.ts';
import { requireAuth, requireRole } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, listBids);
router.post('/', requireAuth, requireRole('buyer'), createBid);
router.put('/:id/accept', requireAuth, requireRole('farmer'), acceptBid);
router.put('/:id/reject', requireAuth, requireRole('farmer'), rejectBid);
router.put('/:id/cancel', requireAuth, requireRole('buyer'), cancelBid);
router.get('/orders/list', requireAuth, listOrders);

export default router;
