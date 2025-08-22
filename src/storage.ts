import fs from 'fs';
import path from 'path';
import { encryptJSON, decryptJSON, encryptBytes, decryptBytes } from './crypto.js';

const DATA_DIR = path.resolve('data');

function ensureDir(p: string) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

export async function writeEncrypted(collection: string, id: string, data: unknown): Promise<void> {
  const colDir = path.join(DATA_DIR, collection);
  ensureDir(colDir);
  const file = path.join(colDir, `${id}.json.enc`);
  const payload = await encryptJSON(data);
  await fs.promises.writeFile(file, payload, 'utf8');
}

export async function readEncrypted<T>(collection: string, id: string): Promise<T | null> {
  const file = path.join(DATA_DIR, collection, `${id}.json.enc`);
  if (!fs.existsSync(file)) return null;
  const payload = await fs.promises.readFile(file, 'utf8');
  return await decryptJSON<T>(payload);
}

export async function listEncrypted<T>(collection: string): Promise<T[]> {
  const colDir = path.join(DATA_DIR, collection);
  if (!fs.existsSync(colDir)) return [];
  const files = (await fs.promises.readdir(colDir)).filter((f) => f.endsWith('.json.enc'));
  const out: T[] = [];
  for (const f of files) {
    const payload = await fs.promises.readFile(path.join(colDir, f), 'utf8');
    const item = await decryptJSON<T>(payload);
    if (item) out.push(item);
  }
  return out;
}

export async function writeEncryptedFile(collection: string, id: string, buf: Buffer): Promise<void> {
  const colDir = path.join(DATA_DIR, collection);
  ensureDir(colDir);
  const file = path.join(colDir, `${id}.bin.enc`);
  const payload = await encryptBytes(buf);
  await fs.promises.writeFile(file, payload, 'utf8');
}

export async function readEncryptedFile(collection: string, id: string): Promise<Buffer | null> {
  const file = path.join(DATA_DIR, collection, `${id}.bin.enc`);
  if (!fs.existsSync(file)) return null;
  const payload = await fs.promises.readFile(file, 'utf8');
  return await decryptBytes(payload);
}
