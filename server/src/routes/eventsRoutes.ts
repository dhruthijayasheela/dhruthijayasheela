import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth } from '../middleware/auth.ts';
import { eventBus, type RealtimeEventPayload } from '../services/eventBus.ts';

const router = Router();

router.get('/stream', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() })}\n\n`);

  const onUpdate = (payload: RealtimeEventPayload) => {
    if (
      !payload.targetUserIds ||
      payload.targetUserIds.includes(req.user!.id)
    ) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  eventBus.on('update', onUpdate);
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    eventBus.off('update', onUpdate);
  });
});

export default router;
