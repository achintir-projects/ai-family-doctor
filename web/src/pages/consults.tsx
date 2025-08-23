import React, { useEffect, useState } from 'react';
import { api, API_URL } from '../lib/api';

export default function ConsultsPage() {
  const [consults, setConsults] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [memberId, setMemberId] = useState('');
  const [symptoms, setSymptoms] = useState('chest pain and sweating');
  const [severity, setSeverity] = useState('moderate');

  useEffect(() => { list(); membersList(); }, []);

  async function list() {
    try { setConsults(await api('/api/consultations')); } catch {}
  }
  async function membersList() {
    try { const j = await api('/api/members'); setMembers(j); setMemberId(j[0]?.id || ''); } catch {}
  }

  async function create() {
    try {
      await api('/api/consultations', { method: 'POST', body: JSON.stringify({ memberId, symptoms, severity }) });
      await list();
    } catch { alert('Create failed'); }
  }

  const [newLabs, setNewLabs] = useState('');
  const [newImaging, setNewImaging] = useState('');

  return (
    <div>
      <h1>My Visits</h1>
      <p><a href="/household">Family</a> · <a href="/ai-consult">Ask a doctor (AI)</a></p>
      <div>
        <select value={memberId} onChange={e=>setMemberId(e.target.value)}>
          {members.map((m:any) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input value={symptoms} onChange={e=>setSymptoms(e.target.value)} />
        <select value={severity} onChange={e=>setSeverity(e.target.value)}>
          <option value="mild">mild</option>
          <option value="moderate">moderate</option>
          <option value="severe">severe</option>
        </select>
        <button onClick={create}>Create</button>
      </div>
      <ul>
        {consults.map((c:any) => (
        <li key={c.id} style={{ marginBottom: 12 }}>
        <div>
        {c.createdAt} — {c.symptoms} — disposition: {c.disposition || '-'}
        {' '}<a href={`${API_URL}/api/consultations/${c.id}/pdf`} target="_blank">PDF</a>
        {' '}<a href={`${API_URL}/api/consultations/${c.id}/fhir`} target="_blank">FHIR</a>
          {' '}<a href={`/visit/${c.id}`}>Details</a>
        </div>
        <div style={{ marginTop: 6 }}>
                  <em>Quick orders</em>
              <div>
                <input placeholder="Labs (comma-separated)" value={newLabs} onChange={e=>setNewLabs(e.target.value)} />
                <input placeholder="Imaging (comma-separated)" value={newImaging} onChange={e=>setNewImaging(e.target.value)} />
                <button onClick={async ()=>{
                  try {
                    const labs = newLabs.split(',').map(s=>s.trim()).filter(Boolean);
                    const imaging = newImaging.split(',').map(s=>s.trim()).filter(Boolean);
                    await api(`/api/consultations/${c.id}/orders`, { method: 'POST', body: JSON.stringify({ labs, imaging }) });
                    alert('Orders saved. Include them when exporting FHIR.');
                  } catch { alert('Failed to save orders'); }
                }}>Save orders</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
