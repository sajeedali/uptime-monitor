export const SESSION_SECONDS = 24 * 60 * 60;
const COOKIE = 'session';
const encoder = new TextEncoder();

function importKey(secret) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

const toHex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((pair) => parseInt(pair, 16)));

// Compares two HMACs with crypto.subtle.verify, so the passwords are never compared with ===.
export async function passwordMatches(attempt, password, secret) {
  if (typeof attempt !== 'string') return false;
  const key = await importKey(secret);
  const expected = await crypto.subtle.sign('HMAC', key, encoder.encode(password));
  return crypto.subtle.verify('HMAC', key, expected, encoder.encode(attempt));
}

// Token = "<expiry time>.<signature of the expiry time>".
export async function createToken(secret, now = Date.now()) {
  const expires = String(now + SESSION_SECONDS * 1000);
  const signature = await crypto.subtle.sign('HMAC', await importKey(secret), encoder.encode(expires));
  return `${expires}.${toHex(signature)}`;
}

export async function verifyToken(token, secret, now = Date.now()) {
  const match = /^(\d+)\.([0-9a-f]{64})$/.exec(token ?? '');
  if (!match) return false;
  const [, expires, signature] = match;
  const genuine = await crypto.subtle.verify('HMAC', await importKey(secret), fromHex(signature), encoder.encode(expires));
  return genuine && Number(expires) > now;
}

export function readToken(request) {
  const cookies = request.headers.get('cookie') ?? '';
  return cookies.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
}

// HttpOnly: page scripts cannot read it. SameSite=Strict: other sites cannot send it.
export function sessionCookie(request, token, maxAge = SESSION_SECONDS) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`;
}
