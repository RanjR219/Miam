import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './api.ts';

// Replace the global fetch with a fake that always answers `response`.
function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the parsed JSON when the response is ok', async () => {
    const fetchMock = mockFetch(Response.json({ id: 1, name: 'Our kitchen' }));

    const kitchen = await api('/api/kitchen');

    expect(fetchMock).toHaveBeenCalledWith('/api/kitchen');
    expect(kitchen).toEqual({ id: 1, name: 'Our kitchen' });
  });

  it("throws an ApiError with the status and the API's message", async () => {
    mockFetch(Response.json({ message: 'Kitchen not found' }, { status: 404 }));

    const error = await api('/api/kitchen').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: 'Kitchen not found' });
  });

  it('falls back to the status text when the error body is not JSON', async () => {
    mockFetch(new Response('<h1>Bad Gateway</h1>', { status: 502, statusText: 'Bad Gateway' }));

    const error = await api('/api/kitchen').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, message: 'Bad Gateway' });
  });
});
