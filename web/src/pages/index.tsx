import React, { useState } from 'react';
import { API_URL } from '../lib/api';

export default function LoginPage() {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [token, setToken] = useState<string | null>(null);

  async function login() {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const j = await res.json();
    if (res.ok) {
      localStorage.setItem('token', j.token);
      setToken(j.token);
      alert('Logged in');
      window.location.href = '/household';
    } else {
      alert('Login failed');
    }
  }

  return (
    <div>
      <div className="card">
        <h1>Welcome</h1>
        <p className="small">Secure, personalized triage and clinician-ready exports.</p>
        <div className="grid">
          <label>
            <div className="small">Username</div>
            <input value={username} onChange={e=>setUsername(e.target.value)} />
          </label>
          <label>
            <div className="small">Password</div>
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          </label>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="btn" onClick={login}>Login</button>
          <a href="/clinician" style={{ marginLeft: 12 }} className="btn secondary">Clinician Switchboard</a>
        </div>
      </div>
      <div className="card">
        <h2>Plans</h2>
        <ul className="list">
          <li><span className="badge">Tier 1 (Free)</span> Limited questions/month — great to get started</li>
          <li><span className="badge primary">Tier 2 ($19.99/mo)</span> Unlimited AI consults</li>
          <li><span className="badge primary">Tier 3 ($49.99/mo)</span> Priority responses, family accounts</li>
        </ul>
        <a href="/pricing" className="btn" style={{ marginTop: 8, display: 'inline-block' }}>See pricing</a>
      </div>
    </div>
  );
}
