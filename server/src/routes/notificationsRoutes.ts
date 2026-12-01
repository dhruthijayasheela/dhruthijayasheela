import { Router } from 'express';
import {
  listNotifications,
  markAllRead,
  markNotificationRead,
} from '../controllers/notificationsController.ts';
import { requireAuth } from '../middleware/auth.ts';

const router = Router();

router.get('/', requireAuth, listNotifications);
router.put('/read-all', requireAuth, markAllRead);
router.put('/:id/read', requireAuth, markNotificationRead);

export default router;
