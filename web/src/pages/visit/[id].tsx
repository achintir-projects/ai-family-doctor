import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api, API_URL } from '../../lib/api';

export default function VisitDetailsPage() {
  const router = useRouter();
  const { id } = router.query;
  const [visit, setVisit] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    (async () => {
      try {
        setLoading(true);
        const v = await api(`/api/consultations/${id}`);
        setVisit(v);
      } catch (e:any) {
        setError('Failed to load visit');
      } finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <div className="card">Loading…</div>;
  if (error) return <div className="card">{error}</div>;
  if (!visit) return <div className="card">Not found</div>;

  const ai = visit.aiResult || {};

  return (
    <div>
      <h1>Visit details</h1>
      <div className="card">
        <div><strong>Date:</strong> {new Date(visit.createdAt).toLocaleString()}</div>
        <div><strong>Member:</strong> {visit.memberId}</div>
        <div><strong>Symptoms:</strong> {visit.symptoms}</div>
        <div><strong>Severity:</strong> {visit.severity}</div>
        {visit.vitals ? (
          <div><strong>Vitals:</strong> T={visit.vitals.temperatureC ?? '-'}°C, BP={visit.vitals.systolicBP ?? '-'}/{visit.vitals.diastolicBP ?? '-'}, O2={visit.vitals.o2Sat ?? '-'}%</div>
        ) : null}
        <div><strong>Disposition:</strong> {visit.disposition || '-'}</div>
        {visit.redFlagHit ? <div><strong>Red flag:</strong> {visit.redFlagHit}</div> : null}
        <div className="small" style={{ marginTop: 8 }}>
          <a href={`${API_URL}/api/consultations/${visit.id}/pdf`} target="_blank" rel="noreferrer">PDF</a>
          {' '}·{' '}
          <a href={`${API_URL}/api/consultations/${visit.id}/fhir`} target="_blank" rel="noreferrer">FHIR</a>
        </div>
      </div>

      {ai.differentials?.length ? (
        <div className="card">
          <h2>Differentials</h2>
          <ul className="list">
            {ai.differentials.map((d:any, i:number) => (
              <li key={i}>{d.condition} — {d.likelihood}: {d.rationale}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {ai.codes?.length ? (
        <div className="card">
          <h2>Codes</h2>
          <ul className="list">
            {ai.codes.map((c:any, i:number) => (
              <li key={i}><strong>ICD-10:</strong> <strong>{c.icd10 || '-'}</strong> — <strong>SNOMED:</strong> <strong>{c.snomed || '-'}</strong> ({c.condition})</li>
            ))}
          </ul>
        </div>
      ) : null}

      {ai.plan ? (
        <div className="card">
          <h2>Plan</h2>
          <div><em>Self-care</em>
            <ul>{(ai.plan.selfCare||[]).map((s:string, i:number)=>(<li key={i}>{s}</li>))}</ul>
          </div>
          <div><em>OTC</em>
            <ul>{(ai.plan.otc||[]).map((s:string, i:number)=>(<li key={i}>{s}</li>))}</ul>
          </div>
          <div><em>See a doctor if…</em>
            <ul>{(ai.plan.seeDoctorIf||[]).map((s:string, i:number)=>(<li key={i}>{s}</li>))}</ul>
          </div>
          {ai.plan.clinician ? (
            <div>
              <em>Clinician</em>
              <div>Suggested labs: {(ai.plan.clinician.suggestedLabs||[]).join(', ') || '-'}</div>
              <div>Consider referrals: {(ai.plan.clinician.considerReferrals||[]).join(', ') || '-'}</div>
            </div>
          ) : null}
        </div>
      ) : null}

      {ai.calculators?.length ? (
        <div className="card">
          <h2>Clinical calculators</h2>
          <ul>
            {ai.calculators.map((c:any, i:number)=>(<li key={i}><em>{c.name}</em>: score {c.score} — {c.risk}; {c.notes?.join('; ')}</li>))}
          </ul>
        </div>
      ) : null}

      {ai.citations?.length ? (
        <div className="card">
          <h2>Guideline citations</h2>
          <ul>
            {ai.citations.map((c:any,i:number)=>(<li key={i}><a href={c.url} target="_blank" rel="noreferrer">{c.source}: {c.title}</a></li>))}
          </ul>
        </div>
      ) : null}

      {ai.attachments?.length ? (
        <div className="card">
          <h2>Attachments</h2>
          <ul>
            {ai.attachments.map((a:any,i:number)=>(<li key={i}>{a.note}</li>))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
