import Stripe from 'stripe';
import { readEncrypted, writeEncrypted } from './storage.js';

export type Plan = 'free' | 'pro' | 'family';
export type Usage = { month: string; used: number };
export type BillingRecord = { plan: Plan; usage: Usage; priority?: boolean };

export function currentMonth(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;
}

export async function getBilling(sub: string): Promise<BillingRecord> {
  const id = `billing-${sub}`;
  const rec = (await readEncrypted<BillingRecord>('billing', id));
  const def: BillingRecord = { plan: 'free', usage: { month: currentMonth(), used: 0 }, priority: false };
  if (!rec) return def;
  // reset monthly
  if (rec.usage.month !== currentMonth()) {
    rec.usage = { month: currentMonth(), used: 0 };
  }
  return rec;
}

export async function setPlan(sub: string, plan: Plan): Promise<BillingRecord> {
  const rec = await getBilling(sub);
  rec.plan = plan;
  rec.priority = plan === 'family';
  await writeEncrypted('billing', `billing-${sub}`, rec);
  return rec;
}

export async function recordUsage(sub: string): Promise<BillingRecord> {
  const rec = await getBilling(sub);
  rec.usage.used += 1;
  await writeEncrypted('billing', `billing-${sub}`, rec);
  return rec;
}

export function planQuota(plan: Plan): number | null {
  if (plan === 'free') return 20; // monthly
  return null; // unlimited for pro/family
}

export async function requireQuota(sub: string): Promise<{ ok: boolean; rec: BillingRecord; remaining: number | null }>{
  const rec = await getBilling(sub);
  const quota = planQuota(rec.plan);
  if (quota == null) return { ok: true, rec, remaining: null };
  const remaining = quota - rec.usage.used;
  return { ok: remaining > 0, rec, remaining };
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  // Omit apiVersion to use the library default
  return new Stripe(key);
}
