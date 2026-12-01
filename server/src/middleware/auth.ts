import type { NextFunction, Request, Response } from 'express';
import { db } from '../services/database.ts';
import type { PublicUser, UserRole } from '../types/models.ts';
import { toPublicUser, verifyToken } from '../utils/crypto.ts';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const queryToken = typeof req.query.token === 'string' ? req.query.token.trim() : null;
  return queryToken || null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Your session has expired or is invalid. Please sign in again.' });
    return;
  }

  const user = db.getState().users.find((u) => u.id === payload.sub);
  if (!user) {
    res.status(401).json({ error: 'User account not found.' });
    return;
  }

  req.user = toPublicUser(user);
  next();
}

export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = db.getState().users.find((u) => u.id === payload.sub);
      if (user) {
        req.user = toPublicUser(user);
      }
    }
  }
  next();
}

export function requireRole(role: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.user.role !== role) {
      res.status(403).json({
        error: `Access restricted to ${role} accounts. Your current role is ${req.user.role}.`,
      });
      return;
    }
    next();
  };
}
