import request from 'supertest';
import app from '../src/index.js';

let adminToken = '';

describe('API', () => {
  it('health', async () => {
    const r = await request(app).get('/health');
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
  });

  it('login admin', async () => {
    const r = await request(app).post('/auth/login').send({ username: 'admin', password: 'admin123' });
    expect(r.status).toBe(200);
    expect(r.body.token).toBeTruthy();
    adminToken = r.body.token;
  });

  it('members CRUD basics', async () => {
    const list1 = await request(app).get('/api/members').set('Authorization', `Bearer ${adminToken}`);
    expect(list1.status).toBe(200);
    const create = await request(app)
      .post('/api/members')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Alice Example', dob: '2018-05-05', sex: 'female' });
    expect(create.status).toBe(201);
    const list2 = await request(app).get('/api/members').set('Authorization', `Bearer ${adminToken}`);
    expect(list2.body.length).toBeGreaterThanOrEqual(1);
  });

  it('consultations create + red flag logic', async () => {
    const members = await request(app).get('/api/members').set('Authorization', `Bearer ${adminToken}`);
    const memberId = members.body[0].id;
    const c = await request(app)
      .post('/api/consultations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ memberId, symptoms: 'chest pain and sweating', severity: 'moderate' });
    expect(c.status).toBe(201);
    expect(c.body.redFlagHit).toBe('CHEST_PAIN');
    expect(c.body.disposition).toBe('emergency');
  });
});
