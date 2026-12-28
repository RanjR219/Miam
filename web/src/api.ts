export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// `T` is the type the caller expects back, e.g. api<Kitchen>('/api/kitchen').
// This is a promise to TypeScript, not a runtime check: the API already
// validates every response against the shared TypeBox schema.
export async function api<T>(path: string): Promise<T> {
  const response = await fetch(path);

  // fetch only throws on network failure; a 404 or 500 still "succeeds".
  if (!response.ok) {
    // Our API's error handler sends { message }; anything else (e.g. an HTML
    // page from a proxy) can't be parsed, so fall back to null.
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body?.message ?? response.statusText);
  }

  return response.json() as Promise<T>;
}
