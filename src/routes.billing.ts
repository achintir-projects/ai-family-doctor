import { Router } from 'express';
import { requireAuth } from './rbac.js';
import { getBilling, setPlan, getStripe } from './billing.js';

const router = Router();
router.use(requireAuth);

router.get('/billing/plan', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const rec = await getBilling(sub);
  return res.json({ plan: rec.plan, usage: rec.usage, priority: rec.priority });
});

router.post('/billing/plan', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const { plan } = req.body || {};
  if (!['free','pro','family'].includes(plan)) return res.status(400).json({ error: 'invalid_plan' });
  const rec = await setPlan(sub, plan);
  return res.json({ plan: rec.plan, usage: rec.usage, priority: rec.priority });
});

router.post('/billing/checkout', async (req, res) => {
  const sub = (req as any).user?.sub || 'default';
  const { plan } = req.body || {};
  const stripe = getStripe();
  if (!stripe) {
    // Fallback: mock subscribe
    const rec = await setPlan(sub, plan || 'pro');
    return res.json({ url: null, plan: rec.plan });
  }
  try {
    const price = plan === 'family' ? process.env.STRIPE_PRICE_FAMILY : process.env.STRIPE_PRICE_PRO;
    if (!price) return res.status(400).json({ error: 'price_not_configured' });
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      success_url: process.env.STRIPE_SUCCESS_URL || 'http://localhost:4000/pricing?success=1',
      cancel_url: process.env.STRIPE_CANCEL_URL || 'http://localhost:4000/pricing?canceled=1',
      metadata: { sub },
    });
    return res.json({ url: session.url });
  } catch (e:any) {
    return res.status(500).json({ error: 'stripe_error', detail: e.message });
  }
});

export default router;
