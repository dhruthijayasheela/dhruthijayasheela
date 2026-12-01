import { Router } from 'express';
import { getMarketPrices, getMarketTrends } from '../controllers/marketController.ts';

const router = Router();

router.get('/prices', getMarketPrices);
router.get('/trends', getMarketTrends);

export default router;
