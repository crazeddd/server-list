import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { createServer, getServer, listServers } from './servers';

describe('backend server client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  test('treats an empty discovery response as a valid empty list', async () => {
    await expect(listServers()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/servers',
      expect.objectContaining({ credentials: 'same-origin' }),
    );
  });

  test('posts listings to the exact collection route', async () => {
    await createServer({
      name: 'Test server',
      network: 'mc.example.com',
      port: 25565,
      description: '',
      banner_url: '',
      region: '',
      tags: [],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/servers',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  test('requests server details using the supplied identifier', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ id: 'server-123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await expect(getServer('server-123')).resolves.toMatchObject({ id: 'server-123' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/servers/server-123',
      expect.objectContaining({ credentials: 'same-origin' }),
    );
  });
});
