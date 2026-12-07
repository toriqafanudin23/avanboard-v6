import { vi } from 'vitest';

export interface MockReply {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}

type Handler = (body: unknown) => MockReply;

/** Ganti fetch global dengan tabel "METODE /jalur" -> jawaban. Jalur tak terdaftar -> 404. */
export function mockApi(table: Record<string, Handler>) {
  const calls: { key: string; body: unknown }[] = [];
  const fn = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(input)}`;
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    calls.push({ key, body });
    const h = table[key];
    const r = h ? h(body) : { status: 404, body: { error: 'x', code: 'NOT_FOUND' } };
    return Promise.resolve(
      new Response(JSON.stringify(r.body ?? {}), { status: r.status ?? 200, headers: r.headers }),
    );
  });
  vi.stubGlobal('fetch', fn);
  return { calls, count: (key: string) => calls.filter((c) => c.key === key).length };
}

export const USER = { id: '3f0c1d52-9a4e-4c7b-8e21-5d6f7a8b9c0d', email: 'a@b.id', name: 'a' };
export const unauth: MockReply = { status: 401, body: { error: 'x', code: 'UNAUTHENTICATED' } };
