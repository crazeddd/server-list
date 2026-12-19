import { useQuery } from '@tanstack/solid-query';
import {
  createFileRoute,
  Link,
  Outlet,
  useLocation,
} from '@tanstack/solid-router';
import { isServer } from '@solidjs/web';
import { createSignal, For, Show } from 'solid-js';

import { Badge } from '../../components/ui/Badge';
import { Breadcrumbs } from '../../components/Breadcrumbs';
import { Icon } from '../../components/ui/Icon';
import { currentUserQuery } from '../../lib/queries';
import { getServer } from '../../lib/servers';

export const Route = createFileRoute('/servers/$serverId')({
  head: () => ({ meta: [{ title: 'Server details' }] }),
  component: ServerDetailsPage,
});

function ServerDetailsPage() {
  const params = Route.useParams();
  const location = useLocation();
  const [activeTab, setActiveTab] = createSignal<'about' | 'gallery'>('about');
  let aboutTab!: HTMLButtonElement;
  let galleryTab!: HTMLButtonElement;
  const isEditRoute = () => location().pathname.endsWith('/edit');
  const currentUser = useQuery(currentUserQuery);
  const server = useQuery(() => {
    const { serverId } = params();
    return {
      queryKey: ['server', serverId],
      enabled: !isServer && !isEditRoute(),
      queryFn: () => getServer(serverId),
      retry: false,
    };
  });

  function handleTabKeyDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const nextTab = activeTab() === 'about' ? 'gallery' : 'about';
    setActiveTab(nextTab);
    (nextTab === 'about' ? aboutTab : galleryTab).focus();
  }

  const detailsPage = (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
      <Show when={server.isPending}>
        <p class="py-12 text-center text-ink-muted" role="status">Loading server…</p>
      </Show>
      <Show when={server.error}>
        <section class="mx-auto grid max-w-xl gap-4 py-12 text-center">
          <h1 class="text-3xl">Server unavailable</h1>
          <p class="text-ink-muted">{server.error?.message}</p>
          <Link class="font-semibold text-accent underline" to="/discover">
            Back to discovery
          </Link>
        </section>
      </Show>
      <Show when={server.data}>
        {(serverData) => {
          const item = serverData();
          const address = `${item.network}${item.port !== 25565 ? `:${item.port}` : ''}`;
          const version = item.minecraft_version_min
            ? item.minecraft_version_max
              ? `${item.minecraft_version_min} – ${item.minecraft_version_max}`
              : item.minecraft_version_min
            : 'Not specified';

          return (
            <article class="grid gap-8">
              <Breadcrumbs
                items={[
                  { label: 'Discover', href: '/discover' },
                  { label: 'Minecraft', href: '/discover/minecraft' },
                  { label: item.name },
                ]}
              />
              <Show when={item.banner_url}>
                <img
                  class="max-h-80 w-full rounded-lg border border-border object-cover"
                  src={item.banner_url}
                  alt={`${item.name} banner`}
                />
              </Show>
              <header class="grid gap-4 sm:flex sm:items-start sm:justify-between">
                <div class="grid gap-3">
                  <div class="flex flex-wrap items-center gap-3">
                    <h1 class="text-4xl tracking-tight">{item.name}</h1>
                    <Badge
                      variant={
                        item.online
                          ? 'safe'
                          : item.online === false
                            ? 'danger'
                            : 'secondary'
                      }
                    >
                      {item.status === 'pending'
                        ? 'Checking'
                        : item.online
                          ? 'Online'
                          : 'Offline'}
                    </Badge>
                  </div>
                  <p class="font-mono text-lg text-ink-muted">{address}</p>
                  <div class="flex flex-wrap gap-2">
                    <Badge variant="outline">{item.region || 'Region not set'}</Badge>
                    <Show
                      when={
                        item.players_online !== null &&
                        item.players_max !== null
                      }
                    >
                      <Badge variant="secondary">
                        {item.players_online} / {item.players_max} players
                      </Badge>
                    </Show>
                  </div>
                </div>
                <Show when={currentUser.data?.id === item.owner_id}>
                  <Link
                    class="inline-flex min-h-9 items-center justify-center rounded-md border border-border px-4 font-semibold hover:bg-surface-muted"
                    to="/servers/$serverId/edit"
                    params={{ serverId: item.id }}
                  >
                    Edit server
                  </Link>
                </Show>
              </header>

              <div class="grid gap-5">
                <div
                  class="flex gap-2 border-b border-border"
                  role="tablist"
                  aria-label="Server details"
                  onKeyDown={handleTabKeyDown}
                >
                  <button
                    ref={aboutTab}
                    id="server-about-tab"
                    type="button"
                    role="tab"
                    aria-selected={activeTab() === 'about' ? 'true' : 'false'}
                    aria-controls="server-about-panel"
                    tabindex={activeTab() === 'about' ? 0 : -1}
                    class={[
                      'min-h-10 border-b-2 px-4 font-semibold',
                      {
                        'border-accent text-ink-strong': activeTab() === 'about',
                        'border-transparent text-ink-muted hover:text-ink-strong':
                          activeTab() !== 'about',
                      },
                    ]}
                    onClick={() => setActiveTab('about')}
                  >
                    About
                  </button>
                  <button
                    ref={galleryTab}
                    id="server-gallery-tab"
                    type="button"
                    role="tab"
                    aria-selected={activeTab() === 'gallery' ? 'true' : 'false'}
                    aria-controls="server-gallery-panel"
                    tabindex={activeTab() === 'gallery' ? 0 : -1}
                    class={[
                      'min-h-10 border-b-2 px-4 font-semibold',
                      {
                        'border-accent text-ink-strong': activeTab() === 'gallery',
                        'border-transparent text-ink-muted hover:text-ink-strong':
                          activeTab() !== 'gallery',
                      },
                    ]}
                    onClick={() => setActiveTab('gallery')}
                  >
                    Gallery
                  </button>
                </div>

              <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
                <div>
                  <Show
                    when={activeTab() === 'about'}
                    fallback={
                      <section
                        id="server-gallery-panel"
                        class="grid gap-4"
                        role="tabpanel"
                        aria-labelledby="server-gallery-tab"
                        tabindex={0}
                      >
                        <Show
                          when={item.gallery_urls.length > 0}
                          fallback={
                            <p class="rounded-md border border-border p-8 text-center text-ink-muted">
                              No images have been added to this server's gallery yet.
                            </p>
                          }
                        >
                          <div class="grid gap-3 sm:grid-cols-2">
                            <For each={item.gallery_urls}>
                              {(imageUrl, index) => (
                                <img
                                  class="aspect-video w-full rounded-md border border-border object-cover"
                                  src={imageUrl}
                                  alt={`${item.name} screenshot ${index() + 1}`}
                                  loading="lazy"
                                />
                              )}
                            </For>
                          </div>
                        </Show>
                      </section>
                    }
                  >
                    <section
                      id="server-about-panel"
                      class="grid gap-6"
                      role="tabpanel"
                      aria-labelledby="server-about-tab"
                      tabindex={0}
                    >
                      <section class="grid gap-3" aria-labelledby="about-server-heading">
                        <h2 id="about-server-heading" class="text-2xl">About this server</h2>
                        <p class="whitespace-pre-wrap text-ink-muted">
                          {item.description || 'No description provided.'}
                        </p>
                      </section>

                      <Show when={item.tags.length > 0}>
                        <section class="grid gap-3" aria-labelledby="server-tags-heading">
                          <h2 id="server-tags-heading" class="text-2xl">Tags</h2>
                          <div class="flex flex-wrap gap-2">
                            <For each={item.tags}>
                              {(tag) => <Badge variant="outline">#{tag}</Badge>}
                            </For>
                          </div>
                        </section>
                      </Show>
                    </section>
                  </Show>
                </div>
                <aside
                  class="grid gap-5 rounded-lg border border-border bg-surface p-5 lg:sticky lg:top-8"
                  aria-labelledby="server-info-heading"
                >
                  <h2 id="server-info-heading" class="text-xl">Server info</h2>
                  <dl class="grid gap-4">
                    <div class="grid gap-1">
                      <dt class="text-sm text-ink-faint">Version</dt>
                      <dd class="font-semibold text-ink-strong">{version}</dd>
                    </div>
                    <div class="grid gap-1">
                      <dt class="text-sm text-ink-faint">Category</dt>
                      <dd class="font-semibold text-ink-strong">
                        {item.minecraft_server_category === 'modded' ? 'Modded' : 'Vanilla'}
                      </dd>
                    </div>
                    <div class="grid gap-1">
                      <dt class="text-sm text-ink-faint">Server software</dt>
                      <dd class="font-semibold text-ink-strong">
                        {softwareLabel(item.minecraft_server_software)}
                      </dd>
                    </div>
                  </dl>
                  <Show when={item.links.length > 0}>
                    <section class="grid gap-3 border-t border-border pt-4" aria-labelledby="links-heading">
                      <h3 id="links-heading" class="text-sm font-semibold text-ink-strong">
                         Links
                      </h3>
                      <div class="grid gap-2">
                        <For each={item.links}>
                          {(link) => (
                            <a
                              class="flex min-h-9 items-center justify-between gap-2 font-semibold text-accent hover:underline"
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span class="break-words">{link.label}</span>
                              <Icon
                                icon="arrow-up-right-from-square"
                                size="sm"
                                class="shrink-0 text-ink-muted"
                              />
                            </a>
                          )}
                        </For>
                      </div>
                    </section>
                  </Show>
                </aside>
              </div>
              </div>

              <p class="text-sm text-ink-faint">
                {item.last_checked_at
                  ? `Last checked ${new Date(item.last_checked_at).toLocaleString()}`
                  : 'Waiting for first status check'}
              </p>
            </article>
          );
        }}
      </Show>
    </main>
  );

  return (
    <Show when={isEditRoute()} fallback={detailsPage}>
      <Outlet />
    </Show>
  );
}

function softwareLabel(software: string): string {
  switch (software) {
    case 'neoforge':
      return 'NeoForge';
    case 'fabric':
      return 'Fabric';
    case 'forge':
      return 'Forge';
    case 'quilt':
      return 'Quilt';
    case 'other':
      return 'Other';
    default:
      return 'Vanilla';
  }
}
