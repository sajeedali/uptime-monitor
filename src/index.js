import { createToken, passwordMatches, readToken, sessionCookie, verifyToken } from './auth.js';
import { addMonitor, checkMonitor, deleteMonitor, getStatus, MAX_MONITORS, runChecks } from './db.js';
import { validateUrl } from './validate.js';

const json = (data, status = 200, headers = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });

async function handleApi(request, env) {
  const { pathname } = new URL(request.url);
  const route = `${request.method} ${pathname}`;

  // Fail closed: without both secrets nobody can log in.
  const configured = Boolean(env.ADMIN_PASSWORD && env.SESSION_SECRET);
  const loggedIn = configured && (await verifyToken(readToken(request), env.SESSION_SECRET));

  // Public, read-only.
  if (route === 'GET /api/status') return json(await getStatus(env.DB));
  if (route === 'GET /api/session') return json({ loggedIn });

  if (route === 'POST /api/login') {
    if (!configured) return json({ error: 'Admin login is not set up.' }, 503);
    const { password } = await readBody(request);
    if (!(await passwordMatches(password, env.ADMIN_PASSWORD, env.SESSION_SECRET))) {
      return json({ error: 'Wrong password.' }, 401);
    }
    const token = await createToken(env.SESSION_SECRET);
    return json({ loggedIn: true }, 200, { 'set-cookie': sessionCookie(request, token) });
  }

  if (route === 'POST /api/logout') {
    return json({ loggedIn: false }, 200, { 'set-cookie': sessionCookie(request, '', 0) });
  }

  // Everything below changes data, so it needs a session.
  if (!loggedIn) return json({ error: 'Please log in.' }, 401);

  if (route === 'POST /api/monitors') {
    const body = await readBody(request);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 60) return json({ error: 'Enter a name (60 characters at most).' }, 400);
    const { url, error } = validateUrl(body.url);
    if (error) return json({ error }, 400);
    const monitor = await addMonitor(env.DB, name, url);
    if (!monitor) return json({ error: `The limit is ${MAX_MONITORS} monitors.` }, 409);
    await checkMonitor(env.DB, monitor); // first result straight away, not at the next cron run
    return json({ id: monitor.id }, 201);
  }

  const match = /^\/api\/monitors\/(\d+)$/.exec(pathname);
  if (request.method === 'DELETE' && match) {
    await deleteMonitor(env.DB, Number(match[1]));
    return json({ ok: true });
  }

  return json({ error: 'Not found.' }, 404);
}

// A missing or broken JSON body becomes {}, which then fails the normal input checks.
async function readBody(request) {
  const body = await request.json().catch(() => null);
  return body ?? {};
}

export default {
  async fetch(request, env) {
    try {
      return await handleApi(request, env);
    } catch (err) {
      console.error(err);
      return json({ error: 'Something went wrong.' }, 500);
    }
  },

  // Cron trigger (see wrangler.jsonc).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runChecks(env.DB));
  },
};
