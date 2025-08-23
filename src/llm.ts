import fs from 'fs';
import path from 'path';

export type LLMInput = {
  mode: 'guided' | 'clinician';
  member?: { id: string; name: string; dob: string; sex: string } | null;
  symptoms: string;
  severity: 'mild' | 'moderate' | 'severe';
  vitals?: { temperatureC?: number; systolicBP?: number; diastolicBP?: number; o2Sat?: number };
};

export type LLMOutput = {
  differentials: { condition: string; likelihood: 'Low' | 'Medium' | 'High'; rationale: string }[];
  plan: {
    selfCare: string[];
    otc: string[];
    seeDoctorIf: string[];
    clinician?: { suggestedLabs: string[]; considerReferrals: string[] };
  };
  questions?: string[];
};

export type VisionAnalysis = { notes: string[]; differentials?: { condition: string; likelihood: 'Low'|'Medium'|'High'; rationale: string }[] };
export type AudioAnalysis = { transcript?: string; notes: string[] };
export type VisionOptions = { area?: string; lighting?: string; promptNote?: string };

function readSystemPrompt(): string {
  const p = path.resolve('AI_Family_Doctor_System_Prompt.md');
  try {
    return fs.readFileSync(p, 'utf8');
  } catch {
    return 'AI Family Doctor system prompt.';
  }
}

function heuristicResponse(input: LLMInput): LLMOutput {
  const diffs: LLMOutput['differentials'] = [];
  const sx = input.symptoms.toLowerCase();
  const now = Date.now();
  let ageYears: number | undefined;
  try {
    if (input.member?.dob) ageYears = Math.floor((now - Date.parse(input.member.dob)) / (1000 * 60 * 60 * 24 * 365.25));
  } catch {}
  const push = (condition: string, likelihood: 'Low'|'Medium'|'High', rationale: string) => diffs.push({ condition, likelihood, rationale });

  if (sx.includes('chest')) {
    push('Cardiac ischemia', 'Medium', 'Chest pain warrants ruling out ACS, especially with risk factors.');
    push('Musculoskeletal chest wall pain', 'Low', 'Localized, reproducible pain suggests costochondritis.');
    push('GERD', 'Low', 'Burning retrosternal pain worse after meals may be reflux.');
  } else if (sx.includes('cough')) {
    push('Viral upper respiratory infection', 'Medium', 'Acute cough with mild systemic symptoms.');
    push('Asthma exacerbation', 'Low', 'Wheeze or nocturnal symptoms support asthma.');
    push('Pneumonia', 'Low', 'Fever, focal chest pain, hypoxia increase suspicion.');
  } else if (sx.includes('abdominal')) {
    push('Gastroenteritis', 'Medium', 'Crampy pain with diarrhea/vomiting.');
    push('Appendicitis', 'Low', 'RLQ pain, rebound, fever.');
    push('Peptic ulcer disease', 'Low', 'Epigastric burning, relation to meals.');
  } else if (sx.includes('testicle') || sx.includes('testicular') || sx.includes('scrot') || sx.includes('groin')) {
    const sudden = sx.includes('sudden') || sx.includes('suddenly');
    const severe = sx.includes('severe') || sx.includes('worst');
    const nvm = sx.includes('nausea') || sx.includes('vomit');
    if (sudden && severe) push('Testicular torsion', 'High', 'Sudden severe unilateral pain suggests torsion — emergency to preserve fertility.');
    else push('Testicular torsion', 'Low', 'Less typical, but torsion must be excluded if pain is acute.');
    push('Epididymitis/orchitis', 'Medium', 'Gradual onset, tenderness posterolateral to testis; dysuria or fever may occur.');
    push('Inguinal hernia', 'Low', 'Groin bulge/discomfort, worse with lifting/straining.');
    push('Varicocele', 'Low', 'Dull ache, “bag of worms” above testis, often left-sided.');
    if (ageYears && ageYears > 40) push('Testicular tumor', 'Low', 'Usually painless mass; persistent change warrants ultrasound.');
  } else {
    push('Non-specific', 'Low', 'Insufficient features to prioritize a specific condition.');
  }

  const guidedPlan = {
    selfCare: [
      'Rest, avoid heavy lifting; wear supportive underwear if scrotal discomfort',
      'Hydration, gentle activity as tolerated',
    ],
    otc: ['Acetaminophen as directed unless contraindicated; avoid NSAIDs if ulcer/bleeding risk'],
    seeDoctorIf: [
      'Pain worsens or persists >48–72h',
      'You develop fever, swelling, redness, vomiting, or the pain becomes severe/sudden',
    ],
  };

  const clinicianPlan = {
    selfCare: guidedPlan.selfCare,
    otc: guidedPlan.otc,
    seeDoctorIf: guidedPlan.seeDoctorIf,
    clinician: {
      suggestedLabs: (sx.includes('testicle') || sx.includes('testicular') || sx.includes('scrot'))
        ? ['Urgent scrotal Doppler ultrasound', 'UA/UCx if infection suspected', 'STI testing as indicated']
        : ['CBC', 'BMP as indicated'],
      considerReferrals: (sx.includes('testicle') || sx.includes('testicular') || sx.includes('scrot'))
        ? ['Urology (urgent if torsion suspected)']
        : ['Primary care follow-up'],
    }
  };

  const questions = [
    'Is the pain sudden or gradual, and one-sided or both?',
    'Any nausea, vomiting, fever, urinary symptoms (burning, frequency)?',
    'Any recent lifting, straining, or trauma?',
    'Do you feel a lump or notice swelling/redness?'
  ];

  return {
    differentials: diffs.slice(0, 5),
    plan: input.mode === 'clinician' ? clinicianPlan : guidedPlan,
    questions,
  };
}

// Calls OpenAI if OPENAI_API_KEY is present; else returns a rule-based fallback
export async function consultWithLLM(input: LLMInput): Promise<LLMOutput> {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.MEDICAL_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const systemPrompt = readSystemPrompt();
  const userContent = JSON.stringify(input);

  if (!apiKey) {
    return heuristicResponse(input);
  }

  // OpenAI call using native fetch (Node 18+)
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Return a strict JSON with keys: differentials (array of {condition, likelihood in [Low, Medium, High], rationale}), plan {selfCare[], otc[], seeDoctorIf[], clinician? {suggestedLabs[], considerReferrals[]}}, and questions[] for follow-ups if needed. Respond with ONLY pure JSON and no extra text. Input: ${userContent}` },
  ];
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature: 0.1, response_format: { type: 'json_object' } }),
  });
  if (!resp.ok) throw new Error(`LLM HTTP ${resp.status}`);
  const data: any = await resp.json();
  let text = data.choices?.[0]?.message?.content || '{}';
  try {
    // Last-resort JSON extraction if model ignored json mode
    if (text.trim()[0] !== '{') {
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start !== -1 && end !== -1 && end > start) {
        text = text.slice(start, end + 1);
      }
    }
    const parsed = JSON.parse(text);
    // Validate against schema
    const Ajv2020 = (await import('ajv/dist/2020.js')).default;
    const addFormats = (await import('ajv-formats')).default;
    const schema = (await import('./ai_response.schema.json', { assert: { type: 'json' } } as any)).default as any;
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    addFormats(ajv);
    const valid = ajv.validate(schema, parsed as any);
    if (!valid) {
      console.warn('LLM JSON failed schema validation', ajv.errors);
      return heuristicResponse(input);
    }
    const obj = parsed as any;
    const diffs = Array.isArray(obj.differentials) ? obj.differentials.slice(0, 8) : [];
    const plan = obj.plan ?? { selfCare: [], otc: [], seeDoctorIf: [] };
    const questions = Array.isArray(obj.questions) ? obj.questions.slice(0, 8) : undefined;
    return { differentials: diffs, plan, questions };
  } catch (e) {
    console.warn('LLM parse/validate error', e);
    return heuristicResponse(input);
  }
}

export async function analyzeImages(buffers: Buffer[], opts: VisionOptions = {}): Promise<VisionAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  if (!apiKey) return { notes: ['Vision analysis unavailable (no API key).'] };
  const images = buffers.slice(0, 3).map((buf) => `data:image/png;base64,${buf.toString('base64')}`);
  const focus = [`Analyze dermatologic findings.`,
    'Look for infection, inflammation, malignancy.',
    opts.area ? `Body area: ${opts.area}.` : '',
    opts.lighting ? `Lighting: ${opts.lighting}.` : '',
    opts.promptNote ? opts.promptNote : '',
    'Return a compact JSON with notes[] and optional differentials[].'
  ].filter(Boolean).join(' ');
  const content: any[] = [
    { type: 'text', text: focus }
  ];
  for (const url of images) content.push({ type: 'image_url', image_url: { url } });
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, messages: [{ role: 'user', content }], temperature: 0.1 }),
  });
  if (!resp.ok) return { notes: ['Vision analysis failed.'] };
  const data: any = await resp.json();
  const text = data.choices?.[0]?.message?.content || '{}';
  try {
    const parsed = JSON.parse(text);
    return { notes: parsed.notes || [], differentials: parsed.differentials || [] };
  } catch {
    return { notes: [text] };
  }
}

export async function analyzeAudio(buffer: Buffer): Promise<AudioAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return { notes: ['Audio analysis unavailable (no API key).'] };
  try {
    // Use Whisper for transcription
    const FormData = (await import('form-data')).default;
    const form = new FormData();
    form.append('file', buffer, { filename: 'audio.webm', contentType: 'audio/webm' });
    form.append('model', 'whisper-1');
    const resp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` } as any,
      body: form as any,
    });
    if (!resp.ok) return { notes: ['Transcription failed.'] };
    const data: any = await resp.json();
    const transcript: string | undefined = data.text;
    const notes = transcript ? [`Transcript: ${transcript}`] : ['No transcript'];
    return { transcript, notes };
  } catch {
    return { notes: ['Audio analysis error.'] };
  }
}
