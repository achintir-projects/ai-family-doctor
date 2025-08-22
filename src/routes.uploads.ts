import { Router } from 'express';
import multer from 'multer';
import { requireAuth, requireRole } from './rbac.js';
import { writeEncrypted, writeEncryptedFile } from './storage.js';
import { randomUUID } from 'crypto';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.use(requireAuth, requireRole('household_admin'));

// POST /api/uploads (multipart/form-data, field: file)
router.post('/api/uploads', upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'file_required' });
  const id = randomUUID();
  const meta = { id, originalName: file.originalname, mime: file.mimetype, size: file.size, createdAt: new Date().toISOString() };
  await writeEncrypted('uploads', id + '.meta', meta);
  await writeEncryptedFile('uploads', id, file.buffer);
  return res.status(201).json(meta);
});

export default router;
