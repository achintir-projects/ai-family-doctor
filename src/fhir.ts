import type { Consultation } from './routes.consultations.js';
import type { Member } from './schema.js';

export function consultationToFHIR(member: Member | undefined, consult: Consultation) {
  const patient: any = {
    resourceType: 'Patient',
    id: member?.id || 'unknown',
    name: member ? [{ text: member.name }] : undefined,
    birthDate: member?.dob,
    gender: member?.sex,
  };

  const obs: any[] = [];
  if (consult.vitals?.temperatureC !== undefined) {
    obs.push({ resourceType: 'Observation', id: 'temp', code: { text: 'Body temperature' }, valueQuantity: { value: consult.vitals.temperatureC, unit: '°C' } });
  }
  if (consult.vitals?.systolicBP !== undefined && consult.vitals?.diastolicBP !== undefined) {
    obs.push({ resourceType: 'Observation', id: 'bp', code: { text: 'Blood pressure' }, component: [
      { code: { text: 'Systolic' }, valueQuantity: { value: consult.vitals.systolicBP, unit: 'mmHg' } },
      { code: { text: 'Diastolic' }, valueQuantity: { value: consult.vitals.diastolicBP, unit: 'mmHg' } },
    ]});
  }
  if (consult.vitals?.o2Sat !== undefined) {
    obs.push({ resourceType: 'Observation', id: 'o2', code: { text: 'Oxygen saturation' }, valueQuantity: { value: consult.vitals.o2Sat, unit: '%' } });
  }

  const conditions = (consult.aiResult?.differentials || []).slice(0, 3).map((d, idx) => ({
    resourceType: 'Condition', id: `cond-${idx+1}`, code: { text: d.condition }, severity: { text: d.likelihood }, note: [{ text: d.rationale }]
  }));

  const serviceRequests: any[] = [];
  if (consult.orders?.labs?.length) {
  for (const [i, lab] of (consult.orders.labs.entries())) {
  const st = consult.orders?.status?.[lab] === 'consider' ? { intent: 'proposal', status: 'draft' } : { intent: 'order', status: 'active' };
    const note = consult.orders?.reasons?.['labs'] ? [{ text: consult.orders.reasons['labs'] }] : undefined;
      serviceRequests.push({ resourceType: 'ServiceRequest', id: `lab-${i+1}`, code: { text: lab }, ...st, note });
    }
  }
  if (consult.orders?.imaging?.length) {
  for (const [i, img] of (consult.orders.imaging.entries())) {
      const st = consult.orders?.status?.[img] === 'consider' ? { intent: 'proposal', status: 'draft' } : { intent: 'order', status: 'active' };
       const note = consult.orders?.reasons?.['imaging'] ? [{ text: consult.orders.reasons['imaging'] }] : undefined;
      serviceRequests.push({ resourceType: 'ServiceRequest', id: `img-${i+1}`, code: { text: img }, ...st, note });
  }
  }
  
  const composition: any = {
  resourceType: 'Composition',
  status: 'final',
  type: { text: 'Consultation Summary' },
  date: consult.createdAt,
    title: 'AI Family Doctor Consultation',
    section: [
      { title: 'Symptoms', text: { status: 'generated', div: `<div>${consult.symptoms}</div>` } },
      ...(consult.clinicianNote?.content ? [
        { title: 'HPI', text: { status: 'generated', div: `<div>${consult.clinicianNote.content.hpi || ''}</div>` } },
        { title: 'ROS', text: { status: 'generated', div: `<div>${consult.clinicianNote.content.ros || ''}</div>` } },
        { title: 'Physical Exam', text: { status: 'generated', div: `<div>${consult.clinicianNote.content.pe || ''}</div>` } },
        { title: 'Plan', text: { status: 'generated', div: `<div>${consult.clinicianNote.content.plan || ''}</div>` } },
      ] : [])
    ],
  };

  return {
    resourceType: 'Bundle',
    type: 'collection',
    entry: [
      { resource: patient },
      ...obs.map((r) => ({ resource: r })),
      ...conditions.map((r) => ({ resource: r })),
      ...serviceRequests.map((r) => ({ resource: r })),
      { resource: composition },
    ],
  };
}
