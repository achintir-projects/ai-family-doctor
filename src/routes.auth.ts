import { Router } from 'express';
import { ADMIN_PASSWORD, ADMIN_USERNAME, CLINICIAN_PASSWORD, CLINICIAN_USERNAME } from './config.js';
import { signToken } from './rbac.js';

const router = Router();

router.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    const token = signToken('household-admin', ['household_admin']);
    return res.json({ token, roles: ['household_admin'] });
  }
  if (username === CLINICIAN_USERNAME && password === CLINICIAN_PASSWORD) {
    const token = signToken('clinician', ['clinician']);
    return res.json({ token, roles: ['clinician'] });
  }
  return res.status(401).json({ error: 'invalid_credentials' });
});

export default router;
