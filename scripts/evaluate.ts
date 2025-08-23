import { consultWithLLM } from '../src/llm.js';
import { detectRedFlag, chooseDisposition, Vitals } from '../src/redflags.js';
import { computeCalculators } from '../src/calculators.js';

// Simple evaluation runner for heuristic/LLM output
// Run with: npm run evaluate

type Case = {
  name: string;
  symptoms: string;
  severity: 'mild'|'moderate'|'severe';
  ageYears?: number;
  vitals?: Vitals;
};

const cases: Case[] = [
  { name: 'Chest pain moderate', symptoms: 'chest pain with sweating and nausea', severity: 'moderate', ageYears: 54, vitals: { o2Sat: 97, systolicBP: 138, diastolicBP: 82 } },
  { name: 'Acute cough child', symptoms: 'barking cough, low-grade fever', severity: 'mild', ageYears: 3, vitals: { temperatureC: 37.9 } },
  { name: 'Testicular pain', symptoms: 'sudden severe left testicular pain with nausea', severity: 'severe', ageYears: 17 },
  { name: 'SOB hemoptysis', symptoms: 'shortness of breath and hemoptysis', severity: 'moderate', ageYears: 44, vitals: { o2Sat: 93 } },
];

async function run() {
  const results: any[] = [];
  for (const c of cases) {
    const red = detectRedFlag({ symptomsText: c.symptoms, vitals: c.vitals, ageMonths: c.ageYears !== undefined ? Math.floor(c.ageYears * 12) : undefined });
    const disp = chooseDisposition(red, c.severity);
    const llm = await consultWithLLM({ mode: 'clinician', member: c.ageYears !== undefined ? { id: 'm', name: 'M', dob: new Date(Date.now() - (c.ageYears*365.25*24*3600*1000)).toISOString(), sex: 'unknown' } : null, symptoms: c.symptoms, severity: c.severity, vitals: c.vitals });
    const calcs = computeCalculators({ ageYears: c.ageYears, vitals: c.vitals, symptomsText: c.symptoms });
    results.push({ case: c.name, redFlag: red, disposition: disp, topDifferentials: llm.differentials.slice(0,3), planSeeDoctorIf: llm.plan.seeDoctorIf.slice(0,3), calculators: calcs });
  }
  const metrics = {
    total: results.length,
    emergencies: results.filter(r => r.disposition === 'emergency').length,
    urgentCare: results.filter(r => r.disposition === 'urgent_care').length,
  };

  // Threshold checks
  const thresholds = { minEmergencies: 1 };
  const pass = metrics.emergencies >= thresholds.minEmergencies;

  // CSV export to dist/evaluate.csv
  const rows = [
    ['case','redFlag','disposition','top1','top2','top3'].join(',')
  ];
  for (const r of results) {
    const tops = (r.topDifferentials || []).map((d:any)=>d.condition);
    const line = [r.case, r.redFlag||'', r.disposition, tops[0]||'', tops[1]||'', tops[2]||'']
      .map((v:string)=>`"${String(v).replace(/"/g,'""')}"`).join(',');
    rows.push(line);
  }
  const csv = rows.join('\n');
  const fs = await import('fs');
  await fs.promises.mkdir('dist', { recursive: true });
  await fs.promises.writeFile('dist/evaluate.csv', csv, 'utf8');

  console.log(JSON.stringify({ metrics, thresholds, pass, csvPath: 'dist/evaluate.csv', results }, null, 2));
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
