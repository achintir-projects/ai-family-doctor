import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { JWT_SECRET } from './config.js';

export type Role = 'household_admin' | 'clinician';
export type TokenPayload = { sub: string; roles: Role[] };

export function signToken(sub: string, roles: Role[]): string {
  const payload: TokenPayload = { sub, roles };
  return jwt.sign(payload, JWT_SECRET, { algorithm: 'HS256', expiresIn: '8h' });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const hdr = req.headers.authorization;
  if (!hdr || !hdr.startsWith('Bearer ')) return res.status(401).json({ error: 'unauthorized' });
  const token = hdr.slice('Bearer '.length);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    (req as any).user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'unauthorized' });
  }
}

export function requireRole(role: Role) {
  return (req: any, res: any, next: NextFunction) => {
    const user = req.user as TokenPayload | undefined;
    if (!user || !user.roles?.includes(role)) return res.status(403).json({ error: 'forbidden' });
    next();
  };
}
