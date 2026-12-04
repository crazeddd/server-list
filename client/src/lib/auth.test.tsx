import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { AuthError, getCurrentUser, login, logout, signup } from './auth';

describe('backend authentication client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  test('sends signup, login, and logout requests with the backend session cookie', async () => {
    await signup({ email: 'user@example.com', password: 'valid-pass-123' });
    await login({ email: 'user@example.com', password: 'valid-pass-123' });
    await logout();

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/v1/auth/signup',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        body: JSON.stringify({ email: 'user@example.com', password: 'valid-pass-123' }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/v1/auth/login',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/v1/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'same-origin' }),
    );
  });

  test('treats an expired session as signed out and surfaces API failures', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));
    await expect(getCurrentUser()).resolves.toBeNull();

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(getCurrentUser()).rejects.toBeInstanceOf(AuthError);
  });
});
