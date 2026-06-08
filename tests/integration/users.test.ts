import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import Database from 'better-sqlite3';
import express from 'express';
import session from 'express-session';
import { runMigrations } from '../../src/database/migrations';
import { UserService } from '../../src/services/userService';
import { AuthRouter } from '../../src/routes/auth';
import { UsersRouter } from '../../src/routes/users';

function buildApp(db: Database.Database) {
  const app = express();
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(session({ secret: 'test-secret', resave: false, saveUninitialized: false }));
  app.use('/', new AuthRouter(db).getRouter());
  app.use('/users', new UsersRouter(db).getRouter());
  return app;
}

async function loginAgent(app: express.Express, username = 'admin_usr', password = 'testpass123') {
  const agent = request.agent(app);
  await agent.post('/login')
    .send(`username=${username}&password=${password}`)
    .set('Content-Type', 'application/x-www-form-urlencoded');
  return agent;
}

describe('Users integration', () => {
  let db: Database.Database;
  let app: express.Express;
  let userService: UserService;
  let adminId: number;

  beforeEach(() => {
    db = new Database(':memory:');
    runMigrations(db);
    userService = new UserService(db);
    const admin = userService.createUser({ username: 'admin_usr', password: 'testpass123', is_admin: 1, is_active: 1 });
    adminId = admin.id;
    userService.createUser({ username: 'user_one', password: 'testpass123', email: 'user1@test.com', is_active: 1 });
    app = buildApp(db);
  });

  afterEach(() => db.close());

  describe('GET /users', () => {
    it('returns user list for authenticated user', async () => {
      const agent = await loginAgent(app);
      const res = await agent.get('/users');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(2);
    });

    it('redirects to /login when not authenticated', async () => {
      const res = await request(app).get('/users');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });

    it('does not expose password field', async () => {
      const agent = await loginAgent(app);
      const res = await agent.get('/users');
      res.body.forEach((u: Record<string, unknown>) => expect(u.password).toBeUndefined());
    });
  });

  describe('GET /users?search=', () => {
    it('filters users by username', async () => {
      const agent = await loginAgent(app);
      const res = await agent.get('/users?search=user_one');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
      expect(res.body[0].username).toBe('user_one');
    });

    it('filters users by email', async () => {
      const agent = await loginAgent(app);
      const res = await agent.get('/users?search=user1@test');
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
    });

    it('returns empty array when no match', async () => {
      const agent = await loginAgent(app);
      const res = await agent.get('/users?search=xyz_absolutely_no_match');
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /users', () => {
    it('creates a new user when authenticated', async () => {
      const agent = await loginAgent(app);
      const res = await agent.post('/users').send({
        username: 'new_user', password: 'newpass123', email: 'new@test.com',
      });
      expect(res.status).toBe(201);
      expect(res.body.username).toBe('new_user');
      expect(res.body.password).toBeUndefined();
    });

    it('returns 400 on duplicate username', async () => {
      const agent = await loginAgent(app);
      await agent.post('/users').send({ username: 'dup_user', password: 'pass123' });
      const res = await agent.post('/users').send({ username: 'dup_user', password: 'pass456' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    });

    it('returns 400 on invalid username format', async () => {
      const agent = await loginAgent(app);
      const res = await agent.post('/users').send({ username: 'x', password: 'pass123' });
      expect(res.status).toBe(400);
    });

    it('returns 400 on invalid email', async () => {
      const agent = await loginAgent(app);
      const res = await agent.post('/users').send({ username: 'valid_usr', password: 'pass123', email: 'not-email' });
      expect(res.status).toBe(400);
    });

    it('returns 302 redirect when not authenticated', async () => {
      const res = await request(app).post('/users').send({ username: 'xxx', password: 'pass123' });
      expect(res.status).toBe(302);
    });
  });

  describe('PUT /users/:id', () => {
    it('updates user fields', async () => {
      const agent = await loginAgent(app);
      const user = userService.createUser({ username: 'update_me', password: 'pass123' });
      const res = await agent.put(`/users/${user.id}`).send({ first_name: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body.first_name).toBe('Updated');
    });

    it('returns 404 for non-existent user', async () => {
      const agent = await loginAgent(app);
      const res = await agent.put('/users/99999').send({ first_name: 'X' });
      expect(res.status).toBe(404);
    });

    it('returns 302 redirect when not authenticated', async () => {
      const res = await request(app).put('/users/1').send({ first_name: 'X' });
      expect(res.status).toBe(302);
    });

    it('returns 400 for invalid id', async () => {
      const agent = await loginAgent(app);
      const res = await agent.put('/users/abc').send({ first_name: 'X' });
      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /users/:id', () => {
    it('deletes a user', async () => {
      const agent = await loginAgent(app);
      const user = userService.createUser({ username: 'delete_me', password: 'pass123' });
      const res = await agent.delete(`/users/${user.id}`);
      expect(res.status).toBe(204);
      expect(userService.getUserById(user.id)).toBeUndefined();
    });

    it('returns 403 when trying to delete own account', async () => {
      const agent = await loginAgent(app);
      const res = await agent.delete(`/users/${adminId}`);
      expect(res.status).toBe(403);
    });

    it('returns 404 for non-existent user', async () => {
      const agent = await loginAgent(app);
      const res = await agent.delete('/users/99999');
      expect(res.status).toBe(404);
    });

    it('returns 302 redirect when not authenticated', async () => {
      const res = await request(app).delete('/users/1');
      expect(res.status).toBe(302);
    });
  });
});
