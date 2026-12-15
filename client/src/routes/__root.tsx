import {
  HeadContent,
  Link,
  Outlet,
  createRootRouteWithContext,
} from '@tanstack/solid-router';

import type { RouterContext } from '../router';

import Navbar  from '../components/Navbar';

// The root route: the site-wide layout every route renders inside, plus the
// not-found boundary. Declaring the RouterContext type here is what types
// `context` in every loader below. <HeadContent /> renders whatever the
// matched routes declare in their `head` options (titles here).
export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({ meta: [{ title: 'Server List' }] }),
  component: () => (
    <>
      <HeadContent />
      <Navbar/>
      <Outlet />
    </>
  ),
  notFoundComponent: () => (
    <main>
      <h1>Page Not Found</h1>
      <p>
        The page you requested does not exist. You can return to the{' '}
        <Link to="/">home page</Link>.
      </p>
    </main>
  ),
});
