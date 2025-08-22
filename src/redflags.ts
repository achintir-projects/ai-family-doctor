export type Vitals = { temperatureC?: number; systolicBP?: number; diastolicBP?: number; o2Sat?: number };

export function detectRedFlag(input: { symptomsText: string; vitals?: Vitals; ageMonths?: number }): string | null {
  const t = (input.symptomsText || '').toLowerCase();

  if (t.includes('chest pain') || t.includes('pressure in chest')) return 'CHEST_PAIN';
  if (t.includes('shortness of breath') || t.includes('trouble breathing')) return 'BREATHING_DIFF';
  if (t.includes('swelling') && t.includes('tongue')) return 'ANAPHYLAXIS';
  if (t.includes('facial droop') || t.includes('slurred speech') || t.includes('stroke')) return 'STROKE_SIGNS';
  if (t.includes('heavy bleeding') || t.includes('uncontrolled bleeding')) return 'BLEEDING';

  // Testicular torsion red flags: sudden severe unilateral testicular pain, high-riding testicle, nausea/vomiting
  const mentionsTesticle = t.includes('testicle') || t.includes('testicular') || t.includes('scrot') || t.includes('groin');
  const suddenSevere = (t.includes('sudden') || t.includes('suddenly')) && (t.includes('severe') || t.includes('worst'));
  const nvm = t.includes('nausea') || t.includes('vomit');
  if (mentionsTesticle && (suddenSevere || nvm)) return 'TESTICULAR_TORSION_SUSPECT';

  const temp = input.vitals?.temperatureC ?? undefined;
  if (typeof temp === 'number' && input.ageMonths !== undefined && input.ageMonths < 3 && temp >= 38.0) return 'INFANT_FEVER';

  if (t.includes('severe abdominal') || (t.includes('abdominal') && t.includes('rigid'))) return 'SEVERE_ABD';

  return null;
}

export function chooseDisposition(redFlag: string | null, severity: 'mild' | 'moderate' | 'severe') {
  if (
    redFlag === 'CHEST_PAIN' ||
    redFlag === 'BREATHING_DIFF' ||
    redFlag === 'ANAPHYLAXIS' ||
    redFlag === 'STROKE_SIGNS' ||
    redFlag === 'TESTICULAR_TORSION_SUSPECT'
  ) return 'emergency' as const;
  if (redFlag) return 'urgent_care' as const;
  return severity === 'severe' ? ('gp_appointment' as const) : ('self_care' as const);
}
