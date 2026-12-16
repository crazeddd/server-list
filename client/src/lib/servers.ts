export interface Server {
  id: string;
  owner_id: string | null;
  name: string;
  network: string;
  game: string;
  port: number;
  description: string;
  banner_url: string;
  region: string;
  tags: string[];
  status: 'pending' | 'online' | 'offline';
  online: boolean | null;
  players_online: number | null;
  players_max: number | null;
  latency_ms: number | null;
  last_checked_at: string | null;
  created_at: string;
}

export interface ServerInput {
  name: string;
  network: string;
  port: number;
  description: string;
  banner_url: string;
  region: string;
  tags: string[];
}

export interface ServerFilters {
  q?: string;
  tag?: string;
  region?: string;
  online?: boolean;
}

export class ServerError extends Error {
  constructor(readonly status: number) {
    super(
      status === 400
        ? 'Check the listing details and try again.'
        : status === 401
          ? 'Sign in to manage your server listings.'
          : status === 403
            ? 'Only the listing owner can make this change.'
            : status === 404
              ? 'That server listing could not be found.'
              : 'We could not complete that request. Please try again.',
    );
    this.name = 'ServerError';
  }
}

export async function listServers(filters: ServerFilters = {}): Promise<Server[]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  const path = query ? `/api/v1/servers?${query}` : '/api/v1/servers';
  const response = await fetch(path, {
    credentials: 'same-origin',
  });
  if (!response.ok) throw new ServerError(response.status);
  return response.json() as Promise<Server[]>;
}

export async function getServer(id: string): Promise<Server> {
  const response = await fetch(`/api/v1/servers/${encodeURIComponent(id)}`, {
    credentials: 'same-origin',
  });
  if (!response.ok) throw new ServerError(response.status);
  return response.json() as Promise<Server>;
}

export async function createServer(input: ServerInput): Promise<Server> {
  return sendServerRequest('/api/v1/servers', 'POST', input);
}

export async function updateServer(id: string, input: ServerInput): Promise<Server> {
  return sendServerRequest(`/api/v1/servers/${encodeURIComponent(id)}`, 'PUT', input);
}

export async function removeServer(id: string): Promise<void> {
  const response = await fetch(`/api/v1/servers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  if (!response.ok) throw new ServerError(response.status);
}

async function sendServerRequest(
  path: string,
  method: 'POST' | 'PUT',
  input: ServerInput,
): Promise<Server> {
  const response = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new ServerError(response.status);
  return response.json() as Promise<Server>;
}
