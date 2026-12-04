import { useMutation, useQuery, useQueryClient } from '@tanstack/solid-query';
import { createFileRoute } from '@tanstack/solid-router';
import { createSignal, Show } from 'solid-js';

import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { login, logout, signup } from '../lib/auth';
import { currentUserQuery } from '../lib/queries';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [{ title: 'Sign in - Server List' }] }),
  component: AuthPage,
});

type AuthMode = 'login' | 'signup';

function AuthPage() {
  const queryClient = useQueryClient();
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

  function switchMode(nextMode: AuthMode) {
    loginAction.reset();
    signupAction.reset();
    setMode(nextMode);
    setFormError('');
    setNotice('');
  }

  return (
    <main class="auth-page">
      <div class="auth-layout">
        <section class="auth-intro" aria-labelledby="welcome-heading">
          <h1 id="welcome-heading">Discover your perfect community.</h1>
          <p class="auth-description">
            Join 0 other people who are already using Server List to find and share their servers.
          </p>
        </section>

        <Card class="auth-card grid gp-5">
          <Show
            when={currentUser.data}
            fallback={
              <Show
                when={!currentUser.isPending}
                fallback={
                  <p class="auth-loading" role="status">
                    Validating session…
                  </p>
                }
              >
                <div class="auth-card__header">
                  <h2>{mode() === 'login' ? 'Sign in' : 'Create your account'}</h2>
                  <p class="auth-card__description">Enter your details to continue</p>
                </div>

                <Show when={currentUser.error}>
                  <p class="auth-error" role="alert">
                    {currentUser.error?.message ?? 'We could not check your session.'}
                  </p>
                </Show>
                <div class="auth-tabs" role="group" aria-label="Account action">
                  <button
                    class={[
                      'auth-tabs__tab',
                      { 'auth-tabs__tab--active': mode() === 'login' },
                    ]}
                    type="button"
                    aria-pressed={mode() === 'login' ? 'true' : 'false'}
                    onClick={() => switchMode('login')}
                  >
                    Sign in
                  </button>
                  <button
                    class={[
                      'auth-tabs__tab',
                      { 'auth-tabs__tab--active': mode() === 'signup' },
                    ]}
                    type="button"
                    aria-pressed={mode() === 'signup' ? 'true' : 'false'}
                    onClick={() => switchMode('signup')}
                  >
                    Create account
                  </button>
                </div>

                <Show when={notice()}>
                  <p class="auth-notice" role="status">
                    {notice()}
                  </p>
                </Show>
                <Show when={actionError()}>
                  <p class="auth-error" role="alert">
                    {actionError()}
                  </p>
                </Show>

                <form class="auth-form grid gp-4" onSubmit={submit}>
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
                    class="auth-submit"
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
                class="auth-signed-in grid gp-4"
                aria-labelledby="signed-in-heading"
              >
                <h2 id="signed-in-heading">Hi {user().email.split('@')[0]}</h2>
                <p class="auth-card__description">Sesh ID: {user().id}</p>
                <Show when={logoutAction.error}>
                  <p class="auth-error" role="alert">
                    {logoutAction.error?.message}
                  </p>
                </Show>
                <Button
                  class="auth-submit"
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
