import React from 'react';

export default function PricingPage() {
  return (
    <div>
      <div className="card">
        <h1>Pricing</h1>
        <p className="small">Pre‑order annual plans at a discount today.</p>
      </div>
      <div className="grid">
        <div className="card">
          <h2>Tier 1 — Free</h2>
          <ul className="list">
            <li>Limited questions/month</li>
            <li>Basic AI consults</li>
          </ul>
          <button className="btn secondary">Get started</button>
        </div>
        <div className="card">
          <h2>Tier 2 — $19.99/mo</h2>
          <ul className="list">
            <li>Unlimited AI consults</li>
            <li>Guideline citations</li>
          </ul>
          <button className="btn">Subscribe</button>
        </div>
        <div className="card">
          <h2>Tier 3 — $49.99/mo</h2>
          <ul className="list">
            <li>Priority responses</li>
            <li>Family accounts</li>
            <li>Clinician calculators</li>
          </ul>
          <button className="btn">Subscribe</button>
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
