import { describe, it, expect } from 'vitest';
import { generateSimilar, validateVariation } from '../src/utils/mockGenerator';

const baseRule = {
  id: 'rule_base',
  method: 'GET',
  url: 'https://api.example.com/arrival/list',
  description: 'GET /arrival/list',
  response: { status: 'success' },
  statusCode: 200,
  enabled: true
};

describe('generateSimilar — literal string replace (no regex)', () => {
  it('replaces literal substrings in the URL', () => {
    const [r] = generateSimilar(baseRule, [{ replace: 'arrival', with: 'departure' }]);
    expect(r.url).toBe('https://api.example.com/departure/list');
  });

  it('does not interpret regex metacharacters (ReDoS / accidental matching)', () => {
    const [r] = generateSimilar(
      { ...baseRule, url: 'https://api.example.com/a.b/c' },
      [{ replace: 'a.b', with: 'X' }]
    );
    // 字面比對：'a.b' 只匹配 'a.b'，不會把 'aXb' 當成匹配（正則的 '.' 會）
    expect(r.url).toBe('https://api.example.com/X/c');
  });

  it('overrides status code and response', () => {
    const [r] = generateSimilar(baseRule, [
      { statusCode: 404, responseOverride: { status: 'error' } }
    ]);
    expect(r.statusCode).toBe(404);
    expect(r.response.status).toBe('error');
  });
});

describe('validateVariation', () => {
  it('flags a replacement string not present in the URL', () => {
    const r = validateVariation(baseRule, { replace: 'nope', with: 'x' });
    expect(r.valid).toBe(false);
  });

  it('accepts a valid literal replacement', () => {
    const r = validateVariation(baseRule, { replace: 'arrival', with: 'departure' });
    expect(r.valid).toBe(true);
  });

  it('rejects an invalid HTTP method', () => {
    const r = validateVariation(baseRule, { method: 'FETCH' });
    expect(r.valid).toBe(false);
  });
});
