import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { db } from '../services/database.ts';

export function listNotifications(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const notifications = db
    .getState()
    .notifications.filter((n) => n.userId === req.user!.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 40);

  res.json({ notifications });
}

export function markNotificationRead(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  let found = false;

  db.mutate((draft) => {
    const notif = draft.notifications.find((n) => n.id === id && n.userId === req.user!.id);
    if (notif) {
      notif.read = true;
      found = true;
    }
  });

  if (!found) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  res.json({ read: true });
}

export function markAllRead(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  db.mutate((draft) => {
    draft.notifications.forEach((n) => {
      if (n.userId === req.user!.id) {
        n.read = true;
      }
    });
  });

  res.json({ readAll: true });
}
