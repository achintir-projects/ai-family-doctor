import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/router';
import { api } from '../lib/api';

export default function AIConsultPage() {
  const router = useRouter();
  const [members, setMembers] = useState<any[]>([]);
  const [memberId, setMemberId] = useState('');
  const [symptoms, setSymptoms] = useState('rash on forearm');
  const [severity, setSeverity] = useState('mild');
  const [mode, setMode] = useState<'guided'|'clinician'>('guided');
  const [persist, setPersist] = useState(true);
  const [consultId, setConsultId] = useState('');
  const [files, setFiles] = useState<FileList | null>(null);
  const [result, setResult] = useState<any>(null);
  const [qa, setQa] = useState('');
  const [qaResult, setQaResult] = useState<any>(null);
  const [roleBanner, setRoleBanner] = useState<'guided'|'clinician'>('guided');
  const [answers, setAnswers] = useState<string[]>([]);

  // Derm analysis options/state
  const [dermArea, setDermArea] = useState('');
  const [dermLighting, setDermLighting] = useState('');
  const [dermPrompt, setDermPrompt] = useState('');
  const [dermResult, setDermResult] = useState<any>(null);
  const [radiologyResult, setRadiologyResult] = useState<any>(null);

  // Refs for file inputs
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<HTMLInputElement | null>(null);

  // Image analysis domain for full consult uploads
  const [analysisType, setAnalysisType] = useState<'derm'|'radiology'>('derm');
  
  useEffect(() => { 
    load();
    try {
      const tok = localStorage.getItem('token');
      if (tok) {
        const payload = JSON.parse(atob(tok.split('.')[1]));
        const roles: string[] = payload.roles || [];
        const defaultMode = roles.includes('clinician') ? 'clinician' : 'guided';
        setRoleBanner(defaultMode);
        setMode(defaultMode);
      }
    } catch {}
  }, []);

  // Persist vision options per-member in localStorage
  useEffect(() => {
    try {
      if (!memberId) return;
      const key = `visionPrefs:${memberId}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        const v = JSON.parse(saved);
        if (v.area) setDermArea(v.area);
        if (v.lighting) setDermLighting(v.lighting);
        if (v.promptNote) setDermPrompt(v.promptNote);
        if (v.visionDomain) setAnalysisType(v.visionDomain);
      }
    } catch {}
  }, [memberId]);
  useEffect(() => {
    try {
      if (!memberId) return;
      const key = `visionPrefs:${memberId}`;
      const val = JSON.stringify({ area: dermArea, lighting: dermLighting, promptNote: dermPrompt, visionDomain: analysisType });
      localStorage.setItem(key, val);
    } catch {}
  }, [memberId, dermArea, dermLighting, dermPrompt, analysisType]);

  async function load() {
    try {
      const m = await api('/api/members');
      setMembers(m);
      const qmid = (router.query.memberId as string) || '';
      setMemberId((qmid && m.find((x:any)=>x.id===qmid)) ? qmid : (m[0]?.id || ''));
    } catch {}
  }

  async function run() {
    try {
      const uploadIds: string[] = [];
      if (files && files.length) {
        for (let i = 0; i < files.length; i++) {
          const fd = new FormData();
          fd.append('file', files[i]);
          const token = localStorage.getItem('token')!;
          const r = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000') + '/api/uploads', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
          const j = await r.json();
          if (r.ok) uploadIds.push(j.id);
        }
      }
      const payload: any = { memberId, symptoms, severity, mode, uploadIds, persist };
      if (dermArea) payload.area = dermArea; if (dermLighting) payload.lighting = dermLighting; if (dermPrompt) payload.promptNote = dermPrompt; payload.visionDomain = analysisType;
      if (consultId) payload.consultId = consultId;
      const j = await api('/ai/consult', { method: 'POST', body: JSON.stringify(payload) });
      setResult(j);
    } catch (e) { alert('AI consult failed'); }
  }

  async function runDerm() {
    try {
      const uploadIds: string[] = [];
      if (files && files.length) {
        for (let i = 0; i < files.length; i++) {
          const fd = new FormData();
          fd.append('file', files[i]);
          const token = localStorage.getItem('token')!;
          const r = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000') + '/api/uploads', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
          const j = await r.json();
          if (r.ok) uploadIds.push(j.id);
        }
      }
      if (!uploadIds.length) { alert('Attach at least one image'); return; }
      const body = { uploadIds, area: dermArea || undefined, lighting: dermLighting || undefined, promptNote: dermPrompt || undefined };
      const j = await api('/ai/vision/derm', { method: 'POST', body: JSON.stringify(body) });
      setDermResult(j);
    } catch (e) { alert('Derm analysis failed'); }
  }

  async function runRadiology() {
    try {
      const uploadIds: string[] = [];
      if (files && files.length) {
        for (let i = 0; i < files.length; i++) {
          const fd = new FormData();
          fd.append('file', files[i]);
          const token = localStorage.getItem('token')!;
          const r = await fetch((process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000') + '/api/uploads', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
          const j = await r.json();
          if (r.ok) uploadIds.push(j.id);
        }
      }
      if (!uploadIds.length) { alert('Attach at least one image'); return; }
      const body = { uploadIds, promptNote: dermPrompt || undefined };
      const j = await api('/ai/vision/radiology', { method: 'POST', body: JSON.stringify(body) });
      setRadiologyResult(j);
    } catch (e) { alert('Imaging analysis failed'); }
  }

  return (
    <div>
      <h1>Ask a doctor (AI)</h1>
      <p><a href="/household">Family</a> · <a href="/consults">My Visits</a></p>
      <div style={{ padding: 8, background: '#f0f4ff', border: '1px solid #c3d0ff', marginBottom: 8 }}>
        Mode: <strong>{roleBanner === 'clinician' ? 'Clinician' : 'Guided (Family)'}</strong>
      </div>
      <div>
        <select value={memberId} onChange={e=>setMemberId(e.target.value)}>
          {members.map((m:any) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input value={symptoms} onChange={e=>setSymptoms(e.target.value)} placeholder="Symptoms" />
        <select value={severity} onChange={e=>setSeverity(e.target.value)}>
          <option value="mild">mild</option>
          <option value="moderate">moderate</option>
          <option value="severe">severe</option>
        </select>
        <select value={mode} onChange={e=>setMode(e.target.value as any)}>
          <option value="guided">guided</option>
          <option value="clinician">clinician</option>
        </select>
        <label><input type="checkbox" checked={persist} onChange={e=>setPersist(e.target.checked)} /> Persist</label>
        <input value={consultId} onChange={e=>setConsultId(e.target.value)} placeholder="Consult ID (optional)" />
        <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <input ref={cameraRef} type="file" multiple accept="image/*" capture="environment" onChange={e=>setFiles(e.target.files)} style={{ display: 'none' }} />
          <input ref={uploadRef} type="file" multiple accept="image/*,application/pdf" onChange={e=>setFiles(e.target.files)} style={{ display: 'none' }} />
          <button className="btn secondary" onClick={() => cameraRef.current?.click()}>Take a photo</button>
          <button className="btn secondary" onClick={() => uploadRef.current?.click()}>Upload files</button>
        </div>
        <label style={{ marginLeft: 8 }}>Image analysis type
          <select value={analysisType} onChange={e=>setAnalysisType(e.target.value as any)}>
            <option value="derm">Dermatology</option>
            <option value="radiology">Imaging (X-ray)</option>
          </select>
        </label>
        <button onClick={run}>Run</button>
      </div>

      {/* Derm-specific options */}
      <div className="card" style={{ marginTop: 8 }}>
        <h3>Derm analysis options (optional)</h3>
        <div>
          <label>Area
            <select value={dermArea} onChange={e=>setDermArea(e.target.value)}>
              <option value="">(not specified)</option>
              <option value="face">face</option>
              <option value="scalp">scalp</option>
              <option value="trunk">trunk</option>
              <option value="forearm">forearm</option>
              <option value="hand">hand</option>
              <option value="leg">leg</option>
              <option value="foot">foot</option>
            </select>
          </label>
          <label style={{ marginLeft: 8 }}>Lighting
            <select value={dermLighting} onChange={e=>setDermLighting(e.target.value)}>
              <option value="">(not specified)</option>
              <option value="daylight">daylight</option>
              <option value="indoor">indoor</option>
              <option value="flash">flash</option>
            </select>
          </label>
        </div>
        <div>
          <input value={dermPrompt} onChange={e=>setDermPrompt(e.target.value)} placeholder="Optional note (e.g., include fungal vs eczema)" style={{ width: '60%' }} />
        </div>
        <div>
          <button onClick={runDerm}>Analyze derm only</button>
        </div>
        {dermResult && (
          <div style={{ marginTop: 8 }}>
            <div><strong>Derm notes</strong>
              <ul>
                {(dermResult.notes||[]).map((n:string,i:number)=>(<li key={i}>{n}</li>))}
              </ul>
            </div>
            {(dermResult.differentials||[]).length ? (
              <div>
                <strong>Derm differentials</strong>
                <ul>
                  {dermResult.differentials.map((d:any,i:number)=>(<li key={i}>{d.condition} — {d.likelihood}: {d.rationale}</li>))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {radiologyResult && (
        <div className="card" style={{ marginTop: 8 }}>
          <strong>Imaging notes</strong>
          <ul>
            {(radiologyResult.notes||[]).map((n:string,i:number)=>(<li key={i}>{n}</li>))}
          </ul>
          {(radiologyResult.differentials||[]).length ? (
            <div>
              <strong>Imaging differentials</strong>
              <ul>
                {radiologyResult.differentials.map((d:any,i:number)=>(<li key={i}>{d.condition} — {d.likelihood}: {d.rationale}</li>))}
              </ul>
            </div>
          ) : null}
        </div>
      )}

      {/* Imaging tips */}
      <div className="card" style={{ marginTop: 8 }}>
        <h3>Imaging tips (X-ray photos)</h3>
        <ul className="list small">
          <li>Photograph the entire film, straight-on, with minimal glare.</li>
          <li>Use even lighting; avoid reflections and shadows; step back and zoom to reduce perspective distortion.</li>
          <li>If multiple views exist (AP/LAT), capture each view separately.</li>
        </ul>
        <div className="small" style={{ color: '#555', marginBottom: 8 }}>
          Note: This prototype analyzes images only (JPG/PNG). DICOM/PDF are not processed in-browser.
        </div>
        <div>
          <button onClick={runRadiology}>Analyze imaging only</button>
        </div>
      </div>

      {result && (
        <div style={{whiteSpace: 'pre-wrap', marginTop: 12}}>
          <strong>Disposition:</strong> {result.disposition} {result.redFlagHit ? `(red flag: ${result.redFlagHit})` : ''}
          <div>
            <strong>{mode === 'clinician' ? 'Differential considerations' : 'What it could be'}</strong>
            <ul>
              {result.differentials?.map((d:any, i:number) => {
                const pct = d.likelihood === 'High' ? 80 : d.likelihood === 'Medium' ? 50 : 20;
                const barStyle = { width: pct + '%', height: '6px', background: pct>=70?'#d9534f':pct>=40?'#f0ad4e':'#5bc0de' } as React.CSSProperties;
                const range = (()=>{
                  // client-side mirror of calibration bands (keep simple)
                  const s = (symptoms || '').toLowerCase();
                  if (/(chest\s*pain|pressure\s*in\s*chest|heart|ischemia|angina)/.test(s)) {
                    return d.likelihood==='Low'? [5,25]: d.likelihood==='Medium'? [30,60] : [65,95];
                  } else if (/(sore\s*throat|tonsil|pharyng)/.test(s)) {
                    return d.likelihood==='Low'? [10,30]: d.likelihood==='Medium'? [35,65] : [70,95];
                  } else if (/(testicle|testicular|scrot|groin)/.test(s)) {
                    return d.likelihood==='Low'? [10,35]: d.likelihood==='Medium'? [40,70] : [75,95];
                  }
                  return d.likelihood==='Low'? [10,30]: d.likelihood==='Medium'? [40,60] : [70,90];
                })();
                return (
                  <li key={d.condition} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        {mode === 'clinician' ? (
                          <span>{d.condition} — {d.likelihood}: {d.rationale}</span>
                        ) : (
                          <span>{d.condition} — Likelihood: {d.likelihood}</span>
                        )}
                        <div style={{ fontSize: 12, color: '#666' }}>~{pct}% (range {range[0]}–{range[1]}%)</div>
                        {mode === 'clinician' && result.codes?.length ? (
                          <div style={{ fontSize: 12, color: '#555' }}>
                            {result.codes.filter((c:any)=>c.condition===d.condition).map((c:any, idx:number)=> (
                              <span key={idx}>
                                <strong>ICD-10:</strong> <strong>{c.icd10 || '-'}</strong> &nbsp; 
                                <strong>SNOMED:</strong> <strong>{c.snomed || '-'}</strong>
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div style={{ width: 120, background: '#eee', height: 6 }}>
                        <div style={barStyle}></div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div style={{ marginTop: 8 }}>
              <strong>Plan</strong>
              <div>
                <em>Self-care</em>
                <ul>
                  {result.plan?.selfCare?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <em>OTC</em>
                <ul>
                  {result.plan?.otc?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <em>See a doctor if…</em>
                <ul>
                  {result.plan?.seeDoctorIf?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              {mode === 'clinician' && result.plan?.clinician ? (
                <div>
                  <em>Clinician</em>
                  <div>Suggested labs: {result.plan.clinician.suggestedLabs?.join(', ') || '-'}</div>
                  <div>Consider referrals: {result.plan.clinician.considerReferrals?.join(', ') || '-'}</div>
                </div>
              ) : null}
            </div>

            {mode === 'clinician' && result.calculators?.length ? (
              <div style={{ marginTop: 12 }}>
                <strong>Clinical calculators</strong>
                <ul>
                  {result.calculators.map((c:any, i:number) => {
                    const badge = c.id==='HEART' ? ' (adult rule)'
                      : c.id==='WELLS_PE' ? ' (adult rule)'
                      : c.id==='PERC' ? ' (adult rule)'
                      : c.id==='OTTAWA_ANKLE' || c.id==='OTTAWA_KNEE' ? ' (≥~5y applicability)'
                      : c.id==='OTTAWA_CSPINE' ? ' (primarily adults)'
                      : '';
                    return (
                      <li key={i}><em>{c.name}{badge}</em>: score {c.score} — {c.risk}; {c.notes?.join('; ')}</li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {result.citations?.length ? (
              <div style={{ marginTop: 12 }}>
                <strong>Guideline citations</strong>
                <ul>
                  {result.citations.map((c:any, i:number) => (
                    <li key={i}><a href={c.url} target="_blank" rel="noreferrer">{c.source}: {c.title}</a></li>
                  ))}
                </ul>
              </div>
            ) : null}
            {result.questions?.length ? (
              <div>
                <strong>Follow-up questions</strong>
                <ul>
                  {result.questions.map((q:string, i:number) => (
                    <li key={i}>
                      <div>{q}</div>
                      <input
                        placeholder="Your answer"
                        value={answers[i] || ''}
                        onChange={e => {
                          const next = [...answers];
                          next[i] = e.target.value;
                          setAnswers(next);
                        }}
                        style={{ width: '60%' }}
                      />
                    </li>
                  ))}
                </ul>
                <button onClick={async ()=>{
                  try {
                    const extra = (result.questions || []).map((q:string, i:number) => `${q} Answer: ${answers[i]||''}`).join('\n');
                    const payload: any = { memberId, symptoms: `${symptoms}\n${extra}`, severity, mode, persist };
                    if (consultId) payload.consultId = consultId;
                    const j = await api('/ai/consult', { method: 'POST', body: JSON.stringify(payload) });
                    setResult(j);
                  } catch { alert('Refine failed'); }
                }}>Refine with answers</button>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div style={{ marginTop: 24 }}>
        <h2>Ask a general question</h2>
        <input value={qa} onChange={e=>setQa(e.target.value)} placeholder="e.g., How do I manage a mild fever at home?" style={{ width: '60%' }} />
        <button onClick={async ()=>{
          try {
            const j = await api('/ai/qa', { method: 'POST', body: JSON.stringify({ question: qa, mode }) });
            setQaResult(j);
          } catch { alert('QA failed'); }
        }}>Ask</button>
        {qaResult && (
          <div style={{whiteSpace: 'pre-wrap', marginTop: 12}}>
            <strong>{mode === 'clinician' ? 'Differential considerations' : 'What it could be'}</strong>
            <ul>
              {qaResult.differentials?.map((d:any, i:number) => (
                <li key={i}>{mode === 'clinician' ? `${d.condition} — ${d.likelihood}: ${d.rationale}` : `${d.condition} — Likelihood: ${d.likelihood}`}</li>
              ))}
            </ul>
            <div style={{ marginTop: 8 }}>
              <strong>Plan</strong>
              <div>
                <em>Self-care</em>
                <ul>
                  {qaResult.plan?.selfCare?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <em>OTC</em>
                <ul>
                  {qaResult.plan?.otc?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              <div>
                <em>See a doctor if…</em>
                <ul>
                  {qaResult.plan?.seeDoctorIf?.map((s:string, i:number) => <li key={i}>{s}</li>)}
                </ul>
              </div>
              {mode === 'clinician' && qaResult.plan?.clinician ? (
                <div>
                  <em>Clinician</em>
                  <div>Suggested labs: {qaResult.plan.clinician.suggestedLabs?.join(', ') || '-'}</div>
                  <div>Consider referrals: {qaResult.plan.clinician.considerReferrals?.join(', ') || '-'}</div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
