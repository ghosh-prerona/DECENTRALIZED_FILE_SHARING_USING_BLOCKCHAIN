import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

// These cases are rejected before any database access, so no PostgreSQL is required.
process.env.JWT_SECRET = 'integration-test-secret';
const { default: app } = await import('../../src/app.js');

const protectedRoutes = [
  ['get', '/api/auth/me'], ['get', '/api/files'], ['post', '/api/files/upload'],
  ['get', '/api/files/3f2b8c1e-5d4a-4e6b-9c7d-0a1b2c3d4e5f/download'],
  ['delete', '/api/files/3f2b8c1e-5d4a-4e6b-9c7d-0a1b2c3d4e5f'],
  ['get', '/api/audit/me'], ['get', '/api/governance/proposals'], ['post', '/api/governance/proposals']
];

for (const [method, url] of protectedRoutes) {
  test(`${method.toUpperCase()} ${url} requires authentication`, async () => {
    assert.equal((await request(app)[method](url)).status, 401);
  });
}

test('garbage and wrongly-signed bearer tokens are rejected', async () => {
  assert.equal((await request(app).get('/api/files').set('Authorization', 'Bearer garbage')).status, 401);
  const { default: jwt } = await import('jsonwebtoken');
  const forged = jwt.sign({ id: 'x' }, 'wrong-secret');
  assert.equal((await request(app).get('/api/files').set('Authorization', `Bearer ${forged}`)).status, 401);
});

test('register validates input before touching the database', async () => {
  const bad = [
    {}, { name: 'a', email: 'a@b.co' }, { name: 'a', email: 'not-an-email', password: 'longenough' },
    { name: 'a', email: 'a@b.co', password: 'short' }, { name: 'a', email: ['x'], password: 'longenough' },
    { name: 'a'.repeat(101), email: 'a@b.co', password: 'longenough' }
  ];
  for (const body of bad) {
    const r = await request(app).post('/api/auth/register').send(body);
    assert.equal(r.status, 400, JSON.stringify(body));
  }
});

test('malformed JSON yields 400, not 500', async () => {
  const r = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
  assert.equal(r.status, 400);
  assert.equal(r.body.message, 'Malformed JSON body.');
});
