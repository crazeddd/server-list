import { useMutation, useQuery, useQueryClient } from '@tanstack/solid-query';
import { createFileRoute, Link, redirect, useNavigate } from '@tanstack/solid-router';
import { isServer } from '@solidjs/web';
import { Show } from 'solid-js';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { logout } from '../lib/auth';
import { currentUserQuery } from '../lib/queries';

export const Route = createFileRoute('/account')({
  head: () => ({ meta: [{ title: 'Account' }] }),
  beforeLoad: async ({ context }) => {
    if (isServer) return;
    const user = await context.queryClient.ensureQueryData(currentUserQuery());
    if (!user) throw redirect({ to: '/auth' });
  },
  component: AccountPage,
});

function AccountPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentUser = useQuery(currentUserQuery);
  const logoutAction = useMutation(() => ({
    mutationFn: logout,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['current-user'] });
      void navigate({ to: '/' });
    },
  }));

  return (
    <main class="mx-auto grid w-full max-w-4xl gap-6 px-5 py-10 sm:px-8 lg:py-12">
      <header class="grid gap-2">
        <h1 class="text-4xl tracking-tight">Account</h1>
        <p class="text-ink-muted">View your account details and manage your sign-in.</p>
      </header>

      <Show when={currentUser.isPending}>
        <p class="text-ink-muted" role="status">Checking your account…</p>
      </Show>
      <Show when={currentUser.error}>
        <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-danger" role="alert">
          {currentUser.error?.message}
        </p>
      </Show>
      <Show when={logoutAction.error}>
        <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-danger" role="alert">
          {logoutAction.error?.message}
        </p>
      </Show>

      <Show when={!currentUser.isPending && !currentUser.error}>
        <Show
          when={currentUser.data}
          fallback={
            <Card class="grid gap-3 p-6">
              <h2 class="text-2xl">Sign in to view your account</h2>
              <p class="text-ink-muted">Your account details are available after you sign in.</p>
              <Link class="font-semibold text-accent underline" to="/auth">
                Sign in or create an account
              </Link>
            </Card>
          }
        >
          {(user) => (
            <div class="grid gap-6">
              <Card class="grid gap-4 p-6">
                <h2 class="text-2xl">Account details</h2>
                <dl class="grid gap-4 sm:grid-cols-2">
                  <div class="grid gap-1">
                    <dt class="text-sm text-ink-muted">Email</dt>
                    <dd class="break-all font-medium text-ink-strong">{user().email}</dd>
                  </div>
                  <div class="grid gap-1">
                    <dt class="text-sm text-ink-muted">Account ID</dt>
                    <dd class="break-all font-mono text-sm text-ink-strong">{user().id}</dd>
                  </div>
                </dl>
              </Card>

              <Card class="grid gap-4 p-6">
                <div class="grid gap-1">
                  <h2 class="text-2xl">Account settings</h2>
                  <p class="text-sm text-ink-muted" id="account-actions-note">
                    These options are not available yet.
                  </p>
                </div>
                <div class="flex flex-wrap gap-3">
                  <Button type="button" variant="outline" disabled aria-describedby="account-actions-note">
                    Reset password
                  </Button>
                  <Button type="button" variant="outline" disabled aria-describedby="account-actions-note">
                    Change email
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={logoutAction.isPending}
                    onClick={() => logoutAction.mutate()}
                  >
                    Sign out
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </Show>
      </Show>
    </main>
  );
}
