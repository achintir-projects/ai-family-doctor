import { Router } from 'express';
import { requireAuth } from './rbac.js';
import { readEncrypted, readEncryptedFile } from './storage.js';
import { Member } from './schema.js';
import { chooseDisposition, detectRedFlag, Vitals } from './redflags.js';
import { consultWithLLM, analyzeImages, analyzeAudio } from './llm.js';
import { requireQuota, recordUsage } from './billing.js';

const DISCLAIMER = "⚠️ This service is for informational purposes only and does not replace professional medical advice. For emergencies or uncertain symptoms, seek immediate care from a licensed healthcare provider.";

const router = Router();
router.use(requireAuth);

const HCOL = 'households';

router.post('/ai/consult', async (req, res) => {
  let { memberId, symptoms, severity = 'mild', vitals, mode, override = false, uploadIds = [] } = (req.body || {}) as {
    memberId?: string; symptoms: string; severity?: 'mild'|'moderate'|'severe'; vitals?: Vitals; mode?: 'guided'|'clinician'; override?: boolean; uploadIds?: string[]
  };
  // Default mode from role if not provided
  if (!mode) {
    const roles: string[] = ((req as any).user?.roles) || [];
    mode = roles.includes('clinician') ? 'clinician' : 'guided';
  }
  if (!symptoms) return res.status(400).json({ error: 'symptoms_required' });
  // Quota check and record
  const sub = (req as any).user?.sub || 'default';
  const quota = await requireQuota(sub);
  if (!quota.ok) return res.status(429).json({ error: 'quota_exceeded', plan: quota.rec.plan, remaining: 0 });
  await recordUsage(sub);

  // Optional age-based logic if member provided
  let member: Member | undefined;
  let ageMonths: number | undefined;
  if (memberId) {
    const sub = (req as any).user?.sub || 'default';
    const householdId = `household-${sub}`;
    const household = (await readEncrypted<{ members: Member[] }>(HCOL, householdId)) ?? { members: [] };
    member = household.members.find((m) => m.id === memberId);
    if (!member) return res.status(404).json({ error: 'member_not_found' });
    ageMonths = Math.floor((Date.now() - Date.parse(member.dob)) / (1000 * 60 * 60 * 24 * 30.44));
  }

  const redFlagHit = detectRedFlag({ symptomsText: String(symptoms), vitals, ageMonths });
  const disposition = chooseDisposition(redFlagHit, severity);

  // Do NOT stop at red flags; still provide structured guidance, but keep emergency disposition

  // Call LLM for structured reasoning
  const llm = await consultWithLLM({ mode, member: member ? { id: member.id, name: member.name, dob: member.dob, sex: member.sex } : null, symptoms, severity, vitals });

  // Clinical calculators (clinician mode)
  let calculators: any[] = [];
  if (mode === 'clinician') {
    const { computeCalculators } = await import('./calculators.js');
    calculators = computeCalculators({ ageYears: member ? Math.floor((Date.now() - Date.parse(member.dob)) / (1000 * 60 * 60 * 24 * 365.25)) : undefined, vitals, symptomsText: String(symptoms) });
  }

  // Citations for top differentials
  const citations = (await import('./guidelines.js')).citationsFor(llm.differentials.map(d => d.condition).slice(0, 3));
  const codes = (await import('./coding.js')).codeDifferentials(llm.differentials);

  // Multimodal analysis if attachments provided
  const attachments: { note: string }[] = [];
  if (Array.isArray(uploadIds) && uploadIds.length > 0) {
    const buffers: Buffer[] = [];
    for (const upId of uploadIds.slice(0, 3)) {
      const meta = await (await import('./storage.js')).readEncrypted<any>('uploads', upId + '.meta');
      if (meta && /^image\//.test(meta.mime)) {
        const buf = await readEncryptedFile('uploads', upId);
        if (buf) buffers.push(buf);
      } else if (meta) {
        attachments.push({ note: `Unsupported file type for vision: ${meta.mime}. Please upload image files (JPG/PNG). DICOM not supported in-browser.` });
      }
    }
    if (buffers.length) {
      const { area, lighting, promptNote, visionDomain } = (req.body || {}) as any;
      let pn = promptNote as string | undefined;
      if (visionDomain === 'radiology') {
        const radHint = 'Interpret as radiology image (e.g., X-ray). Comment on fracture/dislocation, consolidation/effusion, device lines. Include differential and highlight any critical findings.';
        pn = pn ? `${pn} ${radHint}` : radHint;
      }
      const vision = await analyzeImages(buffers, { area, lighting, promptNote: pn });
      if (vision.notes?.length) attachments.push(...vision.notes.map((t) => ({ note: t })));
      if (vision.differentials?.length) {
        // merge top image differentials in
        llm.differentials = [...vision.differentials.slice(0, 3), ...llm.differentials].slice(0, 8);
      }
    }
  }

  // Personalization: risk modifiers from member profile
  const riskModifiers: string[] = [];
  if (member) {
    const name = (member as any).name || '';
    const profile = member as any;
    // Example modifiers
    if ((profile.chronic_conditions || []).some((c: string)=>/diabetes|dm/i.test(c))) riskModifiers.push('Diabetes increases risk for infections and cardiac events');
    if ((profile.chronic_conditions || []).some((c: string)=>/hypertension|htn/i.test(c))) riskModifiers.push('Hypertension is a cardiovascular risk factor');
    if ((profile.lifestyle?.tobacco||'').toLowerCase().includes('smok')) riskModifiers.push('Smoking increases respiratory and vascular risk');
    if ((profile.family_history || []).some((c: string)=>/cad|heart|stroke|cancer/i.test(c))) riskModifiers.push('Family history suggests increased baseline risk');
  }

  // Longitudinal priors: similar past consults (token overlap)
  const consultsId = `consults-${(req as any).user?.sub || 'default'}`;
  const past = (await readEncrypted<{ items: any[] }>('consultations', consultsId))?.items || [];
  function jaccard(a: string, b: string) {
    const at = new Set(String(a).toLowerCase().split(/\W+/).filter(Boolean));
    const bt = new Set(String(b).toLowerCase().split(/\W+/).filter(Boolean));
    const inter = new Set([...at].filter(x=>bt.has(x))).size;
    const union = new Set([...at, ...bt]).size;
    return union? inter/union : 0;
  }
  const similar = past
    .map(c => ({ id: c.id, score: jaccard(c.symptoms, symptoms) }))
    .filter(x => x.score > 0)
    .sort((a,b)=>b.score-a.score)
    .slice(0,3);

  // Dynamic escalation: if answers indicate higher risk, append stronger advice
  const extraRisk = /worsen|severe|faint|blood|bloody|vomit|fever|cannot|unable/i.test(symptoms);
  if (extraRisk) {
    const extra = 'Seek urgent care if symptoms worsen, new bleeding, fainting, high fever, or uncontrolled vomiting occur';
    if (!llm.plan.seeDoctorIf.includes(extra)) llm.plan.seeDoctorIf.push(extra);
  }

  // Pediatric/senior safety gating: add caution and tighten disposition for moderate severity
  let ageYears: number | undefined = member ? Math.floor((Date.now() - Date.parse(member.dob)) / (1000 * 60 * 60 * 24 * 365.25)) : undefined;
  if (ageYears !== undefined && (ageYears < 5 || ageYears >= 75)) {
    const caution = ageYears < 5 ? 'Young children can worsen quickly; seek care sooner if not improving within 24 hours' : 'Seniors may have atypical presentations; seek care sooner if not improving within 24 hours';
    if (!llm.plan.seeDoctorIf.includes(caution)) llm.plan.seeDoctorIf.push(caution);
    if (disposition === 'self_care' && severity === 'moderate') {
      // upgrade to GP appointment for safety in vulnerable ages
      (disposition as any) = 'gp_appointment';
    }
  }

  // Deduplicate plan arrays
  const dedup = (arr?: string[]) => Array.from(new Set((arr||[]).map(s => String(s))));
  llm.plan.selfCare = dedup(llm.plan.selfCare);
  llm.plan.otc = dedup(llm.plan.otc);
  llm.plan.seeDoctorIf = dedup(llm.plan.seeDoctorIf);

  const payload = { disclaimer: DISCLAIMER, redFlagHit, disposition, differentials: llm.differentials, plan: llm.plan, attachments, questions: llm.questions, calculators, citations, codes, explain: { riskModifiers, similar } } as any;

  // Optional persistence
  if (req.body?.persist) {
    const sub = (req as any).user?.sub || 'default';
    const consultsId = `consults-${sub}`;
    const existing = (await readEncrypted<{ items: any[] }>('consultations', consultsId)) ?? { items: [] };
    if (req.body.consultId) {
      const idx = existing.items.findIndex((x) => x.id === req.body.consultId);
      if (idx >= 0) {
        existing.items[idx].aiResult = { differentials: llm.differentials, plan: llm.plan, attachments };
      }
    } else if (member) {
      const entry = {
        id: (await import('crypto')).randomUUID(),
        memberId: member.id,
        symptoms: String(symptoms),
        onset: String(''),
        duration: String(''),
        severity: (severity ?? 'mild'),
        vitals,
        redFlagHit,
        disposition,
        createdAt: new Date().toISOString(),
        aiResult: { differentials: llm.differentials, plan: llm.plan, attachments },
      };
      existing.items.unshift(entry);
    }
    await (await import('./storage.js')).writeEncrypted('consultations', consultsId, existing);
  }

  return res.json(payload);  
});

router.post('/ai/qa', async (req, res) => {
  let { question, mode, severity = 'mild', vitals } = (req.body || {}) as { question?: string; mode?: 'guided'|'clinician'; severity?: 'mild'|'moderate'|'severe'; vitals?: Vitals };
  if (!mode) {
    const roles: string[] = ((req as any).user?.roles) || [];
    mode = roles.includes('clinician') ? 'clinician' : 'guided';
  }
  if (!question) return res.status(400).json({ error: 'question_required' });
  // Quota check and record
  const sub = (req as any).user?.sub || 'default';
  const quota = await requireQuota(sub);
  if (!quota.ok) return res.status(429).json({ error: 'quota_exceeded', plan: quota.rec.plan, remaining: 0 });
  await recordUsage(sub);
  const redFlagHit = detectRedFlag({ symptomsText: String(question), vitals });
  const disposition = chooseDisposition(redFlagHit, severity);
  const llm = await consultWithLLM({ mode, member: null, symptoms: question, severity, vitals });
  const citations = (await import('./guidelines.js')).citationsFor(llm.differentials.map(d => d.condition).slice(0, 3));
  const payload = { disclaimer: DISCLAIMER, redFlagHit, disposition, differentials: llm.differentials, plan: llm.plan, questions: llm.questions, citations };
  return res.json(payload);
});

router.post('/ai/explain', async (req, res) => {
  const { question, mode = 'clinician', k = 3 } = req.body || {};
  if (!question) return res.status(400).json({ error: 'question_required' });
  const { ragSearch } = await import('./rag.js');
  const hits = await ragSearch(String(question), k);
  // If LLM available, synthesize an explanation from hits
  let explanation: string | undefined;
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey && hits.length) {
    const content = hits.map(h => `Source: ${h.title}\n${h.text}`).join('\n---\n');
    const messages = [
      { role: 'system', content: 'You are a clinical assistant. Summarize carefully and cite sources by title inline (e.g., [NICE]). Use clinician tone if mode=clinician else lay tone.' },
      { role: 'user', content: `Mode: ${mode}\nQuestion: ${question}\nEvidence:\n${content}\nReturn plain text under 10 sentences with inline citations (e.g., [NICE], [CDC]).` }
    ];
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages, temperature: 0.2 })
      });
      const data: any = await resp.json();
      explanation = data.choices?.[0]?.message?.content;
    } catch {}
  }
  return res.json({ hits, explanation });
});

// Dedicated dermatology vision endpoint
router.post('/ai/vision/derm', async (req, res) => {
  const { uploadIds = [], area, lighting, promptNote } = (req.body || {}) as { uploadIds?: string[]; area?: string; lighting?: string; promptNote?: string };
  if (!Array.isArray(uploadIds) || uploadIds.length === 0) return res.status(400).json({ error: 'uploadIds_required' });
  const buffers: Buffer[] = [];
  for (const id of uploadIds.slice(0, 3)) {
    const meta = await (await import('./storage.js')).readEncrypted<any>('uploads', id + '.meta');
    if (meta && /^image\//.test(meta.mime)) {
      const buf = await readEncryptedFile('uploads', id);
      if (buf) buffers.push(buf);
    }
  }
  if (buffers.length === 0) return res.status(400).json({ error: 'no_media_found' });
  const vision = await analyzeImages(buffers, { area, lighting, promptNote });
  return res.json({ disclaimer: DISCLAIMER, notes: vision.notes || [], differentials: vision.differentials || [] });
});

// Imaging (radiology) vision endpoint
router.post('/ai/vision/radiology', async (req, res) => {
  const { uploadIds = [], promptNote } = (req.body || {}) as { uploadIds?: string[]; promptNote?: string };
  if (!Array.isArray(uploadIds) || uploadIds.length === 0) return res.status(400).json({ error: 'uploadIds_required' });
  const buffers: Buffer[] = [];
  for (const id of uploadIds.slice(0, 3)) {
    const meta = await (await import('./storage.js')).readEncrypted<any>('uploads', id + '.meta');
    if (meta && /^image\//.test(meta.mime)) {
      const buf = await readEncryptedFile('uploads', id);
      if (buf) buffers.push(buf);
    }
  }
  if (buffers.length === 0) return res.status(400).json({ error: 'no_media_found' });
  const radHint = 'Interpret as radiology image (e.g., X-ray). Comment on fracture/dislocation, consolidation/effusion, device lines. Include differential and highlight any critical findings.';
  const vision = await analyzeImages(buffers, { promptNote: promptNote ? `${promptNote} ${radHint}` : radHint });
  return res.json({ disclaimer: DISCLAIMER, notes: vision.notes || [], differentials: vision.differentials || [] });
});

// Cough classifier (prototype) — transcribe and classify by keywords
router.post('/ai/audio/cough', async (req, res) => {
  const { uploadId, uploadIds } = (req.body || {}) as { uploadId?: string; uploadIds?: string[] };
  const id = uploadId || (Array.isArray(uploadIds) ? uploadIds[0] : undefined);
  if (!id) return res.status(400).json({ error: 'uploadId_required' });
  const buf = await readEncryptedFile('uploads', id);
  if (!buf) return res.status(404).json({ error: 'media_not_found' });
  const audio = await analyzeAudio(buf);
  const t = (audio.transcript || '').toLowerCase();
  let classification = 'unspecified';
  if (/bark|seal/.test(t)) classification = 'croup-like (barking)';
  else if (/whoop/.test(t)) classification = 'paroxysmal/whooping (consider pertussis)';
  else if (/phlegm|sputum|mucus|productive/.test(t)) classification = 'productive/wet cough';
  else if (/dry/.test(t)) classification = 'dry cough';
  else if (/wheeze/.test(t)) classification = 'wheeze-associated cough';
  const notes = [...(audio.notes || [])];
  if (classification !== 'unspecified') notes.push(`Classifier: ${classification}`);
  return res.json({ disclaimer: DISCLAIMER, transcript: audio.transcript, classification, notes });
});

export default router;
