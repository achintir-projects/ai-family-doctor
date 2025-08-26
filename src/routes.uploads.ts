import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from './rbac.js';
import { writeEncrypted, writeEncryptedFile } from './storage.js';
import { randomUUID } from 'crypto';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// Household admin can upload; clinicians can view
router.use(requireAuth);

// POST /api/uploads (multipart/form-data, field: file)
router.post('/api/uploads', requireRole('household_admin'), upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'file_required' });
  const id = randomUUID();
  const meta = { id, originalName: file.originalname, mime: file.mimetype, size: file.size, createdAt: new Date().toISOString() };
  await writeEncrypted('uploads', id + '.meta', meta);
  await writeEncryptedFile('uploads', id, file.buffer);
  return res.status(201).json(meta);
});

// GET /api/uploads/:id (stream decrypted file)
router.get('/api/uploads/:id', async (req, res) => {
  const id = req.params.id;
  const meta = await (await import('./storage.js')).readEncrypted<any>('uploads', id + '.meta');
  if (!meta) return res.status(404).json({ error: 'not_found' });
  const buf = await (await import('./storage.js')).readEncryptedFile('uploads', id);
  if (!buf) return res.status(404).json({ error: 'not_found' });
  res.setHeader('Content-Type', meta.mime || 'application/octet-stream');
  res.send(buf);
});

// GET /api/uploads/list (list last N metadata)
router.get('/api/uploads', async (req, res) => {
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));
  const metas = await (await import('./storage.js')).listEncrypted<any>('uploads');
  const images = metas.filter((m:any)=> m && typeof m=== 'object' && /^image\//.test(m.mime||''));
  images.sort((a:any,b:any)=> new Date(b.createdAt).getTime()-new Date(a.createdAt).getTime());
  return res.json(images.slice(0, limit));
});

export default router;
