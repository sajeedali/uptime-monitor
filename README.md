# Uptime monitor

Watches your own websites. A Cloudflare Worker requests each URL every 5 minutes, stores the result in D1, and opens an incident when a site stops answering. A React page shows the current state, recent history and incidents. Anyone can read it; adding and removing monitors needs a password.

![Status page](docs/status-desktop.png)

The screenshots use made-up data. Mobile: [status](docs/status-mobile.png), [admin](docs/admin-mobile.png). Desktop: [admin](docs/admin-desktop.png).

## Run it locally

Needs Node 22.13 or newer. No Cloudflare account is needed.

```sh
npm install
cp .dev.vars.example .dev.vars   # then fill in both values
npm run migrate:local
npm run dev                      # http://localhost:8787
npm test
```

`SESSION_SECRET` should be long and random, for example the output of `openssl rand -hex 32`.

Cron does not fire by itself in local development. To run a check by hand:

```sh
curl http://localhost:8787/cdn-cgi/handler/scheduled
```

`npm run dev` builds the React app once. Run it again after changing the front end.

## Deploy

```sh
npx wrangler login
npx wrangler d1 create uptime-monitor        # copy the printed id into wrangler.jsonc
npx wrangler d1 migrations apply uptime-monitor --remote
npm run build
npx wrangler deploy
npx wrangler secret put ADMIN_PASSWORD       # use a long password
npx wrangler secret put SESSION_SECRET
```

## Design choices

- **One Worker** serves the API, the built React files and the cron job.
- **Incidents are handled in SQL.** A unique index allows one open incident per monitor. A failed check inserts with `INSERT OR IGNORE`; a good check closes whatever is open.
- **Sessions have no table.** The cookie holds an expiry time signed with HMAC. It is `HttpOnly`, `SameSite=Strict`, and `Secure` on https.
- **Abuse limits:** only http and https on the standard ports; no IP addresses, `localhost` or local suffixes; redirects are not followed; 10 second timeout; at most 10 monitors.
- **The public page shows host names only**, not full URLs, so a token in a query string stays private.
- **Tests run the real SQL** against Node's built-in SQLite through a small D1 stand-in.

## Limits

- One failed check opens an incident. There is no retry, so a short network problem counts.
- No email or chat alerts.
- No limit on login attempts.
- A public domain name that resolves to a private address is not detected; only the URL text is checked.
- Logging out clears the cookie in that browser. A copied cookie stays valid until it expires (24 hours). Changing `SESSION_SECRET` ends all sessions.
- Checks run from Cloudflare's network, not from several chosen regions.
- History is kept for 7 days. The page shows the last 60 checks and the 20 newest incidents.

## Licence

MIT
