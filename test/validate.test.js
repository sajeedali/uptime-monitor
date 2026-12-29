import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateUrl } from '../src/validate.js';

test('normal websites are accepted and tidied', () => {
  assert.equal(validateUrl(' https://Example.com ').url, 'https://example.com/');
  assert.equal(validateUrl('http://sub.example.co.uk/health?x=1').url, 'http://sub.example.co.uk/health?x=1');
});

test('unsafe or broken addresses are rejected', () => {
  const rejected = [
    '', 'example.com', 'ftp://example.com', 'file:///etc/passwd', 'javascript:alert(1)',
    'http://localhost', 'http://localhost./', 'http://app.localhost', 'http://printer.local',
    'http://db.internal', 'http://router', 'http://127.0.0.1', 'http://2130706433', 'http://0x7f.1',
    'http://10.0.0.5', 'http://169.254.169.254/latest/meta-data', 'http://8.8.8.8', 'http://[::1]/',
    'https://user:pass@example.com', 'https://example.com:8080', `https://example.com/${'a'.repeat(500)}`,
    null, 42,
  ];
  for (const input of rejected) assert.ok(validateUrl(input).error, `should reject ${input}`);
});
