import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkUrl } from '../src/check.js';

const respond = (status) => async () => new Response(status === 204 ? null : 'body', { status });

test('2xx and 3xx count as up', async () => {
  for (const status of [200, 204, 301]) {
    const result = await checkUrl('https://example.com', { fetcher: respond(status) });
    assert.equal(result.ok, true);
    assert.equal(result.status, status);
    assert.equal(result.error, null);
  }
});

test('4xx and 5xx count as down', async () => {
  for (const status of [404, 500]) {
    const result = await checkUrl('https://example.com', { fetcher: respond(status) });
    assert.equal(result.ok, false);
    assert.equal(result.error, `HTTP ${status}`);
  }
});

test('redirects are not followed', async () => {
  let options;
  await checkUrl('https://example.com', {
    fetcher: async (url, o) => {
      options = o;
      return new Response(null);
    },
  });
  assert.equal(options.redirect, 'manual');
});

test('a connection error is reported', async () => {
  const fetcher = async () => {
    throw new TypeError('fetch failed');
  };
  const result = await checkUrl('https://example.com', { fetcher });
  assert.deepEqual([result.ok, result.status, result.error], [false, null, 'Could not connect']);
});

test('a slow site times out', async () => {
  // This fake never answers; it only rejects when the abort signal fires.
  const fetcher = (url, { signal }) =>
    new Promise((resolve, reject) => {
      const keepAlive = setTimeout(() => {}, 1000);
      signal.addEventListener('abort', () => {
        clearTimeout(keepAlive);
        reject(signal.reason);
      });
    });
  const result = await checkUrl('https://example.com', { fetcher, timeoutMs: 20 });
  assert.equal(result.error, 'Timed out');
});
