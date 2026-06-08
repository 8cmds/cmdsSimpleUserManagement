import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { makeCtx, makeAdminAgent, makeRegularAgent, Ctx } from './support/setup';
import { UserSchema, UserListSchema, ErrorSchema } from './support/schemas';

describe('Users API', () => {
  let ctx: Ctx;
  let admin: request.SuperAgentTest;

  beforeEach(async () => {
    ctx   = makeCtx();
    admin = await makeAdminAgent(ctx);
  });
  afterEach(() => ctx.db.close());

  // ── GET /users ────────────────────────────────────────────────────────────

  describe('GET /users', () => {
    it('returns 200 JSON array for admin', async () => {
      const res = await admin.get('/users');
      expect(res.status).toBe(200);
      expect(() => UserListSchema.parse(res.body)).not.toThrow();
    });

    it('returns at least 2 seeded users', async () => {
      const res = await admin.get('/users');
      expect((res.body as unknown[]).length).toBeGreaterThanOrEqual(2);
    });

    it('redirects unauthenticated request to /login', async () => {
      const res = await request(ctx.app).get('/users');
      expect(res.status).toBe(302);
    });

    it('allows regular user to list users (not admin-only)', async () => {
      const regular = await makeRegularAgent(ctx);
      const res     = await regular.get('/users');
      expect(res.status).toBe(200);
    });

    it('never includes password field in any item', async () => {
      const res = await admin.get('/users');
      (res.body as Record<string, unknown>[]).forEach(u => expect(u.password).toBeUndefined());
    });
  });

  // ── GET /users?search ─────────────────────────────────────────────────────

  describe('GET /users?search', () => {
    it('returns matching users by username', async () => {
      ctx.svc.createUser({ username: 'searchable_user', password: 'Pass123!', is_active: 1 });
      const res = await admin.get('/users?search=searchable');
      expect(res.status).toBe(200);
      expect((res.body as { username: string }[]).some(u => u.username === 'searchable_user')).toBe(true);
    });

    it('returns matching users by email', async () => {
      ctx.svc.createUser({ username: 'em_user', password: 'Pass123!', email: 'find_me@test.com', is_active: 1 });
      const res = await admin.get('/users?search=find_me');
      expect((res.body as { username: string }[]).some(u => u.username === 'em_user')).toBe(true);
    });

    it('returns matching users by first_name', async () => {
      ctx.svc.createUser({ username: 'fn_usr', password: 'Pass123!', first_name: 'Uniquename', is_active: 1 });
      const res = await admin.get('/users?search=Uniquename');
      expect((res.body as { username: string }[]).some(u => u.username === 'fn_usr')).toBe(true);
    });

    it('returns empty array for no matches', async () => {
      const res = await admin.get('/users?search=absolutely_no_match_xyz999');
      expect(res.body).toEqual([]);
    });

    it('returns all users for empty search', async () => {
      const res = await admin.get('/users?search=');
      expect((res.body as unknown[]).length).toBeGreaterThanOrEqual(2);
    });
  });

  // ── GET /users/:id ────────────────────────────────────────────────────────

  describe('GET /users/:id', () => {
    it('returns 200 with correct user for admin', async () => {
      const res = await admin.get(`/users/${ctx.adminId}`);
      expect(res.status).toBe(200);
      expect(() => UserSchema.parse(res.body)).not.toThrow();
      expect(res.body.username).toBe('admin_usr');
    });

    it('never includes password field', async () => {
      const res = await admin.get(`/users/${ctx.adminId}`);
      expect(res.body.password).toBeUndefined();
    });

    it('returns 404 for non-existent id', async () => {
      const res = await admin.get('/users/999999');
      expect(res.status).toBe(404);
    });

    it('returns 404 for id 0', async () => {
      expect((await admin.get('/users/0')).status).toBe(404);
    });

    it('returns 404 for negative id', async () => {
      expect((await admin.get('/users/-1')).status).toBe(404);
    });

    it('allows regular user to fetch any user by id (not admin-only)', async () => {
      const regular = await makeRegularAgent(ctx);
      const res     = await regular.get(`/users/${ctx.adminId}`);
      expect(res.status).toBe(200);
    });
  });

  // ── POST /users ───────────────────────────────────────────────────────────

  describe('POST /users', () => {
    it('creates user and returns 201 with valid shape', async () => {
      const res = await admin.post('/users').send({ username: 'new_user', password: 'Pass123!' });
      expect(res.status).toBe(201);
      expect(() => UserSchema.parse(res.body)).not.toThrow();
    });

    it('returns 400 with error shape for missing username', async () => {
      const res = await admin.post('/users').send({ password: 'Pass123!' });
      expect(res.status).toBe(400);
      expect(() => ErrorSchema.parse(res.body)).not.toThrow();
    });

    it('returns 400 for missing password', async () => {
      const res = await admin.post('/users').send({ username: 'no_pw_usr' });
      expect(res.status).toBe(400);
    });

    it('returns 409 or 400 for duplicate username', async () => {
      await admin.post('/users').send({ username: 'dup_user', password: 'Pass123!' });
      const res = await admin.post('/users').send({ username: 'dup_user', password: 'Pass123!' });
      expect([400, 409]).toContain(res.status);
    });

    it('returns 409 or 400 for duplicate email', async () => {
      await admin.post('/users').send({ username: 'em1', password: 'Pass123!', email: 'same@test.com' });
      const res = await admin.post('/users').send({ username: 'em2', password: 'Pass123!', email: 'same@test.com' });
      expect([400, 409]).toContain(res.status);
    });

    it('accepts optional email, first_name, last_name', async () => {
      const res = await admin.post('/users').send({
        username: 'full_user', password: 'Pass123!',
        email: 'full@test.com', first_name: 'Full', last_name: 'User',
      });
      expect(res.status).toBe(201);
    });

    it('redirects unauthenticated request to /login', async () => {
      const res = await request(ctx.app).post('/users').send({ username: 'anon_user', password: 'Pass123!' });
      expect(res.status).toBe(302);
    });

    it('returns 403 for regular user', async () => {
      const regular = await makeRegularAgent(ctx);
      const res     = await regular.post('/users').send({ username: 'reg_creates', password: 'Pass123!' });
      expect(res.status).toBe(403);
    });

    it('never returns password in response body', async () => {
      const res = await admin.post('/users').send({ username: 'no_pw_res', password: 'Pass123!' });
      expect(res.status).toBe(201);
      expect(res.body.password).toBeUndefined();
    });
  });

  // ── PUT /users/:id ────────────────────────────────────────────────────────

  describe('PUT /users/:id', () => {
    it('updates username and returns 200 with valid shape', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ username: 'updated_usr' });
      expect(res.status).toBe(200);
      expect(() => UserSchema.parse(res.body)).not.toThrow();
      expect(res.body.username).toBe('updated_usr');
    });

    it('updates email', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ email: 'new@test.com' });
      expect(res.status).toBe(200);
      expect(res.body.email).toBe('new@test.com');
    });

    it('updates first_name and last_name', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ first_name: 'Jane', last_name: "O'Brien" });
      expect(res.status).toBe(200);
      expect(res.body.first_name).toBe('Jane');
    });

    it('returns 404 for non-existent user', async () => {
      const res = await admin.put('/users/999999').send({ username: 'ghost' });
      expect(res.status).toBe(404);
    });

    it('returns 409 or 400 for duplicate username', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ username: 'admin_usr' });
      expect([400, 409]).toContain(res.status);
    });

    it('returns 400 for invalid email format', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ email: 'notanemail' });
      expect(res.status).toBe(400);
    });

    it('redirects unauthenticated request to /login', async () => {
      const res = await request(ctx.app).put(`/users/${ctx.regularId}`).send({ username: 'anon_upd' });
      expect(res.status).toBe(302);
    });

    it('returns 403 for regular user updating other user', async () => {
      const regular = await makeRegularAgent(ctx);
      const res     = await regular.put(`/users/${ctx.adminId}`).send({ username: 'hacker' });
      expect(res.status).toBe(403);
    });

    it('never returns password in response body', async () => {
      const res = await admin.put(`/users/${ctx.regularId}`).send({ first_name: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body.password).toBeUndefined();
    });
  });

  // ── DELETE /users/:id ─────────────────────────────────────────────────────

  describe('DELETE /users/:id', () => {
    it('deletes user and returns 204', async () => {
      const user = ctx.svc.createUser({ username: 'del_me', password: 'Pass123!', is_active: 1 });
      const res  = await admin.delete(`/users/${user.id}`);
      expect(res.status).toBe(204);
    });

    it('deleted user is no longer returned by GET', async () => {
      const user = ctx.svc.createUser({ username: 'del_check', password: 'Pass123!', is_active: 1 });
      await admin.delete(`/users/${user.id}`);
      expect((await admin.get(`/users/${user.id}`)).status).toBe(404);
    });

    it('returns 404 for non-existent user', async () => {
      expect((await admin.delete('/users/999999')).status).toBe(404);
    });

    it('redirects unauthenticated request to /login', async () => {
      expect((await request(ctx.app).delete(`/users/${ctx.regularId}`)).status).toBe(302);
    });

    it('returns 403 for regular user', async () => {
      const regular = await makeRegularAgent(ctx);
      expect((await regular.delete(`/users/${ctx.adminId}`)).status).toBe(403);
    });

    it('GET /users still returns remaining users after deletion', async () => {
      const user = ctx.svc.createUser({ username: 'del_one', password: 'Pass123!', is_active: 1 });
      await admin.delete(`/users/${user.id}`);
      const res = await admin.get('/users');
      expect((res.body as unknown[]).length).toBeGreaterThanOrEqual(2);
    });
  });

  // ── PATCH /users/:id/toggle-active ────────────────────────────────────────

  describe('PATCH /users/:id/toggle-active', () => {
    it('toggles active user to inactive', async () => {
      const res = await admin.patch(`/users/${ctx.regularId}/toggle-active`);
      expect(res.status).toBe(200);
      expect(() => UserSchema.parse(res.body)).not.toThrow();
      expect(res.body.is_active).toBe(0);
    });

    it('toggles inactive user to active', async () => {
      const user = ctx.svc.createUser({ username: 'toggle_usr', password: 'Pass123!', is_active: 0 });
      const res  = await admin.patch(`/users/${user.id}/toggle-active`);
      expect(res.status).toBe(200);
      expect(res.body.is_active).toBe(1);
    });

    it('returns 404 for non-existent user', async () => {
      expect((await admin.patch('/users/999999/toggle-active')).status).toBe(404);
    });

    it('redirects unauthenticated request to /login', async () => {
      expect((await request(ctx.app).patch(`/users/${ctx.regularId}/toggle-active`)).status).toBe(302);
    });

    it('returns 403 for regular user', async () => {
      const regular = await makeRegularAgent(ctx);
      expect((await regular.patch(`/users/${ctx.adminId}/toggle-active`)).status).toBe(403);
    });

    it('deactivated user cannot log in', async () => {
      await admin.patch(`/users/${ctx.regularId}/toggle-active`);
      const res = await request(ctx.app).post('/login').send({ username: 'regular_usr', password: 'Pass123!' });
      expect(res.status).toBe(401);
    });

    it('reactivated user can log in', async () => {
      const user = ctx.svc.createUser({ username: 'reactivate_me', password: 'Pass123!', is_active: 0 });
      await admin.patch(`/users/${user.id}/toggle-active`);
      const res = await request(ctx.app).post('/login').send({ username: 'reactivate_me', password: 'Pass123!' });
      expect([200, 302]).toContain(res.status);
    });
  });
});
