import { isServer } from '@solidjs/web';
import { QueryClient, queryOptions } from '@tanstack/solid-query';

import { getCurrentUser } from './auth';

// The backend owns the session cookie, so this query runs in the browser
// after hydration and uses the same-origin API proxy.
export const currentUserQuery = () =>
  queryOptions({
    queryKey: ['current-user'],
    queryFn: getCurrentUser,
    enabled: !isServer,
    retry: false,
  });

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
      },
    },
  });
}
