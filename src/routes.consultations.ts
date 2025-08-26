import { Router } from 'express';
import { requireAuth, requireRole } from './rbac.js';
import { readEncrypted, writeEncrypted } from './storage.js';
import { Member } from './schema.js';
import { chooseDisposition, detectRedFlag, Vitals } from './redflags.js';
import { randomUUID } from 'crypto';
import PDFDocument from 'pdfkit';
import { codeDifferentials } from './coding.js';

const router = Router();
router.use(requireAuth, requireRole('household_admin'));

const HCOL = 'households';
const CCOL = 'consultations';

export type Consultation = {
id: string;
memberId: string;
symptoms: string;
onset: string;
duration: string;
severity: 'mild' | 'moderate' | 'severe';
vitals?: Vitals;
redFlagHit?: string | null;
disposition?: 'self_care' | 'gp_appointment' | 'urgent_care' | 'emergency';
createdAt: string;
aiResult?: {
differentials: { condition: string; likelihood: 'Low'|'Medium'|'High'; rationale: string }[];
plan: { selfCare: string[]; otc: string[]; seeDoctorIf: string[]; clinician?: { suggestedLabs: string[]; considerReferrals: string[] } };
attachments?: { note: string }[];
calculators?: any[];
citations?: any[];
codes?: { condition: string; icd10: string|null; snomed: string|null }[];
explain?: { riskModifiers?: string[]; similar?: { id: string; score: number }[] };
};
orders?: { labs?: string[]; imaging?: string[]; reasons?: Record<string, string>; status?: Record<string, 'ordered'|'consider'> };
  media?: { uploads?: string[] };
   clinicianNote?: {
     content?: { hpi?: string; ros?: string; pe?: string; plan?: string };
     codes?: { condition?: string; icd10?: string|null; snomed?: string|null }[];
     signed?: boolean;
     signedBy?: string;
     signedAt?: string;
     updatedAt?: string;
   };
 };

router.get('/api/consultations', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const id = `consults-${sub}`;
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, id)) ?? { items: [] };
  const { memberId } = req.query as any;
  const items = memberId ? existing.items.filter((x) => x.memberId === memberId) : existing.items;
  return res.json(items);
});

router.get('/api/consultations/:id', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const id = `consults-${sub}`;
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, id)) ?? { items: [] };
  const item = existing.items.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  return res.json(item);
});

router.get('/api/consultations/:id/fhir', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const householdId = `household-${sub}`;
  const consultsId = `consults-${sub}`;
  const household = (await readEncrypted<{ members: Member[] }>(HCOL, householdId)) ?? { members: [] };
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, consultsId)) ?? { items: [] };
  const item = existing.items.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  const member = household.members.find((m) => m.id === item.memberId);
  const { consultationToFHIR } = await import('./fhir.js');
  const bundle = consultationToFHIR(member, item);
  res.setHeader('Content-Type', 'application/fhir+json');
  return res.json(bundle);
});

router.get('/api/consultations/:id/pdf', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const householdId = `household-${sub}`;
  const consultsId = `consults-${sub}`;
  const household = (await readEncrypted<{ members: Member[] }>(HCOL, householdId)) ?? { members: [] };
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, consultsId)) ?? { items: [] };
  const item = existing.items.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  const member = household.members.find((m) => m.id === item.memberId);

  res.setHeader('Content-Type', 'application/pdf');
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.info.Title = 'AI Family Doctor — Consultation Summary';
  doc.fontSize(18).text('Consultation Summary', { underline: true });
  doc.moveDown();
  doc.fontSize(12).text(`Member: ${member?.name || item.memberId}`);
  doc.text(`DOB: ${member?.dob || 'Unknown'}`);
  doc.text(`Date: ${new Date(item.createdAt).toLocaleString()}`);
  doc.moveDown();
  doc.text(`Symptoms: ${item.symptoms}`);
  doc.text(`Severity: ${item.severity}`);
  if (item.vitals) {
    doc.text(`Vitals: T=${item.vitals.temperatureC ?? '-'}°C, BP=${item.vitals.systolicBP ?? '-'}/${item.vitals.diastolicBP ?? '-'}, O2=${item.vitals.o2Sat ?? '-'}%`);
  }
  doc.moveDown();
  doc.text(`Red flag: ${item.redFlagHit || 'none'}`);
  doc.text(`Disposition: ${item.disposition || '-'}`);
  if (item.aiResult) {
    doc.moveDown().fontSize(14).text('AI Assessment');
    const codes = codeDifferentials(item.aiResult.differentials || []);
    for (const d of codes) {
      doc.fontSize(12).text(`- ${d.condition}  ICD-10: ${d.icd10 ?? '-'}  SNOMED: ${d.snomed ?? '-'}`);
    }
  }
  if (item.orders && (item.orders.labs?.length || item.orders.imaging?.length)) {
    doc.moveDown().fontSize(14).text('Orders');
    if (item.orders.labs?.length) doc.fontSize(12).text(`Labs: ${item.orders.labs.join(', ')}`);
    if (item.orders.imaging?.length) doc.fontSize(12).text(`Imaging: ${item.orders.imaging.join(', ')}`);
  }
  doc.moveDown();
  doc.fontSize(10).text('Disclaimer: This service is for informational purposes only and does not replace professional medical advice.');
  doc.end();
  doc.pipe(res);
});

router.post('/api/consultations', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const householdId = `household-${sub}`;
  const consultsId = `consults-${sub}`;
  const household = (await readEncrypted<{ members: Member[] }>(HCOL, householdId)) ?? { members: [] };
  const { memberId, symptoms, onset, duration, severity, vitals } = req.body || {};
  if (!memberId || !symptoms) return res.status(400).json({ error: 'memberId_and_symptoms_required' });
  const member = household.members.find((m) => m.id === memberId);
  if (!member) return res.status(404).json({ error: 'member_not_found' });
  const ageMonths = Math.floor((Date.now() - Date.parse(member.dob)) / (1000 * 60 * 60 * 24 * 30.44));
  const redFlagHit = detectRedFlag({ symptomsText: String(symptoms), vitals, ageMonths });
  const disposition = chooseDisposition(redFlagHit, severity ?? 'mild');
  const entry: Consultation = {
    id: randomUUID(),
    memberId,
    symptoms: String(symptoms),
    onset: String(onset ?? ''),
    duration: String(duration ?? ''),
    severity: (severity ?? 'mild'),
    vitals,
    redFlagHit,
    disposition,
    createdAt: new Date().toISOString(),
    orders: { labs: [], imaging: [] },
  };
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, consultsId)) ?? { items: [] };
  existing.items.unshift(entry);
  await writeEncrypted(CCOL, consultsId, existing);
  return res.status(201).json(entry);
});

router.post('/api/consultations/:id/orders', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const consultsId = `consults-${sub}`;
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, consultsId)) ?? { items: [] };
  const item = existing.items.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  const { labs, imaging, reasons, status } = req.body || {};
  item.orders = {
    labs: Array.isArray(labs) ? labs : (item.orders?.labs || []),
    imaging: Array.isArray(imaging) ? imaging : (item.orders?.imaging || []),
    reasons: reasons && typeof reasons === 'object' ? reasons : (item.orders?.reasons || {}),
    status: status && typeof status === 'object' ? status : (item.orders?.status || {})
  };
  await writeEncrypted(CCOL, consultsId, existing);
  return res.status(204).send();
});

// Attach media uploads to a consultation
router.post('/api/consultations/:id/media', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const consultsId = `consults-${sub}`;
  const existing = (await readEncrypted<{ items: Consultation[] }>(CCOL, consultsId)) ?? { items: [] };
  const item = existing.items.find((x) => x.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'not_found' });
  const { uploadIds } = req.body || {};
  if (!Array.isArray(uploadIds) || uploadIds.length === 0) return res.status(400).json({ error: 'uploadIds_required' });
  const current = new Set<string>(item.media?.uploads || []);
  for (const u of uploadIds) current.add(String(u));
  item.media = { uploads: Array.from(current) };
  await writeEncrypted(CCOL, consultsId, existing);
  return res.status(204).send();
});

export default router;
