export type Likelihood = 'Low'|'Medium'|'High';
export type Range = { min: number; mid: number; max: number };

// Scenario-based calibration for Low/Medium/High bands
// Values are indicative; tune with evaluation feedback.
const DEFAULT: Record<Likelihood, Range> = {
  Low: { min: 10, mid: 20, max: 30 },
  Medium: { min: 40, mid: 50, max: 60 },
  High: { min: 70, mid: 80, max: 90 },
};

const SCENARIOS: { match: RegExp; bands: Record<Likelihood, Range> }[] = [
  {
    match: /(chest\s*pain|pressure\s*in\s*chest|heart|ischemia|angina)/i,
    bands: {
      Low: { min: 5, mid: 15, max: 25 },
      Medium: { min: 30, mid: 45, max: 60 },
      High: { min: 65, mid: 80, max: 95 },
    },
  },
  {
    match: /(sore\s*throat|tonsil|pharyng)/i,
    bands: {
      Low: { min: 10, mid: 20, max: 30 },
      Medium: { min: 35, mid: 50, max: 65 },
      High: { min: 70, mid: 85, max: 95 },
    },
  },
  {
    match: /(testicle|testicular|scrot|groin)/i,
    bands: {
      Low: { min: 10, mid: 20, max: 35 },
      Medium: { min: 40, mid: 55, max: 70 },
      High: { min: 75, mid: 85, max: 95 },
    },
  },
];

export function getCalibration(symptomsText: string, label: Likelihood): Range {
  const s = SCENARIOS.find(s => s.match.test(symptomsText));
  if (s) return s.bands[label];
  return DEFAULT[label];
}
