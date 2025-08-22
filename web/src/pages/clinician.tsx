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
      <h1>Clinician Switchboard</h1>
      <p><a href="/">Login</a> · <a href="/household">Household</a></p>
      <div>
        <input value={householdSub} onChange={e=>setHouseholdSub(e.target.value)} placeholder="Household sub (admin user sub)" />
        <button onClick={loadMembers}>Load Members</button>
        <button onClick={loadConsults}>Load Consultations</button>
      </div>
      <h3>Members</h3>
      <ul>{members.map(m => <li key={m.id}>{m.name} — {m.dob}</li>)}</ul>
      <h3>Consultations</h3>
      <ul>{consults.map(c => <li key={c.id}>{c.createdAt} — {c.symptoms}</li>)}</ul>
    </div>
  );
}
