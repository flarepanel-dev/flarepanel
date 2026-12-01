import { describe, expect, test } from 'bun:test';
import {
  buildSnippet,
  cleanUrl,
  defaultSettings,
  installedClientId,
  isValidClientId,
} from './snippet.ts';

describe('buildSnippet', () => {
  test('hosted defaults: no apiUrl, default script', () => {
    const html = buildSnippet({ ...defaultSettings, clientId: 'abc-123' });
    expect(html).toContain('"clientId":"abc-123"');
    expect(html).toContain('"trackScreenViews":true');
    expect(html).not.toContain('apiUrl');
    expect(html).toContain(
      '<script src="https://flarepanel.dev/op1.js" defer async></script>'
    );
    expect(installedClientId(html)).toBe('abc-123');
  });

  test('self-hosted adds apiUrl and custom script', () => {
    const html = buildSnippet({
      ...defaultSettings,
      clientId: 'x',
      apiUrl: 'https://stats.example.com/api/',
      scriptUrl: 'https://stats.example.com/op1.js',
      trackOutgoingLinks: false,
    });
    expect(html).toContain('"apiUrl":"https://stats.example.com/api"');
    expect(html).toContain('"trackOutgoingLinks":false');
    expect(html).toContain('src="https://stats.example.com/op1.js"');
  });

  test('rejects bad client IDs', () => {
    expect(() =>
      buildSnippet({ ...defaultSettings, clientId: '"></script>' })
    ).toThrow();
    expect(isValidClientId('')).toBe(false);
  });

  test('bad URLs fall back to defaults', () => {
    expect(cleanUrl('javascript:alert(1)')).toBeNull();
    const html = buildSnippet({
      ...defaultSettings,
      clientId: 'x',
      apiUrl: 'nope',
    });
    expect(html).not.toContain('apiUrl');
  });

  test('ignores snippets from other tools', () => {
    expect(installedClientId('<script>{"clientId":"x"}</script>')).toBeNull();
    expect(installedClientId(null)).toBeNull();
  });
});
