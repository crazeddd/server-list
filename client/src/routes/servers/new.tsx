import { useQuery } from '@tanstack/solid-query';
import { createFileRoute, Link } from '@tanstack/solid-router';
import { Show } from 'solid-js';

import { ServerForm } from '../../components/ServerForm';
import { currentUserQuery } from '../../lib/queries';

export const Route = createFileRoute('/servers/new')({
  head: () => ({ meta: [{ title: 'List a server' }] }),
  component: NewServerPage,
});

function NewServerPage() {
  const currentUser = useQuery(currentUserQuery);

  return (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
      <Show
        when={currentUser.isPending}
      >
        <p class="text-center text-ink-muted" role="status">Checking your account…</p>
      </Show>
      <Show when={!currentUser.isPending && !currentUser.error}>
        <Show
          when={currentUser.data}
          fallback={
            <section class="mx-auto grid max-w-xl gap-4 text-center">
              <h1 class="text-3xl">Sign in to list your server</h1>
              <p class="text-ink-muted">Listings are linked to your account so you can manage or remove them later.</p>
              <Link class="font-semibold text-accent underline" to="/auth">Sign in or create an account</Link>
            </section>
          }
        >
          <ServerForm />
        </Show>
      </Show>
      <Show when={currentUser.error}>
        <p class="mx-auto mt-4 max-w-xl text-center text-danger" role="alert">
          {currentUser.error?.message}
        </p>
      </Show>
    </main>
  );
}
