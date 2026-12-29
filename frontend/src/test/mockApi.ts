import { vi } from "vitest";

type Reply = { status?: number; body?: unknown };
type Handler = Reply | ((body: unknown) => Reply);

/**
 * Stubs fetch with fixed replies, keys are "METHOD /path?query" without /api.
 * Returns the mock, so tests can check which requests were sent.
 */
export function mockApi(routes: Record<string, Handler>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url.replace(/^\/api/, "")}`;
    const handler = routes[key];
    if (!handler) throw new Error(`Unexpected request: ${key}`);
    const body = init?.body ? JSON.parse(init.body as string) : undefined;
    const reply = typeof handler === "function" ? handler(body) : handler;
    const status = reply.status ?? 200;
    return new Response(status === 204 ? null : JSON.stringify(reply.body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Keys of the requests sent so far, e.g. "POST /auth/login". */
export function requests(fetchMock: ReturnType<typeof mockApi>): string[] {
  return fetchMock.mock.calls.map(
    ([url, init]) => `${init?.method ?? "GET"} ${url.replace(/^\/api/, "")}`,
  );
}
