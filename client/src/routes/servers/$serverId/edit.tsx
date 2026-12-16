import { useQuery } from '@tanstack/solid-query';
import { createFileRoute, Link } from '@tanstack/solid-router';
import { isServer } from '@solidjs/web';
import { Show } from 'solid-js';

import { ServerForm } from '../../../components/ServerForm';
import { currentUserQuery } from '../../../lib/queries';
import { getServer } from '../../../lib/servers';

export const Route = createFileRoute('/servers/$serverId/edit')({
  head: () => ({ meta: [{ title: 'Edit server listing' }] }),
  component: EditServerPage,
});

function EditServerPage() {
  const params = Route.useParams();
  const currentUser = useQuery(currentUserQuery);
  const server = useQuery(() => {
    const { serverId } = params();
    return {
      queryKey: ['server', serverId],
      enabled: !isServer,
      queryFn: () => getServer(serverId),
      retry: false,
    };
  });

  return (
    <main class="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
      <Show
        when={currentUser.isPending || server.isPending}
      >
        <p class="text-center text-ink-muted" role="status">Loading listing…</p>
      </Show>
      <Show
        when={
          !currentUser.isPending &&
          !server.isPending &&
          !currentUser.error &&
          !server.error
        }
      >
        <Show
          when={currentUser.data && server.data?.owner_id === currentUser.data.id}
          fallback={
            <section class="mx-auto grid max-w-xl gap-4 text-center">
              <h1 class="text-3xl">Listing unavailable</h1>
              <p class="text-ink-muted">
                You need to sign in as the listing owner to edit this server.
              </p>
              <Link class="font-semibold text-accent underline" to="/discover">Back to discovery</Link>
            </section>
          }
        >
          <ServerForm server={server.data} />
        </Show>
      </Show>
      <Show when={server.error || currentUser.error}>
        <p class="mx-auto mt-4 max-w-xl text-center text-danger" role="alert">
          {server.error?.message || currentUser.error?.message}
        </p>
      </Show>
    </main>
  );
}
