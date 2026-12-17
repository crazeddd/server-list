import { createFileRoute, Link, Outlet, useLocation } from '@tanstack/solid-router';
import { For, Show } from 'solid-js';

import { Icon } from '../../components/ui/Icon';

const upcomingGames = [
  {
    name: 'Rust',
    backgroundSize: '219% auto',
    backgroundPosition: '100% 0%',
  },
  {
    name: 'ARK: Survival Evolved',
    backgroundSize: '219% auto',
    backgroundPosition: '100% 26%',
  },
  {
    name: '7 Days to Die',
    backgroundSize: '219% auto',
    backgroundPosition: '100% 52%',
  },
  {
    name: 'Counter-Strike 2',
    backgroundSize: '184% auto',
    backgroundPosition: '0% 86%',
  },
];

export const Route = createFileRoute('/discover/')({
  head: () => ({ meta: [{ title: 'Discover games' }] }),
  component: DiscoverPage,
});

function DiscoverPage() {
  const location = useLocation();
  const isGamePage = () => location().pathname.startsWith('/discover/');

  return (
    <Show when={isGamePage()} fallback={<GamePicker />}>
      <Outlet />
    </Show>
  );
}

function GamePicker() {
  return (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
      <header class="mb-8 grid gap-2">
        <h1 class="text-4xl tracking-tight">Discover game servers</h1>
        <p class="max-w-2xl text-ink-muted">
          Choose a game to find its server communities. More games are on the way.
        </p>
      </header>

      <section
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Choose a game"
      >
        <Link
          class="group relative isolate flex aspect-[16/9] items-end justify-between overflow-hidden rounded-lg border border-border p-5 transition-[filter,border-color] hover:border-accent/70 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-6"
          style={tileBackground('0% 20%', '184% auto')}
          to="/discover/minecraft"
        >
          <h2 class="relative z-10 text-xl font-semibold text-white sm:text-2xl">
            Minecraft Java
          </h2>
          <Icon
            class="relative z-10 text-white transition-transform group-hover:translate-x-1"
            icon="arrow-right"
          />
        </Link>

        <For each={upcomingGames}>
          {(game) => (
            <article
              class="relative isolate flex aspect-[16/9] items-end justify-between overflow-hidden rounded-lg border border-border p-5 opacity-75 sm:p-6"
              style={tileBackground(game.backgroundPosition, game.backgroundSize)}
              aria-label={`${game.name}, coming soon`}
              aria-disabled="true"
            >
              <h2 class="relative z-10 text-xl font-semibold text-white sm:text-2xl">
                {game.name}
              </h2>
              <Icon class="relative z-10 text-white" icon="arrow-right" />
            </article>
          )}
        </For>
      </section>
    </main>
  );
}

function tileBackground(backgroundPosition: string, backgroundSize: string) {
  return {
    backgroundImage:
      'linear-gradient(to top, rgb(0 0 0 / 82%), rgb(0 0 0 / 10%)), url("/Group 1.png")',
    backgroundSize: `cover, ${backgroundSize}`,
    backgroundPosition: `center, ${backgroundPosition}`,
    backgroundRepeat: 'no-repeat, no-repeat',
  };
}
