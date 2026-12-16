export interface AuthUser {
  id: string;
  email: string;
  role: 'user' | 'admin';
}

export class AuthError extends Error {
  constructor(readonly status: number) {
    super(
      status === 401
        ? 'That email and password combination was not recognized.'
        : status === 409
          ? 'An account with that email already exists.'
          : status === 400
            ? 'Enter a valid email address and a password of at least 8 characters.'
            : 'We could not complete that request. Please try again.',
    );
    this.name = 'AuthError';
  }
}

const authEndpoint = '/api/v1/auth';

async function sendAuthRequest(
  path: string,
  method: 'POST',
  body?: { email: string; password: string },
): Promise<Response> {
  const response = await fetch(`${authEndpoint}${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) throw new AuthError(response.status);
  return response;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch(`${authEndpoint}/me`, {
    credentials: 'same-origin',
  });

  if (response.status === 401) return null;
  if (!response.ok) throw new AuthError(response.status);
  return response.json() as Promise<AuthUser>;
}

export async function signup(input: { email: string; password: string }) {
  await sendAuthRequest('/signup', 'POST', input);
}

export async function login(input: { email: string; password: string }) {
  await sendAuthRequest('/login', 'POST', input);
}

export async function logout() {
  await sendAuthRequest('/logout', 'POST');
}
