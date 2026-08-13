import { describe, it, expect, beforeEach } from 'vitest';
import { mockRules, findMockRule } from '../src/middleware/logger';

const URL = 'https://api.example.com/users';

describe('findMockRule — proxy lookup (regression for method:url vs id key mismatch)', () => {
  beforeEach(() => {
    mockRules.clear();
    mockRules.set('1', { id: '1', method: 'GET', url: URL, enabled: true });
    mockRules.set('2', { id: '2', method: 'POST', url: URL, enabled: true });
    mockRules.set('3', { id: '3', method: 'GET', url: URL, enabled: false }); // 停用
    mockRules.set('4', { id: '4', method: '*', url: 'https://api.example.com/any', enabled: true });
    mockRules.set('5', { id: '5', method: 'GET', url: 'https://api.example.com/disabled-only', enabled: false });
  });

  it('matches by method + url (rules are keyed by id in the store)', () => {
    expect(findMockRule('GET', URL).id).toBe('1');
    expect(findMockRule('POST', URL).id).toBe('2');
  });

  it('skips disabled rules', () => {
    // 規則 5 是唯一符合的規則但已停用
    expect(findMockRule('GET', 'https://api.example.com/disabled-only')).toBeNull();
  });

  it('honors the "*" method wildcard', () => {
    expect(findMockRule('DELETE', 'https://api.example.com/any').id).toBe('4');
  });

  it('returns null when nothing matches', () => {
    expect(findMockRule('GET', 'https://api.example.com/missing')).toBeNull();
  });
});
