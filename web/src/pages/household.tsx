import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function HouseholdPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [name, setName] = useState('Alice Example');
  const [dob, setDob] = useState('2018-05-05');
  const [sex, setSex] = useState('female');

  useEffect(() => {
    list();
  }, []);

  async function list() {
    try {
      const j = await api('/api/members');
      setMembers(j);
    } catch (e) { alert('List members failed'); }
  }

  async function add() {
    try {
      await api('/api/members', { method: 'POST', body: JSON.stringify({ name, dob, sex }) });
      await list();
    } catch (e) { alert('Add failed'); }
  }

  return (
    <div>
      <div className="card">
        <h1>Family</h1>
        <p className="small"><a href="/consults">My Visits</a> · <a href="/ai-consult">Ask a doctor (AI)</a> · <a href="/clinician">Clinician Console</a></p>
        <h2>Members</h2>
        <ul className="list">
        {members.map(m => <li key={m.id}><a href={`/member/${m.id}`}>{m.name}</a> — {m.dob} — {m.sex}</li>)}
        </ul>
        <h3>Add member</h3>
        <div className="grid">
          <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
          <input type="date" value={dob} onChange={e=>setDob(e.target.value)} />
          <select value={sex} onChange={e=>setSex(e.target.value)}>
            <option value="female">female</option>
            <option value="male">male</option>
            <option value="intersex">intersex</option>
            <option value="unknown">unknown</option>
            <option value="prefer_not_to_say">prefer_not_to_say</option>
          </select>
        </div>
        <button className="btn" onClick={add}>Add</button>
      </div>
    </div>
  );
}
