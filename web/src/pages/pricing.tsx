import React from 'react';

export default function PricingPage() {
  async function setPlan(plan: 'free'|'pro'|'family') {
    try {
      const res = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000') + '/billing/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('token')||'') }, body: JSON.stringify({ plan })
      });
      const j = await res.json();
      if (res.ok && j.url) {
        window.location.href = j.url;
      } else if (res.ok) {
        alert(`Plan set to ${plan}`);
      } else {
        alert('Checkout failed: ' + (j.error || res.status));
      }
    } catch { alert('Request failed'); }
  }

  return (
    <div>
      <div className="card">
        <h1>Plans & Billing</h1>
        <p className="small">Pre‑order annual plans at a discount today.</p>
      </div>
      <div className="grid">
        <div className="card">
          <h2>Tier 1 — Free</h2>
          <ul className="list">
            <li>Limited questions/month</li>
            <li>Basic AI consults</li>
          </ul>
          <button className="btn secondary" onClick={()=>setPlan('free')}>Use Free</button>
        </div>
        <div className="card">
          <h2>Tier 2 — $19.99/mo</h2>
          <ul className="list">
            <li>Unlimited AI consults</li>
            <li>Guideline citations</li>
          </ul>
          <button className="btn" onClick={()=>setPlan('pro')}>Subscribe</button>
        </div>
        <div className="card">
          <h2>Tier 3 — $49.99/mo</h2>
          <ul className="list">
            <li>Priority responses</li>
            <li>Family accounts</li>
            <li>Clinician calculators</li>
          </ul>
          <button className="btn" onClick={()=>setPlan('family')}>Subscribe</button>
        </div>
      </div>
      <div className="card">
        <h2>Pre‑order annual — $149/year</h2>
        <p>Save with our early annual plan. Limited time.</p>
        <button className="btn">Pre‑order</button>
      </div>
    </div>
  );
}
