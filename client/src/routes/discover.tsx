import { useMutation, useQuery, useQueryClient } from '@tanstack/solid-query';
import { createFileRoute, Link } from '@tanstack/solid-router';
import { isServer } from '@solidjs/web';
import { For, Show, createSignal } from 'solid-js';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { ServerTile } from '../components/ServerTile';
import { Select } from '../components/ui/Select';
import { currentUserQuery } from '../lib/queries';
import { listServers, removeServer } from '../lib/servers';

export const Route = createFileRoute('/discover')({
  head: () => ({ meta: [{ title: 'Discover servers' }] }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = createSignal('');
  const [tag, setTag] = createSignal('');
  const [region, setRegion] = createSignal('');
  const [status, setStatus] = createSignal('');
  const currentUser = useQuery(currentUserQuery);
  const servers = useQuery(() => {
    const online = () =>
      status() === 'online' ? true : status() === 'offline' ? false : undefined;
    return {
      queryKey: ['servers', search(), tag(), region(), online()],
      enabled: !isServer,
      queryFn: () =>
        listServers({
          q: search().trim() || undefined,
          tag: tag().trim() || undefined,
          region: region().trim() || undefined,
          online: online(),
        }),
    };
  });
  const deleteAction = useMutation(() => ({
    mutationFn: removeServer,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['servers'] }),
  }));

  function clearFilters() {
    setSearch('');
    setTag('');
    setRegion('');
    setStatus('');
  }

  return (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
      <header class="mb-8 flex flex-wrap items-end justify-between gap-5">
        <div class="grid gap-2">
          <p class="text-xs font-bold tracking-[0.18em] text-accent uppercase">Minecraft Java</p>
          <h1 class="text-4xl tracking-tight">Find your next server</h1>
          <p class="max-w-2xl text-ink-muted">
            Browse communities by name, region, tags, live status, and player count. Response times
            are measured from our monitoring location, so your in-game ping may differ.
          </p>
        </div>
        <Link
          class="inline-flex min-h-10 items-center rounded-md bg-accent px-5 font-semibold text-background transition-colors hover:bg-accent-hover"
          to="/servers/new"
        >
          List a server
        </Link>
      </header>

      <section class="mb-8 grid gap-4 rounded-lg border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Filter servers">
        <Input
          label="Search"
          type="search"
          placeholder="Name, address, description"
          value={search()}
          onInput={(event) => setSearch(event.currentTarget.value)}
        />
        <Input
          label="Tag"
          placeholder="survival"
          value={tag()}
          onInput={(event) => setTag(event.currentTarget.value)}
        />
        <Input
          label="Region"
          placeholder="EU"
          value={region()}
          onInput={(event) => setRegion(event.currentTarget.value)}
        />
        <Select
          label="Status"
          value={status()}
          onChange={(event) => setStatus(event.currentTarget.value)}
          options={[
            { label: 'Any status', value: '' },
            { label: 'Online', value: 'online' },
            { label: 'Offline', value: 'offline' },
          ]}
        />
        <div class="sm:col-span-2 lg:col-span-4">
          <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </section>

      <Show when={servers.error}>
        <p class="mb-5 rounded-md border border-danger bg-danger-soft/55 p-3 text-danger" role="alert">
          {servers.error?.message}
        </p>
      </Show>
      <Show when={deleteAction.error}>
        <p class="mb-5 rounded-md border border-danger bg-danger-soft/55 p-3 text-danger" role="alert">
          {deleteAction.error?.message}
        </p>
      </Show>
      <Show when={servers.isPending}>
        <p class="py-12 text-center text-ink-muted" role="status">Loading servers…</p>
      </Show>
      <Show when={!servers.isPending && servers.data?.length === 0}>
        <Card class="grid justify-items-center gap-3 p-10 text-center">
          <h2 class="text-2xl">No servers found</h2>
          <p class="text-ink-muted">Try changing your filters, or be the first to list a server.</p>
          <Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button>
        </Card>
      </Show>
      <section class="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Server listings">
        <For each={servers.data}>
          {(server) => (
            <ServerTile
              server={server}
              isOwner={currentUser.data?.id === server.owner_id}
              canManage={
                currentUser.data?.id === server.owner_id ||
                currentUser.data?.role === 'admin'
              }
              removePending={deleteAction.isPending}
              onTagSelect={setTag}
              onRemove={() => {
                if (window.confirm(`Remove "${server.name}" from the list?`)) {
                  deleteAction.mutate(server.id);
                }
              }}
            />
          )}
        </For>
      </section>
    </main>
  );
}
