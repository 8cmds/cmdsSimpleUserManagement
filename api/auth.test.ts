import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { makeCtx, makeAdminAgent, Ctx } from './support/setup';

describe('Authentication API', () => {
  let ctx: Ctx;

  beforeEach(() => { ctx = makeCtx(); });
  afterEach(() => ctx.db.close());

  // ── GET /login ───────────────────────────────────────────────────────────────

  describe('GET /login', () => {
    it('returns 200 for unauthenticated visitor', async () => {
      const res = await request(ctx.app).get('/login');
      expect(res.status).toBe(200);
    });

    it('redirects authenticated user to /dashboard', async () => {
      const agent = await makeAdminAgent(ctx);
      const res   = await agent.get('/login');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/dashboard');
    });
  });

  // ── POST /login – success ─────────────────────────────────────────────────

  describe('POST /login – success', () => {
    it('succeeds with form-encoded credentials', async () => {
      const res = await request(ctx.app)
        .post('/login').type('form').send('username=admin_usr&password=Admin123!');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/dashboard');
    });

    it('succeeds with JSON body', async () => {
      const res = await request(ctx.app)
        .post('/login').send({ username: 'admin_usr', password: 'Admin123!' });
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/dashboard');
    });

    it('sets a session cookie named "sid"', async () => {
      const res = await request(ctx.app)
        .post('/login').type('form').send('username=admin_usr&password=Admin123!');
      const raw = res.headers['set-cookie'] as string | string[] | undefined;
      const str = Array.isArray(raw) ? raw.join(';') : String(raw ?? '');
      expect(str).toContain('sid');
    });
  });

  // ── POST /login – failures ────────────────────────────────────────────────

  describe('POST /login – failures', () => {
    it('returns 401 for wrong password', async () => {
      const res = await request(ctx.app)
        .post('/login').send({ username: 'admin_usr', password: 'wrongpassword' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBeTruthy();
    });

    it('returns 401 for non-existent username', async () => {
      const res = await request(ctx.app)
        .post('/login').send({ username: 'nobody_xyz', password: 'Admin123!' });
      expect(res.status).toBe(401);
    });

    it('returns 401 for empty username', async () => {
      const res = await request(ctx.app)
        .post('/login').type('form').send('username=&password=Admin123!');
      expect(res.status).toBe(401);
    });

    it('returns 401 for empty password', async () => {
      const res = await request(ctx.app)
        .post('/login').type('form').send('username=admin_usr&password=');
      expect(res.status).toBe(401);
    });

    it('returns 401 for whitespace-only username', async () => {
      const res = await request(ctx.app)
        .post('/login').type('form').send('username=   &password=Admin123!');
      expect(res.status).toBe(401);
    });

    it('returns 401 for inactive user and mentions "inactive"', async () => {
      ctx.svc.createUser({ username: 'locked_usr', password: 'Pass123!', is_active: 0 });
      const res = await request(ctx.app)
        .post('/login').send({ username: 'locked_usr', password: 'Pass123!' });
      expect(res.status).toBe(401);
      expect(String(res.body.error ?? '')).toMatch(/inactive/i);
    });

    it('is case-sensitive for username', async () => {
      const res = await request(ctx.app)
        .post('/login').send({ username: 'ADMIN_USR', password: 'Admin123!' });
      expect(res.status).toBe(401);
    });
  });

  // ── POST /login – rate limiting ───────────────────────────────────────────

  describe('POST /login – rate limiting', () => {
    it('returns 429 after 10 consecutive failed attempts', async () => {
      for (let i = 0; i < 10; i++) {
        await request(ctx.app).post('/login').send({ username: 'nobody', password: 'bad' });
      }
      const res = await request(ctx.app).post('/login').send({ username: 'nobody', password: 'bad' });
      expect(res.status).toBe(429);
      expect(String(res.body.error ?? '')).toMatch(/too many/i);
    });

    it('successful logins also count toward the rate limit', async () => {
      for (let i = 0; i < 9; i++) {
        await request(ctx.app).post('/login').send({ username: 'nobody', password: 'bad' });
      }
      await request(ctx.app).post('/login').send({ username: 'admin_usr', password: 'Admin123!' });
      const res = await request(ctx.app).post('/login').send({ username: 'admin_usr', password: 'Admin123!' });
      expect(res.status).toBe(429);
    });
  });

  // ── POST /logout ──────────────────────────────────────────────────────────

  describe('POST /logout', () => {
    it('redirects to /login after valid session', async () => {
      const agent = await makeAdminAgent(ctx);
      const res   = await agent.post('/logout');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });

    it('redirects to /login even without a session', async () => {
      const res = await request(ctx.app).post('/logout');
      expect(res.status).toBe(302);
    });

    it('dashboard is inaccessible after logout', async () => {
      const agent = await makeAdminAgent(ctx);
      await agent.post('/logout');
      const res = await agent.get('/dashboard');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });
  });

  // ── GET /dashboard ────────────────────────────────────────────────────────

  describe('GET /dashboard', () => {
    it('returns 302 for unauthenticated visitor', async () => {
      const res = await request(ctx.app).get('/dashboard');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });

    it('returns 200 for authenticated user', async () => {
      const agent = await makeAdminAgent(ctx);
      const res   = await agent.get('/dashboard');
      expect(res.status).toBe(200);
    });

    it('HTML embeds the logged-in user id', async () => {
      const agent = await makeAdminAgent(ctx);
      const res   = await agent.get('/dashboard');
      expect(res.text).toContain('data-user-id=');
      expect(res.text).not.toContain('data-user-id=""');
    });
  });
});
