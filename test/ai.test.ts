import request from 'supertest';
import app from '../src/index.js';

let adminToken = '';

beforeAll(async () => {
  const r = await request(app).post('/auth/login').send({ username: 'admin', password: 'admin123' });
  adminToken = r.body.token;
});

describe('/ai/consult', () => {
  it('returns emergency disposition for chest pain', async () => {
    const r = await request(app)
      .post('/ai/consult')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ symptoms: 'chest pain and sweating', severity: 'moderate', mode: 'clinician' });
    expect(r.status).toBe(200);
    expect(r.body.redFlagHit).toBe('CHEST_PAIN');
    expect(r.body.disposition).toBe('emergency');
    expect(Array.isArray(r.body.differentials)).toBe(true);
  });

  it('returns guided plan for non-emergency', async () => {
    const r = await request(app)
      .post('/ai/consult')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ symptoms: 'cough and runny nose', severity: 'mild', mode: 'guided' });
    expect(r.status).toBe(200);
    expect(r.body.disposition === 'self_care' || r.body.disposition === 'gp_appointment').toBeTruthy();
    expect(r.body.plan.selfCare).toBeTruthy();
  });
});
