import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createToken, passwordMatches, SESSION_SECONDS, verifyToken } from '../src/auth.js';
import worker from '../src/index.js';
import { createDb } from './fake-d1.js';

const env = () => ({ DB: createDb(), ADMIN_PASSWORD: 'test-password', SESSION_SECRET: 'test-secret' });

const call = (e, path, { method = 'GET', body, cookie } = {}) =>
  worker.fetch(
    new Request(`https://status.example.com${path}`, {
      method,
      headers: cookie ? { cookie } : {},
      body: body && JSON.stringify(body),
    }),
    e,
  );

test('only the right password matches', async () => {
  assert.equal(await passwordMatches('abc', 'abc', 's'), true);
  assert.equal(await passwordMatches('abd', 'abc', 's'), false);
  assert.equal(await passwordMatches(undefined, 'abc', 's'), false);
});

test('a token is valid until it expires', async () => {
  const token = await createToken('secret', 0);
  assert.equal(await verifyToken(token, 'secret', 1000), true);
  assert.equal(await verifyToken(token, 'secret', SESSION_SECONDS * 1000 + 1), false);
});

test('a changed, foreign or missing token is rejected', async () => {
  const token = await createToken('secret');
  const [expires, signature] = token.split('.');
  assert.equal(await verifyToken(`${Number(expires) + 1}.${signature}`, 'secret'), false);
  assert.equal(await verifyToken(token, 'other-secret'), false);
  assert.equal(await verifyToken(undefined, 'secret'), false);
  assert.equal(await verifyToken('nonsense', 'secret'), false);
});

test('changes need a session; reading the status does not', async () => {
  const e = env();
  assert.equal((await call(e, '/api/status')).status, 200);
  assert.equal((await call(e, '/api/monitors', { method: 'POST', body: { name: 'a', url: 'https://example.com' } })).status, 401);
  assert.equal((await call(e, '/api/monitors/1', { method: 'DELETE' })).status, 401);
  assert.equal((await call(e, '/api/monitors/1', { method: 'DELETE', cookie: 'session=fake' })).status, 401);
});

test('login sets a safe cookie that unlocks changes', async () => {
  const e = env();
  assert.equal((await call(e, '/api/login', { method: 'POST', body: { password: 'wrong' } })).status, 401);
  const login = await call(e, '/api/login', { method: 'POST', body: { password: 'test-password' } });
  const setCookie = login.headers.get('set-cookie');
  assert.match(setCookie, /HttpOnly; SameSite=Strict; .*Secure/);
  const cookie = setCookie.split(';')[0];
  assert.equal((await call(e, '/api/monitors/1', { method: 'DELETE', cookie })).status, 200);
  const bad = await call(e, '/api/monitors', { method: 'POST', cookie, body: { name: 'a', url: 'http://localhost' } });
  assert.equal(bad.status, 400);
});

test('login is refused when the secrets are not set', async () => {
  const response = await call({ DB: createDb() }, '/api/login', { method: 'POST', body: { password: '' } });
  assert.equal(response.status, 503);
});
