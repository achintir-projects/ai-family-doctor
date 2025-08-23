import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { api, API_URL } from '../../lib/api';

export default function MemberDetailsPage() {
  const router = useRouter();
  const { id } = router.query;
  const [member, setMember] = useState<any>(null);
  const [consults, setConsults] = useState<any[]>([]);

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    (async () => {
      try {
        const members = await api('/api/members');
        setMember(members.find((m:any)=>m.id===id) || null);
      } catch {}
      try {
        const list = await api(`/api/consultations?memberId=${encodeURIComponent(id)}`);
        setConsults(list);
      } catch {}
    })();
  }, [id]);

  return (
    <div>
      <h1>Member details</h1>
      {member ? (
        <div className="card">
          <div><strong>Name:</strong> {member.name}</div>
          <div><strong>DOB:</strong> {member.dob}</div>
          <div><strong>Sex:</strong> {member.sex}</div>
        </div>
      ) : (<div className="card">Loading…</div>)}
      <div className="card">
        <h2>History</h2>
        {consults.length === 0 ? (
          <div className="small">No consultations yet.</div>
        ) : (
          <ul className="list">
            {consults.map((c:any)=> (
              <li key={c.id}>
                <div><strong>{new Date(c.createdAt).toLocaleString()}</strong> — {c.symptoms} — disposition: {c.disposition || '-'}</div>
                {c.redFlagHit ? <div className="small">Red flag: {c.redFlagHit}</div> : null}
                <div className="small">
                  <a href={`${API_URL}/api/consultations/${c.id}/pdf`} target="_blank" rel="noreferrer">PDF</a>
                  {' '}·{' '}
                  <a href={`${API_URL}/api/consultations/${c.id}/fhir`} target="_blank" rel="noreferrer">FHIR</a>
                </div>
                {c.aiResult?.differentials?.length ? (
                  <div style={{ marginTop: 6 }}>
                    <em>AI differentials</em>
                    <ul className="list">
                      {c.aiResult.differentials.slice(0,5).map((d:any, i:number) => (
                        <li key={i}>{d.condition} — {d.likelihood}: {d.rationale}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
