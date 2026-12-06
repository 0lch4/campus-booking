const TOKEN_KEY = "token";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be blocked, e.g. in private mode. Login then lasts until reload.
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** Called when a request with a token gets 401, e.g. after the token expired. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

type ValidationIssue = { loc: (string | number)[]; msg: string };

function errorMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    // FastAPI validation errors, e.g. "password: String should have at least 8 characters"
    return (detail as ValidationIssue[])
      .map((issue) => {
        const field = issue.loc.at(-1);
        const message = issue.msg.replace(/^Value error, /, "");
        // Errors about the whole body (e.g. from a model validator) have no field name
        return field === "body" ? message : `${field}: ${message}`;
      })
      .join("\n");
  }
  return `Request failed (${status})`;
}

/** Message to show the user for an error thrown by api(). */
export function errorText(error: unknown): string {
  return error instanceof ApiError ? error.message : "Can't reach the server";
}

type RequestOptions = { method?: string; body?: unknown };

export async function api<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const body: unknown =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.();
    throw new ApiError(response.status, errorMessage(body, response.status));
  }
  return body as T;
}
