import fs from 'fs';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';

const AUDIT_DIR = path.resolve('data', 'audit');
if (!fs.existsSync(AUDIT_DIR)) fs.mkdirSync(AUDIT_DIR, { recursive: true });
const AUDIT_FILE = path.join(AUDIT_DIR, 'audit.log');

export function auditLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const user = (req as any).user;
  const meta = {
    ts: new Date(start).toISOString(),
    method: req.method,
    path: req.path,
    sub: user?.sub,
    roles: user?.roles,
    ip: req.ip,
  } as any;
  res.on('finish', () => {
    meta.ms = Date.now() - start;
    meta.status = res.statusCode;
    try {
      fs.appendFileSync(AUDIT_FILE, JSON.stringify(meta) + '\n');
    } catch {}
  });
  next();
}
