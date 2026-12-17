import { Link } from '@tanstack/solid-router';

export default function Footer() {
  return (
    <footer class="border-t border-border bg-background">
      <div class="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Link
          class="font-semibold text-ink-strong transition-colors hover:text-accent"
          to="/"
        >
          Server List
        </Link>
        <nav aria-label="Legal" class="flex flex-wrap gap-x-6 gap-y-2 text-ink-muted">
          <Link class="transition-colors hover:text-ink-strong" to="/terms">
            Terms of Service
          </Link>
          <Link class="transition-colors hover:text-ink-strong" to="/privacy">
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
