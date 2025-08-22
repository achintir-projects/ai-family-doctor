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

export default router;
