type Citation = { source: string; title: string; url: string };

const MAP: Record<string, Citation[]> = {
  'Testicular torsion': [
    { source: 'NICE', title: 'Acute scrotal pain', url: 'https://cks.nice.org.uk/topics/scrotal-pain-acute/' }
  ],
  'Epididymitis/orchitis': [
    { source: 'CDC', title: 'Epididymitis Treatment Guidelines', url: 'https://www.cdc.gov/std/treatment-guidelines/epididymitis.htm' }
  ],
  'Viral upper respiratory infection': [
    { source: 'CDC', title: 'Common Cold', url: 'https://www.cdc.gov/antibiotic-use/community/for-patients/common-illnesses/colds.html' }
  ],
  'Cardiac ischemia': [
    { source: 'NICE', title: 'Chest pain of recent onset', url: 'https://www.nice.org.uk/guidance/cg95' }
  ],
  'Gastroenteritis': [
    { source: 'WHO', title: 'Diarrhoeal disease', url: 'https://www.who.int/news-room/fact-sheets/detail/diarrhoeal-disease' }
  ]
};

export function citationsFor(conditions: string[]): Citation[] {
  const set: Citation[] = [];
  for (const c of conditions) {
    if (MAP[c]) set.push(...MAP[c]);
  }
  // de-dup by url
  const seen = new Set<string>();
  return set.filter(c => { if (seen.has(c.url)) return false; seen.add(c.url); return true; });
}
