export const TIMEOUT_MS = 10_000;

// Requests the URL once. A status below 400 counts as up.
export async function checkUrl(url, { fetcher = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const started = Date.now();
  try {
    const response = await fetcher(url, {
      // Redirects are not followed, so a site cannot send the checker to another address.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'uptime-monitor' },
    });
    await response.body?.cancel(); // only the status is needed, not the page
    const ok = response.status < 400;
    return { ok, status: response.status, ms: Date.now() - started, error: ok ? null : `HTTP ${response.status}` };
  } catch (err) {
    const error = err.name === 'TimeoutError' ? 'Timed out' : 'Could not connect';
    return { ok: false, status: null, ms: Date.now() - started, error };
  }
}
