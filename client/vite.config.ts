import { tanstackRouter } from '@tanstack/router-plugin/vite';
import { defineConfig } from 'vitest/config';
import tailwindcss from '@tailwindcss/vite';
import solid from '@solidjs/vite-plugin';

export default defineConfig({
  // Turnkey streaming SSR under a third-party router: no index.html and no
  // entry files — the plugin generates the entries around src/App.tsx,
  // wrapped in src/Document.tsx. `vite build` emits client assets to
  // dist/client and the request handler to dist/server, plus the Node server
  // (dist/server/node.js) `bun run start` runs.
  plugins: [
    tailwindcss(),
    // Generates src/routeTree.gen.ts from src/routes; must be registered
    // before solid(). Each route's component compiles to a lazy chunk that
    // resolves at the read point during hydration (the router commits the
    // server's matches from Solid's hydration registry before rendering), so
    // no chunk-preload manifest from TanStack's start layer is needed.
    tanstackRouter({ target: 'solid', autoCodeSplitting: true }),
    solid({
      start: {
        // Per-request SSR preparation: builds this request's TanStack
        // router + Query cache and runs the loaders (see src/setup.tsx).
        // Ignored when `ssr` is false.
        serverRenderSetup: './src/setup.tsx',
        // Emit dist/server/node.js: a ready-to-run Node server (static
        // assets + the handler). Other platforms import dist/server/server.js.
        nodeServer: true,
      },
      ssr: true,
      // Dev-only: capture control at /__solid/diagnostics (see AGENTS.md).
      diagnostics: true,
    }),
  ],
  server: {
    port: 3000,
    proxy: {
      '/api/v1': 'http://127.0.0.1:8000',
    },
  },
  test: {
    globals: false,
    setupFiles: ['./vitest-setup.ts'],
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
  },
  build: {
    target: 'esnext',
    assetsInlineLimit: 0,
  },
});
