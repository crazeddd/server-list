import { env } from 'virtual:solid-env/server';

export const sessionConfig = {
  cookie: {
    name: 'session',
    secrets: (env.SESSION_SECRET ?? '')
      .split(',')
      .map((s) => s.trim()),
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 1 week
  },
};

export function validateConfig() {
    const requiredKeys = ['SESSION_SECRET'];
    const missingKeys = requiredKeys.filter((key) => !env[key]);
    if (missingKeys.length > 0) {
        throw new Error(`Missing required environment variables: ${missingKeys.join(', ')}`);
    }
}