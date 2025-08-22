import { Router } from 'express';
import { requireAuth, requireRole } from './rbac.js';
import { listEncrypted, readEncrypted, writeEncrypted } from './storage.js';
import { Member, validateProfile } from './schema.js';
import { randomUUID } from 'crypto';

const router = Router();

router.use(requireAuth, requireRole('household_admin'));

const COLLECTION = 'households';

router.get('/api/household', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const id = `household-${sub}`;
  const existing = await readEncrypted<{ members: Member[] }>(COLLECTION, id);
  return res.json(existing ?? { members: [] });
});

router.get('/api/members', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const id = `household-${sub}`;
  const existing = await readEncrypted<{ members: Member[] }>(COLLECTION, id);
  return res.json((existing?.members) ?? []);
});

router.post('/api/members', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const id = `household-${sub}`;
  const existing = (await readEncrypted<{ members: Member[] }>(COLLECTION, id)) ?? { members: [] };
  const { name, dob, sex } = req.body || {};
  const member: Member = { id: randomUUID(), name, dob, sex };
  const valid = validateProfile(member as any);
  if (!valid) return res.status(400).json({ error: 'invalid_member', details: validateProfile.errors });
  existing.members.push(member);
  await writeEncrypted(COLLECTION, id, existing);
  return res.status(201).json(member);
});

export default router;
