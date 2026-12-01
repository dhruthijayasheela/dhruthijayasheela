import { Router } from 'express';
import {
  createEquipmentOrder,
  listEquipment,
  listEquipmentOrders,
} from '../controllers/equipmentController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.get('/', listEquipment);
router.get('/orders', requireAuth, listEquipmentOrders);
router.post('/orders', requireAuth, createEquipmentOrder);

export default router;
