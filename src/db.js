import { checkUrl } from './check.js';

export const MAX_MONITORS = 10;
const HISTORY_SIZE = 60;
const DAY = 24 * 60 * 60 * 1000;

// Saves one check result and opens or closes the incident to match.
export async function recordCheck(db, monitorId, result, now = Date.now()) {
  const saveCheck = db
    .prepare('INSERT INTO checks (monitor_id, ok, status, ms, error, checked_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(monitorId, result.ok ? 1 : 0, result.status, result.ms, result.error, now);

  const updateIncident = result.ok
    ? // Up: close the open incident, if there is one.
      db.prepare('UPDATE incidents SET ended_at = ? WHERE monitor_id = ? AND ended_at IS NULL').bind(now, monitorId)
    : // Down: open an incident, unless one is already open (the unique index makes OR IGNORE skip it).
      db.prepare('INSERT OR IGNORE INTO incidents (monitor_id, started_at, reason) VALUES (?, ?, ?)')
        .bind(monitorId, now, result.error);

  await db.batch([saveCheck, updateIncident]); // both succeed or neither does
}

export async function checkMonitor(db, monitor, options) {
  const result = await checkUrl(monitor.url, options);
  await recordCheck(db, monitor.id, result);
}

// Called by the cron trigger: check every monitor at the same time, then delete old rows.
export async function runChecks(db, options) {
  const { results: monitors } = await db.prepare('SELECT id, url FROM monitors').all();
  // allSettled: one failure (for example a monitor deleted mid-check) does not stop the others.
  const outcomes = await Promise.allSettled(monitors.map((monitor) => checkMonitor(db, monitor, options)));
  outcomes.filter((o) => o.status === 'rejected').forEach((o) => console.error(o.reason));

  await db.prepare('DELETE FROM checks WHERE checked_at < ?').bind(Date.now() - 7 * DAY).run();
}

// Inserts only while under the limit. One statement, so two requests cannot both slip past it.
export async function addMonitor(db, name, url) {
  return db
    .prepare(
      `INSERT INTO monitors (name, url, created_at)
       SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM monitors) < ?
       RETURNING id, url`,
    )
    .bind(name, url, Date.now(), MAX_MONITORS)
    .first(); // null when the limit is reached
}

export async function deleteMonitor(db, id) {
  await db.prepare('DELETE FROM monitors WHERE id = ?').bind(id).run(); // checks and incidents go too
}

// Everything the status page shows. Only the host name is sent, not the full URL.
export async function getStatus(db, now = Date.now()) {
  const { results: monitors } = await db.prepare('SELECT id, name, url FROM monitors ORDER BY id').all();

  const list = await Promise.all(
    monitors.map(async ({ id, name, url }) => {
      const { results: recent } = await db
        .prepare('SELECT ok, status, ms, error, checked_at FROM checks WHERE monitor_id = ? ORDER BY checked_at DESC, id DESC LIMIT ?')
        .bind(id, HISTORY_SIZE)
        .all();
      const day = await db
        .prepare(`SELECT AVG(ok) * 100 AS uptime, COUNT(*) AS checks,
                  AVG(CASE WHEN ok = 1 THEN ms END) AS avg,
                  MIN(CASE WHEN ok = 1 THEN ms END) AS fastest,
                  MAX(CASE WHEN ok = 1 THEN ms END) AS slowest
           FROM checks WHERE monitor_id = ? AND checked_at >= ?`)
        .bind(id, now - DAY)
        .first();
      return { id, name, host: new URL(url).host, ...day, history: recent.reverse() };
    }),
  );

  const { results: incidents } = await db
    .prepare(
      `SELECT incidents.id, monitors.name, started_at, ended_at, reason
       FROM incidents JOIN monitors ON monitors.id = incidents.monitor_id
       ORDER BY started_at DESC LIMIT 20`,
    )
    .all();

  return { monitors: list, incidents, maxMonitors: MAX_MONITORS };
}
