import { describe, it, expect } from 'vitest';
import { parseJSObject, parseFromURL } from '../src/utils/requestParser';

describe('parseJSObject — safe AST evaluator (no eval)', () => {
  it('parses plain object literals', () => {
    expect(parseJSObject('{name: "test", age: 30}')).toEqual({ name: 'test', age: 30 });
  });

  it('parses nested arrays/objects and negative numbers', () => {
    expect(parseJSObject('{a: [1, 2, {b: 3}], neg: -5}')).toEqual({ a: [1, 2, { b: 3 }], neg: -5 });
  });

  it('parses quoted keys', () => {
    expect(parseJSObject('{"content-type": "application/json"}')).toEqual({ 'content-type': 'application/json' });
  });

  // ===== RCE 回歸測試：以前使用 new Function() 會在 Node 全域執行任意程式碼 =====

  it('rejects member access (process.env)', () => {
    const r = parseJSObject('{x: process.env}');
    expect(r._parseError).toBeDefined();
  });

  it('rejects call expressions (require)', () => {
    const r = parseJSObject('{x: require("child_process").execSync("id")}');
    expect(r._parseError).toBeDefined();
  });

  it('rejects immediately-invoked function expressions', () => {
    const r = parseJSObject('{x: (function(){ return 1 })()}');
    expect(r._parseError).toBeDefined();
  });

  it('rejects arrow functions', () => {
    const r = parseJSObject('{x: () => 1}');
    expect(r._parseError).toBeDefined();
  });
});

describe('parseFromURL', () => {
  it('parses protocol, host, path and query params', () => {
    const r = parseFromURL('https://api.example.com/users?page=1&limit=10');
    expect(r.protocol).toBe('https');
    expect(r.host).toBe('api.example.com');
    expect(r.path).toBe('/users');
    expect(r.queryParams).toEqual({ page: '1', limit: '10' });
  });

  it('detects and parses XML in a query string (ROWSET/ROW)', () => {
    const xml = encodeURIComponent('<ROWSET><ROW><ID>1</ID><NAME>abc</NAME></ROW></ROWSET>');
    const r = parseFromURL(`https://api.example.com/save?TxnData=${xml}`);
    expect(r.parsedXML).toBeTruthy();
    expect(r.parsedXML.rows).toHaveLength(1);
    expect(r.parsedXML.rows[0]).toEqual({ ID: '1', NAME: 'abc' });
  });

  it('throws on invalid URL', () => {
    expect(() => parseFromURL('not-a-url')).toThrow();
  });
});
