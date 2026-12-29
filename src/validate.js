const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home.arpa'];

// Returns { url } when the address is safe to check, or { error } with a message.
export function validateUrl(input) {
  if (typeof input !== 'string' || input.length > 500) return { error: 'Enter a URL (500 characters at most).' };

  let url;
  try {
    url = new URL(input.trim());
  } catch {
    return { error: 'That is not a valid URL.' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { error: 'Only http and https URLs are allowed.' };
  if (url.username || url.password) return { error: 'URLs with a username or password are not allowed.' };
  if (url.port) return { error: 'Only the standard ports (80 and 443) are allowed.' };

  // URL() already lower-cases the host and rewrites forms such as http://2130706433 to 127.0.0.1.
  const host = url.hostname.replace(/\.+$/, '');
  const isIpAddress = host.startsWith('[') || /^\d+\.\d+\.\d+\.\d+$/.test(host);
  if (isIpAddress) return { error: 'Use a domain name, not an IP address.' };
  if (!host.includes('.') || BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return { error: 'Local and private addresses are not allowed.' };
  }

  return { url: url.href };
}
