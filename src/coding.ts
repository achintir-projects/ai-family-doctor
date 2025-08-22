export type CodeSystem = 'ICD-10-CM' | 'SNOMED-CT';

const MAP: Record<string, { icd10?: string; snomed?: string }> = {
  'Cardiac ischemia': { icd10: 'I24.9', snomed: '22298006' },
  'Musculoskeletal pain': { icd10: 'M79.1', snomed: '279039007' },
  'Viral URI': { icd10: 'J06.9', snomed: '281794004' },
  'Pneumonia': { icd10: 'J18.9', snomed: '233604007' },
  'Gastroenteritis': { icd10: 'K52.9', snomed: '25374005' },
  'Appendicitis': { icd10: 'K37', snomed: '74400008' },
  'Peptic ulcer disease': { icd10: 'K27.9', snomed: '13200003' },
  'GERD': { icd10: 'K21.9', snomed: '235595009' },
  'Asthma exacerbation': { icd10: 'J45.901', snomed: '195967001' },
  'Anaphylaxis': { icd10: 'T78.2XXA', snomed: '39579001' },
  'Stroke': { icd10: 'I63.9', snomed: '230690007' },
  'Chest wall pain': { icd10: 'R07.89', snomed: '102587001' }
};

export function codeDifferentials(diffs: { condition: string }[]) {
  return diffs.map((d) => ({
    condition: d.condition,
    icd10: MAP[d.condition]?.icd10 ?? null,
    snomed: MAP[d.condition]?.snomed ?? null,
  }));
}
