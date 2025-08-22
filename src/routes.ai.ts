import { Router } from 'express';
import { requireAuth } from './rbac.js';
import { readEncrypted, readEncryptedFile } from './storage.js';
import { Member } from './schema.js';
import { chooseDisposition, detectRedFlag, Vitals } from './redflags.js';
import { consultWithLLM, analyzeImages, analyzeAudio } from './llm.js';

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
      const buf = await readEncryptedFile('uploads', upId);
      if (buf) buffers.push(buf);
    }
    if (buffers.length) {
      const vision = await analyzeImages(buffers);
      if (vision.notes?.length) attachments.push(...vision.notes.map((t) => ({ note: t })));
      if (vision.differentials?.length) {
        // merge top image differentials in
        llm.differentials = [...vision.differentials.slice(0, 3), ...llm.differentials].slice(0, 8);
      }
    }
  }

  const payload = { disclaimer: DISCLAIMER, redFlagHit, disposition, differentials: llm.differentials, plan: llm.plan, attachments, questions: llm.questions, calculators, citations, codes } as any;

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

export default router;
