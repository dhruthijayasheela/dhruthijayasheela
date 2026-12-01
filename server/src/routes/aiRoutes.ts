import { Router } from 'express';
import {
  chatWithAssistant,
  clearChatHistory,
  getChatHistory,
} from '../controllers/aiController.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';

const router = Router();

router.post('/chat', optionalAuth, chatWithAssistant);
router.get('/history', requireAuth, getChatHistory);
router.delete('/history', requireAuth, clearChatHistory);

export default router;
