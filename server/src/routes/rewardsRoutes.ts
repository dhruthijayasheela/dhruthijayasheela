import { Router } from 'express';
import { earnReward, getRewards, redeemReward } from '../controllers/rewardsController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, getRewards);
router.post('/earn', requireAuth, earnReward);
router.post('/redeem', requireAuth, redeemReward);

export default router;
