import { Link } from "@tanstack/solid-router";
import { useQuery } from "@tanstack/solid-query";
import { Show } from "solid-js";

import { currentUserQuery } from "../lib/queries";

export default function Navbar() {
  const currentUser = useQuery(currentUserQuery);

  return (
    <header class="border-b border-border bg-background">
      <nav
        aria-label="Primary navigation"
        class="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-8"
      >
        <Link to="/" class="flex items-center gap-3 text-lg font-semibold text-ink-strong">
          <span aria-hidden="true" class="size-8 rounded-md bg-accent" />
          <span>Server List</span>
        </Link>

        <div class="hidden items-center gap-8 text-sm md:flex">
          <Link class="text-ink-muted transition-colors hover:text-accent" to="/discover">
            Discover
          </Link>
          <a class="text-ink-muted transition-colors hover:text-ink-strong" href="/discover?sort=trending">
            Trending
          </a>
          <a class="text-ink-muted transition-colors hover:text-ink-strong" href="/#about">
            About
          </a>
        </div>

        <div class="flex items-center gap-2 sm:gap-3">
          <Link
            class="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm font-semibold text-ink-strong transition-colors hover:bg-surface-muted sm:px-4"
            to="/servers/new"
          >
            <span aria-hidden="true">+</span>
            <span class="sm:hidden">Add</span>
            <span class="hidden sm:inline">Add a server</span>
          </Link>
          <Show
            when={!currentUser.error}
            fallback={
              <span class="text-xs text-danger" role="alert">
                Account status unavailable
              </span>
            }
          >
            <Show when={!currentUser.isPending}>
              <Show
                when={currentUser.data}
                fallback={
                  <Link
                    class="inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-semibold text-background transition-colors hover:bg-accent-hover"
                    to="/auth"
                  >
                    Login
                  </Link>
                }
              >
                <Link
                  class="inline-flex h-8 items-center rounded-md bg-accent px-4 text-sm font-semibold text-background transition-colors hover:bg-accent-hover"
                  to="/account"
                >
                  Account
                </Link>
              </Show>
            </Show>
          </Show>
        </div>
      </nav>
    </header>
  );
}
