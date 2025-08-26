import { Router } from 'express';
import { requireAuth, requireRole } from './rbac.js';
import { readEncrypted, writeEncrypted } from './storage.js';
import { Member } from './schema.js';
import type { Consultation } from './routes.consultations.js';

const router = Router();

// Household admin invites a clinician to view their household
router.post('/api/household/invite', requireAuth, requireRole('household_admin'), async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const { clinicianSub } = req.body || {};
  if (!clinicianSub) return res.status(400).json({ error: 'clinicianSub_required' });
  const invitesId = `invites-${sub}`;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', invitesId)) ?? { clinicians: [] };
  if (!invites.clinicians.includes(clinicianSub)) invites.clinicians.push(clinicianSub);
  await writeEncrypted('invites', invitesId, invites);
  return res.status(204).send();
});

// Clinician views households they are invited to
router.get('/clin/households', requireAuth, requireRole('clinician'), async (req, res) => {
  const clinician = (req as any).user?.sub || 'clinician';
  // naive scan: in production this should be indexed
  const households: any[] = [];
  // We don't have listEncrypted for invites IDs, so infer some common ones? In a real system, you'd index this.
  // For prototype, return a hint-only response.
  return res.json({ message: 'Prototype: store does not index invites. Use household admin to provide household id to clinician.' });
});

// Clinician access to a household by householdSub (provided out-of-band)
router.get('/clin/households/:householdSub/members', requireAuth, requireRole('clinician'), async (req, res) => {
  const householdSub = req.params.householdSub;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const household = (await readEncrypted<{ members: Member[] }>('households', `household-${householdSub}`)) ?? { members: [] };
  return res.json(household.members);
});

router.get('/clin/households/:householdSub/consultations', requireAuth, requireRole('clinician'), async (req, res) => {
  const householdSub = req.params.householdSub;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const consults = (await readEncrypted<{ items: Consultation[] }>('consultations', `consults-${householdSub}`)) ?? { items: [] };
  return res.json(consults.items);
});

// Clinician fetch a specific consultation
router.get('/clin/households/:householdSub/consultations/:id', requireAuth, requireRole('clinician'), async (req, res) => {
  const { householdSub, id } = req.params as any;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const existing = (await readEncrypted<{ items: Consultation[] }>('consultations', `consults-${householdSub}`)) ?? { items: [] };
  const item = existing.items.find(x=>x.id===id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  return res.json(item);
});

// Clinician notes save
router.post('/clin/households/:householdSub/consultations/:id/note', requireAuth, requireRole('clinician'), async (req, res) => {
  const { householdSub, id } = req.params as any;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const existing = (await readEncrypted<{ items: Consultation[] }>('consultations', `consults-${householdSub}`)) ?? { items: [] };
  const item = existing.items.find(x=>x.id===id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  if (item.clinicianNote?.signed) return res.status(409).json({ error: 'note_signed' });
  const { content, codes } = req.body || {};
  item.clinicianNote = {
    content: content || item.clinicianNote?.content || {},
    codes: Array.isArray(codes) ? codes : (item.clinicianNote?.codes || []),
    signed: false,
    signedBy: undefined,
    signedAt: undefined,
    updatedAt: new Date().toISOString()
  };
  await writeEncrypted('consultations', `consults-${householdSub}`, existing);
  return res.status(204).send();
});

// Clinician notes sign
router.post('/clin/households/:householdSub/consultations/:id/note/sign', requireAuth, requireRole('clinician'), async (req, res) => {
  const { householdSub, id } = req.params as any;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const existing = (await readEncrypted<{ items: Consultation[] }>('consultations', `consults-${householdSub}`)) ?? { items: [] };
  const item = existing.items.find(x=>x.id===id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  if (item.clinicianNote?.signed) return res.status(409).json({ error: 'already_signed' });
  item.clinicianNote = {
    ...(item.clinicianNote || {}),
    signed: true,
    signedBy: clinician,
    signedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await writeEncrypted('consultations', `consults-${householdSub}`, existing);
  return res.status(204).send();
});

// Clinician attach media to a consultation
router.post('/clin/households/:householdSub/consultations/:id/media', requireAuth, requireRole('clinician'), async (req, res) => {
  const { householdSub, id } = req.params as any;
  const invites = (await readEncrypted<{ clinicians: string[] }>('invites', `invites-${householdSub}`)) ?? { clinicians: [] };
  const clinician = (req as any).user?.sub || 'clinician';
  if (!invites.clinicians.includes(clinician)) return res.status(403).json({ error: 'forbidden' });
  const existing = (await readEncrypted<{ items: Consultation[] }>('consultations', `consults-${householdSub}`)) ?? { items: [] };
  const item = existing.items.find(x=>x.id===id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  const { uploadIds } = req.body || {};
  if (!Array.isArray(uploadIds) || uploadIds.length === 0) return res.status(400).json({ error: 'uploadIds_required' });
  const current = new Set<string>(item.media?.uploads || []);
  for (const u of uploadIds) current.add(String(u));
  item.media = { uploads: Array.from(current) };
  await writeEncrypted('consultations', `consults-${householdSub}`, existing);
  return res.status(204).send();
});

export default router;
