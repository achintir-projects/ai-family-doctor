import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { api, API_URL } from '../../../lib/api';

export default function CaseWorkspacePage() {
  const router = useRouter();
  const { id } = router.query;
  const [visit, setVisit] = useState<any>(null);
  const [member, setMember] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const householdSub = (typeof window !== 'undefined') ? (new URLSearchParams(window.location.search).get('householdSub') || '') : '';
  // Note builder state
  const [hpi, setHpi] = useState('');
  const [ros, setRos] = useState('');
  const [pe, setPe] = useState('');
  const [plan, setPlan] = useState('');
  const [selectedCodes, setSelectedCodes] = useState<any[]>([]);
  const codesFromAI = useMemo(() => (visit?.aiResult?.codes || []), [visit]);

  // Quick orders
  const [orderLabs, setOrderLabs] = useState<string>('CBC,BMP');
  const [orderImaging, setOrderImaging] = useState<string>('CXR');
  const [reasons, setReasons] = useState<Record<string,string>>({});
  const [status, setStatus] = useState<Record<string,'ordered'|'consider'>>({});

  useEffect(() => {
    if (!id || typeof id !== 'string') return;
    (async () => {
      setLoading(true);
      try {
        if (householdSub) {
          const v = await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations/${id}`);
          setVisit(v);
          const members = await api(`/clin/households/${encodeURIComponent(householdSub)}/members`);
          const m = members.find((mm:any)=>mm.id===v.memberId);
          setMember(m || null);
          const list = await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations`);
          setTimeline(list.filter((x:any)=>x.memberId===v.memberId));
        } else {
          const v = await api(`/api/consultations/${id}`);
          setVisit(v);
          const members = await api('/api/members');
          const m = members.find((mm:any)=>mm.id===v.memberId);
          setMember(m || null);
          const list = await api(`/api/consultations?memberId=${encodeURIComponent(v.memberId)}`);
          setTimeline(list);
        }
      } catch {}
      setLoading(false);
    })();
  }, [id]);

  const calculators = visit?.aiResult?.calculators || [];
  const redFlag = visit?.redFlagHit || null;

  async function saveOrders() {
    try {
      const labs = orderLabs.split(',').map(s=>s.trim()).filter(Boolean);
      const imaging = orderImaging.split(',').map(s=>s.trim()).filter(Boolean);
      await api(`/api/consultations/${id}/orders`, { method: 'POST', body: JSON.stringify({ labs, imaging, reasons, status }) });
      alert('Orders saved');
    } catch { alert('Failed to save orders'); }
  }

  function toggleCode(c:any) {
    const exists = selectedCodes.find((x:any)=>x.icd10===c.icd10 && x.snomed===c.snomed && x.condition===c.condition);
    if (exists) setSelectedCodes(selectedCodes.filter((x:any)=>!(x.icd10===c.icd10 && x.snomed===c.snomed && x.condition===c.condition)));
    else setSelectedCodes([...selectedCodes, c]);
  }

  if (loading) return <div className="card">Loading…</div>;
  if (!visit) return <div className="card">Not found</div>;

  return (
    <div>
      <h1>Case workspace</h1>
      <div className="small">Restricted: clinician role required. All actions are audited.</div>

      <div className="grid">
        <div className="card">
          <h2>Summary</h2>
          <div><strong>Date:</strong> {new Date(visit.createdAt).toLocaleString()}</div>
          <div><strong>Member:</strong> {member?.name || visit.memberId} — {member?.dob} — {member?.sex}</div>
          <div><strong>Symptoms:</strong> {visit.symptoms}</div>
          <div><strong>Severity:</strong> {visit.severity}</div>
          {visit.vitals ? (
            <div><strong>Vitals:</strong> T={visit.vitals.temperatureC ?? '-'}°C, BP={visit.vitals.systolicBP ?? '-'}/{visit.vitals.diastolicBP ?? '-'}, O2={visit.vitals.o2Sat ?? '-'}%</div>
          ) : null}
          <div><strong>Disposition:</strong> {visit.disposition || '-'}</div>
          {redFlag ? <div style={{ color: '#d97706' }}><strong>Safety:</strong> Red flag detected — {redFlag}</div> : null}
          <div className="small" style={{ marginTop: 8 }}>
            <a href={`${API_URL}/api/consultations/${visit.id}/pdf`} target="_blank" rel="noreferrer">PDF</a>
            {' '}·{' '}
            <a href={`${API_URL}/api/consultations/${visit.id}/fhir`} target="_blank" rel="noreferrer">FHIR</a>
          </div>
        </div>

        <div className="card">
          <h2>Clinical calculators</h2>
          <ul className="list">
            {calculators.map((c:any,i:number)=> (
              <li key={i}><em>{c.name}</em>: score {c.score} — {c.risk}; {c.notes?.join('; ')}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <h2>Timeline</h2>
        {timeline.length === 0 ? (<div className="small">No data</div>) : (
          <ul className="list">
            {timeline.map((t:any)=> (
              <li key={t.id}><a href={`/visit/${t.id}`}>{new Date(t.createdAt).toLocaleString()}</a> — {t.symptoms} — {t.disposition || '-'}
                {t.orders ? (
                  <div className="small">
                    Orders: {(t.orders.labs||[]).join(', ')} {(t.orders.imaging||[]).join(', ')}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid">
        <div className="card">
          <h2>Quick orders</h2>
          <div className="small">Order sets</div>
          <div>
            <label><input type="checkbox" checked={orderLabs.includes('CBC')} onChange={e=> setOrderLabs(e.target.checked ? `${orderLabs},CBC` : orderLabs.replace(/\bCBC\b,?/g,'').replace(/,,/g,',').replace(/^,|,$/g,'')) }/> CBC</label>{' '}
            <label><input type="checkbox" checked={orderLabs.includes('BMP')} onChange={e=> setOrderLabs(e.target.checked ? `${orderLabs},BMP` : orderLabs.replace(/\bBMP\b,?/g,'').replace(/,,/g,',').replace(/^,|,$/g,'')) }/> BMP</label>{' '}
            <label><input type="checkbox" checked={orderImaging.includes('CXR')} onChange={e=> setOrderImaging(e.target.checked ? `${orderImaging},CXR` : orderImaging.replace(/\bCXR\b,?/g,'').replace(/,,/g,',').replace(/^,|,$/g,'')) }/> CXR</label>
          </div>
          <div className="small" style={{ marginTop: 8 }}>Protocols</div>
          <div>
            <button className="btn secondary" onClick={() => {
              setOrderLabs('CBC,BMP,Troponin');
              setOrderImaging('ECG');
              setReasons({ ...reasons, labs: 'Chest pain protocol', imaging: 'Chest pain protocol' });
              setStatus({ ...status, Troponin: 'consider', ECG: 'consider' });
            }}>Chest pain</button>{' '}
            <button className="btn secondary" onClick={() => {
              setOrderLabs('D-dimer');
              setOrderImaging('CTPA');
              setReasons({ ...reasons, labs: 'SOB+hemoptysis protocol', imaging: 'SOB+hemoptysis protocol' });
              setStatus({ ...status, 'D-dimer': 'consider', CTPA: 'consider' });
            }}>SOB + hemoptysis</button>
          </div>
          <div className="grid">
            <div>
              <div className="small">Labs (comma-separated)</div>
              <input value={orderLabs} onChange={e=>setOrderLabs(e.target.value)} />
              <div className="small">Per-item status</div>
              <ul className="list">
                {orderLabs.split(',').map(s=>s.trim()).filter(Boolean).map((lab:string)=> (
                  <li key={lab}>
                    {lab} — 
                    <select value={status[lab]||'ordered'} onChange={e=>setStatus({ ...status, [lab]: e.target.value as any })}>
                      <option value="ordered">ordered</option>
                      <option value="consider">consider</option>
                    </select>
                  </li>
                ))}
              </ul>
              <div className="small">Reason for labs</div>
              <textarea value={reasons['labs']||''} onChange={e=>setReasons({ ...reasons, labs: e.target.value })} rows={3} />
            </div>
            <div>
              <div className="small">Imaging (comma-separated)</div>
              <input value={orderImaging} onChange={e=>setOrderImaging(e.target.value)} />
              <div className="small">Per-item status</div>
              <ul className="list">
                {orderImaging.split(',').map(s=>s.trim()).filter(Boolean).map((img:string)=> (
                  <li key={img}>
                    {img} — 
                    <select value={status[img]||'ordered'} onChange={e=>setStatus({ ...status, [img]: e.target.value as any })}>
                      <option value="ordered">ordered</option>
                      <option value="consider">consider</option>
                    </select>
                  </li>
                ))}
              </ul>
              <div className="small">Reason for imaging</div>
              <textarea value={reasons['imaging']||''} onChange={e=>setReasons({ ...reasons, imaging: e.target.value })} rows={3} />
            </div>
          </div>
          <button className="btn" onClick={saveOrders}>Save orders</button>
        </div>

        <div className="card">
          <h2>Structured note</h2>
          <div className="grid">
            <div>
              <div className="small">HPI</div>
              <textarea rows={4} value={hpi} onChange={e=>setHpi(e.target.value)} />
              <div className="small">ROS</div>
              <textarea rows={4} value={ros} onChange={e=>setRos(e.target.value)} />
            </div>
            <div>
              <div className="small">Physical exam</div>
              <textarea rows={4} value={pe} onChange={e=>setPe(e.target.value)} />
              <div className="small">Plan</div>
              <textarea rows={4} value={plan} onChange={e=>setPlan(e.target.value)} />
            </div>
          </div>
          <div>
            <div className="small">ICD-10/SNOMED (from AI)</div>
            <ul className="list">
              {codesFromAI.map((c:any, i:number)=> (
                <li key={i}>
                  <label>
                    <input type="checkbox" checked={!!selectedCodes.find((x:any)=>x.icd10===c.icd10 && x.snomed===c.snomed && x.condition===c.condition)} onChange={()=>toggleCode(c)} />
                    {' '}<strong>{c.condition}</strong> — ICD-10 <strong>{c.icd10||'-'}</strong>, SNOMED <strong>{c.snomed||'-'}</strong>
                  </label>
                </li>
              ))}
            </ul>

            <div className="small">Search codes (prototype)</div>
            <input placeholder="Search diagnosis or code" onChange={(e)=>{
              const q = e.target.value.toLowerCase();
              const vocab = [
                { condition: 'Acute myocardial infarction', icd10: 'I21.9', snomed: '22298006' },
                { condition: 'Pneumonia, unspecified', icd10: 'J18.9', snomed: '233604007' },
                { condition: 'Upper respiratory infection', icd10: 'J06.9', snomed: '54150009' },
                { condition: 'Pulmonary embolism', icd10: 'I26.99', snomed: '59282003' },
              ];
              const hit = vocab.find(v => v.condition.toLowerCase().includes(q) || (v.icd10||'').toLowerCase().includes(q) || (v.snomed||'').toLowerCase().includes(q));
              if (hit && q.length >= 3) {
                // auto-add preview selection
                if (!selectedCodes.find((x:any)=>x.icd10===hit.icd10 && x.snomed===hit.snomed)) setSelectedCodes([...selectedCodes, hit]);
              }
            }} />
            <div className="small">Add custom code</div>
            <div className="grid">
              <input placeholder="ICD-10 code" onBlur={(e)=> e.target.value && setSelectedCodes([...selectedCodes, { condition: 'Custom', icd10: e.target.value, snomed: null }])} />
              <input placeholder="SNOMED code" onBlur={(e)=> e.target.value && setSelectedCodes([...selectedCodes, { condition: 'Custom', icd10: null, snomed: e.target.value }])} />
            </div>
          </div>
          <div style={{ marginTop: 8 }}>
            <button className="btn secondary" onClick={()=>{
              const content = `HPI\n${hpi}\n\nROS\n${ros}\n\nPE\n${pe}\n\nPlan\n${plan}\n\nCodes\n${selectedCodes.map((c:any)=>`${c.condition||'—'} ICD-10:${c.icd10||''} SNOMED:${c.snomed||''}`).join('\n')}`;
              navigator.clipboard.writeText(content).then(()=>alert('Note copied to clipboard'));
            }}>Copy note</button>{' '}
            <button className="btn" onClick={async()=>{
              try {
                const payload = { content: { hpi, ros, pe, plan }, codes: selectedCodes };
                if (householdSub) {
                  await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations/${id}/note`, { method: 'POST', body: JSON.stringify(payload) });
                } else {
                  // fallback: save to patient-owned record not implemented yet
                  await api(`/clin/households/${encodeURIComponent('')}/consultations/${id}/note`, { method: 'POST', body: JSON.stringify(payload) });
                }
                alert('Note saved');
              } catch { alert('Failed to save note'); }
            }}>Save note</button>{' '}
            <button className="btn secondary" onClick={async()=>{
              if (!confirm('Sign and lock this note?')) return;
              try {
                if (householdSub) {
                  await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations/${id}/note/sign`, { method: 'POST' });
                }
                alert('Note signed');
              } catch { alert('Failed to sign'); }
            }}>Sign note</button>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Imaging</h2>
        {visit.media?.uploads?.length ? (
          <div>
            <div className="small">Attached images</div>
            <div className="grid">
              {visit.media.uploads.map((u:string)=> (
                <img key={u} src={`${API_URL}/api/uploads/${u}`} alt={u} style={{ maxWidth: '100%', border: '1px solid var(--border)' }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="small">No images attached.</div>
        )}
        <div style={{ marginTop: 8 }}>
          <input id="caseCamera" type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={async(e)=>{
            const f = e.currentTarget.files?.[0];
            if (!f) return;
            try {
              const fd = new FormData();
              fd.append('file', f);
              const token = localStorage.getItem('token')!;
              const r = await fetch(`${API_URL}/api/uploads`, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd });
              const j = await r.json();
              if (!r.ok) return alert('Upload failed');
              const body = { uploadIds: [j.id] };
              if (householdSub) await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations/${id}/media`, { method: 'POST', body: JSON.stringify(body) });
              else await api(`/api/consultations/${id}/media`, { method: 'POST', body: JSON.stringify(body) });
              alert('Image captured and attached');
              router.replace(router.asPath);
            } catch { alert('Capture attach failed'); }
          }} />
          <button className="btn" onClick={()=> (document.getElementById('caseCamera') as HTMLInputElement)?.click()}>Capture image and attach</button>
          <button className="btn secondary" style={{ marginLeft: 8 }} onClick={async()=>{
            try {
              const list = await api('/api/uploads?limit=50');
              const pick = prompt('Enter upload ID to attach (image only).\nRecent IDs:\n' + list.map((m:any)=>m.id + ' — ' + m.originalName).join('\n'));
              if (!pick) return;
              const body = { uploadIds: [pick.trim()] };
              if (householdSub) await api(`/clin/households/${encodeURIComponent(householdSub)}/consultations/${id}/media`, { method: 'POST', body: JSON.stringify(body) });
              else await api(`/api/consultations/${id}/media`, { method: 'POST', body: JSON.stringify(body) });
              alert('Attached.');
              router.replace(router.asPath);
            } catch { alert('Attach failed'); }
          }}>Attach existing upload</button>
        </div>
        <h3 style={{ marginTop: 12 }}>Side-by-side viewer</h3>
        <div className="grid">
          <div>
            <div className="small">Left image</div>
            <input type="file" accept="image/*" onChange={(e)=>{
              const file = e.target.files?.[0];
              if (!file) return;
              const img = document.getElementById('imgLeft') as HTMLImageElement;
              img.src = URL.createObjectURL(file);
            }} />
            <img id="imgLeft" alt="left" style={{ maxWidth: '100%', marginTop: 8 }} />
          </div>
          <div>
            <div className="small">Right image</div>
            <input type="file" accept="image/*" onChange={(e)=>{
              const file = e.target.files?.[0];
              if (!file) return;
              const img = document.getElementById('imgRight') as HTMLImageElement;
              img.src = URL.createObjectURL(file);
            }} />
            <img id="imgRight" alt="right" style={{ maxWidth: '100%', marginTop: 8 }} />
          </div>
        </div>
        <div className="small" style={{ color: '#555' }}>For now, upload exported images, or use attached images captured during AI consult.</div>
      </div>
    </div>
  );
}
