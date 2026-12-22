import { describe, expect, it } from 'bun:test';
import { withoutTrailingSlash } from './request-path';

const BASE = 'https://api.example.com';

describe('withoutTrailingSlash', () => {
  it('gives the edge checks the path the router answers', () => {
    for (const path of ['/misc/stats', '/metrics', '/track', '/mcp']) {
      for (const slashes of ['/', '//']) {
        const request = new Request(`${BASE}${path}${slashes}?a=1`);
        expect(withoutTrailingSlash(request).url).toBe(`${BASE}${path}?a=1`);
      }
    }
  });

  it('keeps the method, headers and body', async () => {
    const request = withoutTrailingSlash(
      new Request(`${BASE}/track/`, {
        method: 'POST',
        headers: { 'x-test': 'yes' },
        body: '{"type":"track"}',
      })
    );
    expect(request.method).toBe('POST');
    expect(request.headers.get('x-test')).toBe('yes');
    expect(await request.text()).toBe('{"type":"track"}');
  });

  it('leaves the root and other paths alone', () => {
    for (const path of ['/', '/track']) {
      const request = new Request(`${BASE}${path}`);
      expect(withoutTrailingSlash(request)).toBe(request);
    }
  });
});
