import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.JWT_SECRET = 'integration-test-secret';
const { default: app } = await import('../../src/app.js');

test('GET /health returns service state without secrets', async () => {
  const r = await request(app).get('/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.status, 'ok');
  assert.equal(JSON.stringify(r.body).includes('JWT'), false);
});

test('GET /metrics exposes Prometheus metrics', async () => {
  const r = await request(app).get('/metrics');
  assert.equal(r.status, 200);
  assert.match(r.text, /http_requests_total/);
});

test('/metrics requires the bearer token when METRICS_TOKEN is set', async () => {
  process.env.METRICS_TOKEN = 'm-token';
  try {
    assert.equal((await request(app).get('/metrics')).status, 401);
    assert.equal((await request(app).get('/metrics').set('Authorization', 'Bearer m-token')).status, 200);
  } finally { delete process.env.METRICS_TOKEN; }
});

test('unknown route returns JSON 404', async () => {
  const r = await request(app).get('/missing');
  assert.equal(r.status, 404);
  assert.equal(r.body.message, 'Route not found.');
});

test('security headers are set and x-powered-by is hidden', async () => {
  const r = await request(app).get('/health');
  assert.equal(r.headers['x-powered-by'], undefined);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.ok(r.headers['x-request-id']);
});
