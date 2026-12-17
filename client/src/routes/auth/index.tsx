import { useMutation, useQuery, useQueryClient } from '@tanstack/solid-query';
import { createFileRoute, redirect, useNavigate } from '@tanstack/solid-router';
import { isServer } from '@solidjs/web';
import { createEffect, createSignal, Show } from 'solid-js';

import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { login, logout, signup } from '../../lib/auth';
import { currentUserQuery } from '../../lib/queries';

export const Route = createFileRoute('/auth/')({
  head: () => ({ meta: [{ title: 'Sign in' }] }),
  beforeLoad: async ({ context }) => {
    if (isServer) return;
    const user = await context.queryClient.ensureQueryData(currentUserQuery());
    if (user) throw redirect({ to: '/discover' });
  },
  component: AuthPage,
});

type AuthMode = 'login' | 'signup';

function AuthPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentUser = useQuery(currentUserQuery);
  const [mode, setMode] = createSignal<AuthMode>('login');
  const [formError, setFormError] = createSignal('');
  const [notice, setNotice] = createSignal('');

  const loginAction = useMutation(() => ({
    mutationFn: login,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['current-user'] }),
  }));

  const signupAction = useMutation(() => ({
    mutationFn: signup,
    onSuccess: () => {
      setMode('login');
      setNotice('Account created. Sign in with your new credentials.');
    },
  }));

  const logoutAction = useMutation(() => ({
    mutationFn: logout,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['current-user'] }),
  }));

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    setFormError('');
    setNotice('');

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');

    if (mode() === 'signup') {
      if (password !== formData.get('confirm-password')) {
        setFormError('Passwords do not match.');
        return;
      }
      signupAction.mutate({ email, password });
      return;
    }

    loginAction.mutate({ email, password });
  }

  const isPending = () =>
    loginAction.isPending || signupAction.isPending || logoutAction.isPending;

  const actionError = () =>
    formError() || loginAction.error?.message || signupAction.error?.message || '';

  createEffect(
    () => currentUser.data,
    (user) => {
      if (user) void navigate({ to: '/discover' });
    },
  );

  function switchMode(nextMode: AuthMode) {
    loginAction.reset();
    signupAction.reset();
    setMode(nextMode);
    setFormError('');
    setNotice('');
  }

  return (
    <main class="grid min-h-svh content-center px-6 pt-[clamp(5rem,10vh,7rem)] pb-6 max-[760px]:content-start max-[760px]:px-5 max-[760px]:pt-20 max-[760px]:pb-5 max-[420px]:px-4">
      <div class="mx-auto grid w-[min(100%,1120px)] grid-cols-[minmax(0,1fr)_minmax(360px,460px)] items-center gap-[clamp(var(--spacing-6),8vw,8rem)] max-[760px]:grid-cols-1 max-[760px]:gap-6">
        <section class="max-w-[560px] max-[760px]:max-w-[500px]" aria-labelledby="welcome-heading">
          <h1 class="mb-5 text-[clamp(2.7rem,6vw,5rem)] leading-none tracking-[-0.055em] max-[760px]:text-[clamp(2.5rem,11vw,4rem)]" id="welcome-heading">Discover your perfect community.</h1>
          <p class="max-w-[440px] text-[1.05rem] leading-[1.7] text-ink-muted">
            Join 0 other people who are already using Server List to find and share their servers.
          </p>
        </section>

        <Card class="grid gap-5 bg-surface/94 p-[clamp(var(--spacing-5),5vw,var(--spacing-7))] shadow-[var(--shadow-card)]">
          <Show
            when={currentUser.data}
            fallback={
              <Show
                when={!currentUser.isPending}
                fallback={
                  <p class="grid min-h-72 content-center text-center text-ink-muted" role="status">
                    Validating session…
                  </p>
                }
              >
                <div class="grid gap-2">
                  <h2 class="text-[1.8rem] tracking-[-0.035em]">{mode() === 'login' ? 'Sign in' : 'Create your account'}</h2>
                  <p class="leading-[1.7] text-ink-muted">Enter your details to continue</p>
                </div>

                <Show when={currentUser.error}>
                  <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-[0.85rem] text-danger" role="alert">
                    {currentUser.error?.message ?? 'We could not check your session.'}
                  </p>
                </Show>
                <div class="grid grid-cols-2 gap-1 rounded-md border border-border bg-background p-1" role="group" aria-label="Account action">
                  <button
                    class={[
                      'min-h-10 cursor-pointer rounded-[calc(var(--radius-md)_-_2px)] border-0 bg-transparent text-[0.85rem] text-ink-muted transition-[color,background-color] duration-[160ms] ease-[ease] hover:text-ink-strong',
                      { 'bg-surface text-ink-strong shadow-[0_1px_3px_rgb(0_0_0_/_25%)]': mode() === 'login' },
                    ]}
                    type="button"
                    aria-pressed={mode() === 'login' ? 'true' : 'false'}
                    onClick={() => switchMode('login')}
                  >
                    Sign in
                  </button>
                  <button
                    class={[
                      'min-h-10 cursor-pointer rounded-[calc(var(--radius-md)_-_2px)] border-0 bg-transparent text-[0.85rem] text-ink-muted transition-[color,background-color] duration-[160ms] ease-[ease] hover:text-ink-strong',
                      { 'bg-surface text-ink-strong shadow-[0_1px_3px_rgb(0_0_0_/_25%)]': mode() === 'signup' },
                    ]}
                    type="button"
                    aria-pressed={mode() === 'signup' ? 'true' : 'false'}
                    onClick={() => switchMode('signup')}
                  >
                    Create account
                  </button>
                </div>

                <Show when={notice()}>
                  <p class="rounded-md border border-safe bg-safe-soft/55 p-3 text-[0.85rem] text-safe" role="status">
                    {notice()}
                  </p>
                </Show>
                <Show when={actionError()}>
                  <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-[0.85rem] text-danger" role="alert">
                    {actionError()}
                  </p>
                </Show>

                <form class="grid gap-4" onSubmit={submit}>
                  <Input
                    label="Email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    required
                    disabled={isPending()}
                  />
                  <Input
                    label="Password"
                    name="password"
                    type="password"
                    placeholder="At least 8 characters"
                    autocomplete={mode() === 'login' ? 'current-password' : 'new-password'}
                    minlength={8}
                    required
                    disabled={isPending()}
                  />
                  <Show when={mode() === 'signup'}>
                    <Input
                      label="Confirm password"
                      name="confirm-password"
                      type="password"
                      autocomplete="new-password"
                      minlength={8}
                      required
                      disabled={isPending()}
                    />
                  </Show>
                  <Button
                    class="w-full"
                    type="submit"
                    size="lg"
                    loading={isPending()}
                  >
                    {mode() === 'login' ? 'Sign in' : 'Create account'}
                  </Button>
                </form>
              </Show>
            }
          >
            {(user) => (
              <section
                class="grid gap-4"
                aria-labelledby="signed-in-heading"
              >
                <h2 class="text-[1.8rem] tracking-[-0.035em]" id="signed-in-heading">Hi {user().email.split('@')[0]}</h2>
                <p class="leading-[1.7] text-ink-muted">Sesh ID: {user().id}</p>
                <Show when={logoutAction.error}>
                  <p class="rounded-md border border-danger bg-danger-soft/55 p-3 text-[0.85rem] text-danger" role="alert">
                    {logoutAction.error?.message}
                  </p>
                </Show>
                <Button
                  class="w-full"
                  type="button"
                  variant="outline"
                  size="lg"
                  loading={logoutAction.isPending}
                  onClick={() => logoutAction.mutate()}
                >
                  Sign out
                </Button>
              </section>
            )}
          </Show>
        </Card>
      </div>
    </main>
  );
}
