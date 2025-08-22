import fs from 'fs';
import path from 'path';

export type RagDoc = { id: string; title: string; url?: string; source?: string; text: string; embedding?: number[] };
export type RagHit = RagDoc & { score: number };

const DATA_DIR = path.resolve('data', 'guidelines');
const INDEX_FILE = path.join(DATA_DIR, 'index.json');

function readGuidelineFiles(): RagDoc[] {
  if (!fs.existsSync(DATA_DIR)) return [];
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.md') || f.endsWith('.txt'));
  const docs: RagDoc[] = [];
  for (const f of files) {
    const full = path.join(DATA_DIR, f);
    try {
      const text = fs.readFileSync(full, 'utf8');
      docs.push({ id: f, title: f.replace(/\.(md|txt)$/,'').replace(/_/g,' '), text });
    } catch {}
  }
  return docs;
}

function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
}

function keywordScore(qtoks: string[], doc: RagDoc): number {
  const dtoks = tokenize(doc.text);
  const set = new Set(dtoks);
  let hits = 0;
  for (const t of qtoks) if (set.has(t)) hits++;
  return hits / Math.max(1, qtoks.length);
}

function dot(a: number[], b: number[]) { return a.reduce((s, v, i) => s + v * (b[i] || 0), 0); }
function norm(a: number[]) { return Math.sqrt(a.reduce((s,v)=>s+v*v,0)); }
function cosine(a: number[], b: number[]) { const na = norm(a), nb = norm(b); if (!na || !nb) return 0; return dot(a,b)/(na*nb); }

async function embed(text: string): Promise<number[] | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  try {
    const resp = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: process.env.EMBED_MODEL || 'text-embedding-3-small', input: text })
    });
    const data: any = await resp.json();
    return data.data?.[0]?.embedding || null;
  } catch { return null; }
}

export async function buildIndex(): Promise<RagDoc[]> {
  const docs = readGuidelineFiles();
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) {
    for (const d of docs) {
      const emb = await embed(d.text);
      if (emb) d.embedding = emb;
    }
  }
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}
  try { fs.writeFileSync(INDEX_FILE, JSON.stringify(docs, null, 2), 'utf8'); } catch {}
  return docs;
}

export function loadIndexSync(): RagDoc[] {
  if (!fs.existsSync(INDEX_FILE)) return [];
  try {
    const raw = fs.readFileSync(INDEX_FILE, 'utf8');
    return JSON.parse(raw);
  } catch { return []; }
}

export async function ensureIndex(): Promise<RagDoc[]> {
  let idx = loadIndexSync();
  if (!idx.length) {
    idx = await buildIndex();
  }
  return idx;
}

export async function ragSearch(question: string, k = 3): Promise<RagHit[]> {
  const docs = await ensureIndex();
  const qtoks = tokenize(question);
  const haveEmb = docs.some(d => Array.isArray(d.embedding));
  if (haveEmb) {
    const qemb = await embed(question);
    if (qemb) {
      return docs
        .filter(d => Array.isArray(d.embedding))
        .map(d => ({ ...d, score: cosine(qemb, d.embedding as number[]) }))
        .sort((a,b) => b.score - a.score)
        .slice(0, k);
    }
  }
  // fallback keyword
  return docs.map(d => ({ ...d, score: keywordScore(qtoks, d) }))
    .filter(h => h.score > 0)
    .sort((a,b) => b.score - a.score)
    .slice(0, k);
}
