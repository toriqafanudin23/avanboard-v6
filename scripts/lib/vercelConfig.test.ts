import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EMBED_HOSTS } from '../../packages/shared/src/embed';

interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}
interface VercelConfig {
  services: Record<string, { root: string }>;
  rewrites: { source: string; destination: { service: string } }[];
  schedules: Record<string, { path?: string; requestMethod?: string }>;
  headers: HeaderRule[];
}

const config = JSON.parse(
  readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'),
) as VercelConfig;

const header = (source: string, key: string) =>
  config.headers.find((h) => h.source === source)?.headers.find((h) => h.key === key)?.value;

const csp = header('/(.*)', 'Content-Security-Policy') ?? '';
const directive = (name: string) =>
  csp
    .split(';')
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${name} `) || d === name);

describe('CSP di vercel.json', () => {
  it('ada dan ketat', () => {
    expect(directive('script-src')).toBe("script-src 'self'");
    expect(directive('style-src')).toBe("style-src 'self'");
    expect(directive('object-src')).toBe("object-src 'none'");
    expect(directive('base-uri')).toBe("base-uri 'none'");
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(directive('form-action')).toBe("form-action 'self'");
  });

  it("tidak ada 'unsafe-eval'; 'unsafe-inline' hanya di style-src-attr", () => {
    expect(csp).not.toContain('unsafe-eval');
    const inline = csp.split(';').filter((d) => d.includes('unsafe-inline'));
    expect(inline.map((d) => d.trim().split(' ')[0])).toEqual(['style-src-attr']);
  });

  it('frame-src sinkron dengan daftar putih embed di shared', () => {
    const hosts = (directive('frame-src') ?? '')
      .split(' ')
      .slice(1)
      .map((u) => new URL(u).hostname);
    expect(hosts.length).toBeGreaterThan(0);
    for (const h of hosts) expect(Object.keys(EMBED_HOSTS)).toContain(h);
  });
});

describe('routing dan header lain', () => {
  it('/api/* ke backend lebih dulu, sisanya ke frontend', () => {
    expect(config.rewrites[0]).toEqual({ source: '/api/(.*)', destination: { service: 'backend' } });
    expect(config.rewrites.at(-1)?.destination.service).toBe('frontend');
  });

  it('tautan sensitif tidak membocorkan Referer dan tidak diindeks', () => {
    expect(header('/s/(.*)', 'Referrer-Policy')).toBe('no-referrer');
    expect(header('/s/(.*)', 'X-Robots-Tag')).toBe('noindex');
    expect(header('/masuk/(.*)', 'Referrer-Policy')).toBe('no-referrer');
  });

  it('API tidak di-cache', () => {
    expect(header('/api/(.*)', 'Cache-Control')).toBe('no-store');
  });

  it('pekerjaan harian mengarah ke jalur internal dengan POST', () => {
    const job = config.schedules.cleanup;
    expect(job?.path).toBe('/api/jobs/cleanup');
    expect(job?.requestMethod).toBe('POST');
  });
});
