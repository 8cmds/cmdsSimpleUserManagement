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
  app.get('/dashboard', (req, res) => {
    if (!req.session?.userId) { res.redirect('/login'); return; }
    res.send(`<html><body data-user-id="${req.session.userId}">dashboard</body></html>`);
  });
  return app;
}

describe('Auth integration', () => {
  let db: Database.Database;
  let app: express.Express;

  beforeEach(() => {
    db = new Database(':memory:');
    runMigrations(db);
    const users = new UserService(db);
    users.createUser({ username: 'test_user', password: 'testpass123', is_active: 1 });
    users.createUser({ username: 'inactive',  password: 'testpass123', is_active: 0 });
    app = buildApp(db);
  });

  afterEach(() => db.close());

  describe('POST /login', () => {
    it('redirects to /dashboard on success', async () => {
      const res = await request(app)
        .post('/login')
        .send('username=test_user&password=testpass123')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/dashboard');
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app)
        .post('/login')
        .send('username=test_user&password=wrongpass')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      expect(res.status).toBe(401);
      expect(res.body.error).toBeTruthy();
    });

    it('returns 401 for non-existent user', async () => {
      const res = await request(app)
        .post('/login')
        .send('username=nobody_xyz&password=testpass123')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      expect(res.status).toBe(401);
    });

    it('returns 401 for missing credentials', async () => {
      const res = await request(app)
        .post('/login')
        .send('username=&password=')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      expect(res.status).toBe(401);
    });

    it('returns 401 for inactive user', async () => {
      const res = await request(app)
        .post('/login')
        .send('username=inactive&password=testpass123')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /logout', () => {
    it('redirects to /login after logout', async () => {
      const agent = request.agent(app);
      await agent.post('/login')
        .send('username=test_user&password=testpass123')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      const res = await agent.post('/logout');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });

    it('redirects to /login when not logged in', async () => {
      const res = await request(app).post('/logout');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });
  });

  describe('GET /dashboard', () => {
    it('redirects to /login when not authenticated', async () => {
      const res = await request(app).get('/dashboard');
      expect(res.status).toBe(302);
      expect(res.headers.location).toBe('/login');
    });

    it('returns 200 for authenticated user', async () => {
      const agent = request.agent(app);
      await agent.post('/login')
        .send('username=test_user&password=testpass123')
        .set('Content-Type', 'application/x-www-form-urlencoded');
      const res = await agent.get('/dashboard');
      expect(res.status).toBe(200);
    });
  });
});
