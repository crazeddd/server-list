import { cleanup, fireEvent, render, screen } from '@solidjs/testing-library';
import type { JSX } from '@solidjs/web';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@tanstack/solid-router', () => ({
  Link: (props: { children: JSX.Element }) => <a>{props.children}</a>,
}));

import { ServerTile } from './ServerTile';
import type { Server } from '../lib/servers';

describe('server address copy control', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>();

  beforeEach(() => {
    writeText.mockReset();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  function renderTile(port: number) {
    const server: Server = {
      id: 'server-id',
      owner_id: null,
      name: 'Test server',
      network: 'play.example.com',
      game: 'minecraft_java',
      port,
      description: '',
      banner_url: '',
      links: [],
      gallery_urls: [],
      minecraft_version_min: '',
      minecraft_version_max: '',
      minecraft_server_category: 'vanilla',
      minecraft_server_software: 'vanilla',
      region: '',
      tags: [],
      status: 'online',
      online: true,
      players_online: 0,
      players_max: 10,
      last_checked_at: null,
      created_at: '2026-01-01T00:00:00Z',
    };

    render(() => (
      <ServerTile
        server={server}
        isOwner={false}
        canManage={false}
        removePending={false}
        onTagSelect={() => {}}
        onRemove={() => {}}
      />
    ));
  }

  test.each([
    [25565, 'play.example.com'],
    [25566, 'play.example.com:25566'],
  ])('copies the displayed address for port %i', async (port, address) => {
    renderTile(port);
    fireEvent.click(
      screen.getByRole('button', { name: `Copy server address ${address}` }),
    );

    expect(await screen.findByRole('button', { name: 'Server address copied' })).toBeVisible();
    expect(writeText).toHaveBeenCalledWith(address);
  });

  test('returns to the copy icon after five seconds', async () => {
    vi.useFakeTimers();
    renderTile(25565);
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Copy server address play.example.com',
      }),
    );
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();

    expect(
      screen.getByRole('button', { name: 'Server address copied' }),
    ).toBeVisible();

    await vi.advanceTimersByTimeAsync(5000);

    expect(
      screen.getByRole('button', {
        name: 'Copy server address play.example.com',
      }),
    ).toBeVisible();
  });

  test('shows an error when the clipboard write fails', async () => {
    writeText.mockRejectedValueOnce(new Error('Clipboard unavailable'));
    renderTile(25565);
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Copy server address play.example.com',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not copy server address.',
    );
  });
});
