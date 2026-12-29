import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonitor, deleteMonitor, getStatus, MAX_MONITORS, recordCheck, runChecks } from '../src/db.js';
import { createDb } from './fake-d1.js';

const up = { ok: true, status: 200, ms: 50, error: null };
const down = { ok: false, status: 500, ms: 80, error: 'HTTP 500' };
const incidentsOf = async (db) => (await db.prepare('SELECT * FROM incidents ORDER BY id').all()).results;

async function setup() {
  const db = createDb();
  const monitor = await addMonitor(db, 'Shop', 'https://shop.example.com/health?key=abc');
  return { db, id: monitor.id };
}

test('a failed check opens one incident, however many failures follow', async () => {
  const { db, id } = await setup();
  await recordCheck(db, id, down, 1000);
  await recordCheck(db, id, down, 2000);
  const incidents = await incidentsOf(db);
  assert.equal(incidents.length, 1);
  assert.deepEqual([incidents[0].started_at, incidents[0].ended_at], [1000, null]);
});

test('the next good check closes it, and a later failure opens a new one', async () => {
  const { db, id } = await setup();
  await recordCheck(db, id, down, 1000);
  await recordCheck(db, id, up, 2000);
  await recordCheck(db, id, up, 3000);
  await recordCheck(db, id, down, 4000);
  const incidents = await incidentsOf(db);
  assert.equal(incidents.length, 2);
  assert.equal(incidents[0].ended_at, 2000); // not moved by the second good check
  assert.equal(incidents[1].ended_at, null);
});

test('a good check with no open incident creates nothing', async () => {
  const { db, id } = await setup();
  await recordCheck(db, id, up);
  assert.equal((await incidentsOf(db)).length, 0);
});

test('status shows the host only, the uptime and history oldest first', async () => {
  const { db, id } = await setup();
  const now = Date.now();
  await recordCheck(db, id, up, now - 2000);
  await recordCheck(db, id, down, now - 1000);
  const { monitors, incidents } = await getStatus(db, now);
  assert.equal(monitors[0].host, 'shop.example.com');
  assert.equal(JSON.stringify(monitors).includes('key=abc'), false);
  assert.equal(monitors[0].uptime, 50);
  assert.equal(monitors[0].checks, 2);
  // Failed checks do not count towards the response times.
  assert.equal(monitors[0].avg, monitors[0].history[0].ms);
  assert.deepEqual(monitors[0].history.map((c) => c.ok), [1, 0]);
  assert.equal(incidents[0].name, 'Shop');
});

test('monitors are capped', async () => {
  const db = createDb();
  for (let i = 0; i < MAX_MONITORS; i++) assert.ok(await addMonitor(db, `m${i}`, 'https://example.com'));
  assert.equal(await addMonitor(db, 'one too many', 'https://example.com'), null);
});

test('removing a monitor removes its checks and incidents', async () => {
  const { db, id } = await setup();
  await recordCheck(db, id, down);
  await deleteMonitor(db, id);
  assert.equal((await incidentsOf(db)).length, 0);
  assert.equal((await db.prepare('SELECT * FROM checks').all()).results.length, 0);
});

test('runChecks checks every monitor and deletes checks older than 7 days', async () => {
  const { db, id } = await setup();
  await addMonitor(db, 'Blog', 'https://blog.example.com');
  await recordCheck(db, id, up, Date.now() - 8 * 24 * 60 * 60 * 1000);
  await runChecks(db, { fetcher: async () => new Response(null, { status: 503 }) });
  assert.equal((await db.prepare('SELECT * FROM checks').all()).results.length, 2);
  assert.equal((await incidentsOf(db)).length, 2);
});
