import { createFileRoute } from '@tanstack/solid-router';

export const Route = createFileRoute('/privacy')({
  head: () => ({ meta: [{ title: 'Privacy Policy' }] }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main class="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 lg:py-12">
      <h1 class="text-4xl tracking-tight">Privacy Policy</h1>
      <p class="mt-4 text-ink-muted"></p>
    </main>
  );
}
