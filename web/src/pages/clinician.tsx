import React, { useState } from 'react';
import { api } from '../lib/api';

export default function ClinicianPage() {
  const [householdSub, setHouseholdSub] = useState('');
  const [members, setMembers] = useState<any[]>([]);
  const [consults, setConsults] = useState<any[]>([]);

  async function loadMembers() {
    try { setMembers(await api(`/clin/households/${householdSub}/members`)); } catch { alert('Forbidden or not found'); }
  }
  async function loadConsults() {
    try { setConsults(await api(`/clin/households/${householdSub}/consultations`)); } catch { alert('Forbidden or not found'); }
  }

  return (
    <div>
      <h1>Clinician Console</h1>
      <p className="small">Restricted area — clinician role required. Access is audited.</p>
      <p><a href="/">Sign in</a> · <a href="/household">Family</a></p>
      <div className="card">
        <div className="grid">
          <input value={householdSub} onChange={e=>setHouseholdSub(e.target.value)} placeholder="Household sub (admin user sub)" />
          <div>
            <button className="btn" onClick={loadMembers}>Load Members</button>
            <button className="btn secondary" style={{ marginLeft: 8 }} onClick={loadConsults}>Load Consultations</button>
            <button className="btn secondary" style={{ marginLeft: 8 }} onClick={()=>{
              try {
                const tok = localStorage.getItem('token')!;
                const sub = JSON.parse(atob(tok.split('.')[1])).sub;
                setHouseholdSub(sub);
              } catch { alert('Unable to read your sub from token'); }
            }}>Use my household</button>
          </div>
        </div>
      </div>
      <div className="grid">
        <div className="card">
          <h3>Members</h3>
          <ul className="list">{members.map(m => <li key={m.id}><a href={`/member/${m.id}`}>{m.name}</a> — {m.dob}</li>)}</ul>
        </div>
        <div className="card">
          <h3>Consultations</h3>
          <ul className="list">{consults.map(c => <li key={c.id}><a href={`/clinician/case/${c.id}?householdSub=${encodeURIComponent(householdSub)}`}>{c.createdAt}</a> — {c.symptoms}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}
