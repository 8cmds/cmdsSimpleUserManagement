import { Page } from '@playwright/test';
import winston from 'winston';
import { ApiError, NavigationError } from './errors';

export interface UserPayload {
  username: string;
  password: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  is_admin?: number;
  is_active?: number;
}

export interface UserRecord {
  id: number;
  username: string;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  is_admin: number;
  is_active: number;
}

export async function loginAsAdmin(
  page: Page,
  logger?: winston.Logger
): Promise<void> {
  logger?.debug('api-helpers.loginAsAdmin');
  try {
    await page.goto('/login');
    await page.fill('#username', 'admin');
    await page.fill('#password', 'Admin123!');
    await page.click('#login-btn');
    await page.waitForURL('**/dashboard');
  } catch {
    const actualUrl = page.url();
    logger?.error('api-helpers.loginAsAdmin failed', { actualUrl });
    throw new NavigationError('/dashboard', actualUrl);
  }
}

export async function apiCreateUser(
  page: Page,
  payload: UserPayload,
  logger?: winston.Logger
): Promise<UserRecord> {
  logger?.info('api-helpers.apiCreateUser', { username: payload.username });

  const result = await page.evaluate(
    async (data): Promise<{ ok: true; user: UserRecord } | { ok: false; error: string }> => {
      try {
        const res  = await fetch('/users', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(data),
        });
        const json = (await res.json()) as UserRecord & { error?: string };
        if (!res.ok) return { ok: false, error: json.error ?? `HTTP ${res.status}` };
        return { ok: true, user: json };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    },
    payload as unknown as Record<string, unknown>
  );

  if (!result.ok) {
    logger?.error('api-helpers.apiCreateUser failed', {
      username: payload.username,
      error: result.error,
    });
    throw new ApiError('apiCreateUser', `"${payload.username}": ${result.error}`);
  }

  logger?.debug('api-helpers.apiCreateUser succeeded', { id: result.user.id });
  return result.user;
}

export async function apiDeleteUser(
  page: Page,
  userId: number,
  logger?: winston.Logger
): Promise<void> {
  logger?.debug('api-helpers.apiDeleteUser', { userId });

  await page.evaluate(
    async (id) => {
      await fetch(`/users/${id}`, { method: 'DELETE' });
    },
    userId
  );
}
