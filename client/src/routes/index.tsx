import { createFileRoute, Link } from "@tanstack/solid-router";
import { For } from "solid-js";
import { Icon } from "../components/ui";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

const interests = [
  {
    title: "Games",
    description: "Find a squad, guild, or fandom for the games you love.",
  },
  {
    title: "Creative",
    description: "Meet artists, makers, and people building something new.",
  },
  {
    title: "Music",
    description: "Share what you listen to and discover what comes next.",
  },
  {
    title: "Just chatting",
    description: "Find a welcoming place to talk, learn, and hang out.",
  },
];

function RouteComponent() {
  return (
    <main class="mx-auto w-full max-w-7xl sm:px-8 lg:py-12">
      <section
        aria-labelledby="landing-heading"
        class="grid items-center gap-8 rounded-[3rem] border border-border shadow-[var(--shadow-card)] lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:gap-12 overflow-hidden"
      >
        <div class="flex flex-col items-start gap-6 sm:p-8 lg:p-16">
          {/* <p class="text-xs font-bold tracking-[0.18em] uppercase">
            Hey, we just launched!
          </p> */}
          <h1
            class="tracking-tight text-ink-strong"
          >
            Find or list your game server today.
          </h1>
          <p class="max-w-2xl text-lg leading-relaxed text-ink-muted">
            Browse and discover hundreds of game servers and communities, or list your own server to reach new members.
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-2">
            <Link
              class="inline-flex h-12 items-center gap-3 rounded-md bg-accent px-6 text-base font-semibold text-background transition-colors hover:bg-accent-hover"
              to="/discover"
            >
              Explore communities
              <Icon class="text-sm" icon="arrow-right" />
            </Link>
            <Link
              class="inline-flex h-12 items-center rounded-md border border-border bg-transparent px-6 text-base font-semibold text-ink-strong transition-colors hover:bg-surface-muted"
              to="/servers/new"
            >
              List your server
            </Link>
          </div>
        </div>

        <div>
          <img
            class="h-full w-full object-cover"
            src="/Group 1.png"
            alt=""
          />
       
        </div>
      </section>

      <section aria-labelledby="interests-heading" class="mt-16" id="interests">
        <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              class="text-2xl font-semibold tracking-tight text-ink-strong sm:text-3xl"
              id="interests-heading"
            >
              Explore by interest
            </h2>
            <p class="mt-2 text-base text-ink-muted">
              Start with something you already love.
            </p>
          </div>
          <Link
            class="inline-flex items-center gap-2 text-sm font-semibold text-accent transition-colors hover:text-accent-hover"
            to="/discover"
          >
            Browse all servers
            <Icon class="text-xs" icon="arrow-right" />
          </Link>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <For each={interests}>
            {(interest, index) => (
              <Link
                class="group flex min-h-48 flex-col justify-between rounded-lg border border-border bg-surface p-6 transition-colors hover:border-accent/60 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                to="/discover"
              >
                <span class="flex size-10 items-center justify-center rounded-md bg-accent/10 text-sm font-bold text-accent">
                  0{index() + 1}
                </span>
                <span class="mt-8">
                  <span class="mb-2 flex items-center justify-between text-lg font-semibold text-ink-strong">
                    {interest.title}
                    <Icon
                      class="text-sm text-ink-muted transition-colors group-hover:text-accent"
                      icon="arrow-right"
                    />
                  </span>
                  <span class="block text-sm leading-relaxed text-ink-muted">
                    {interest.description}
                  </span>
                </span>
              </Link>
            )}
          </For>
        </div>
      </section>
    </main>
  );
}
