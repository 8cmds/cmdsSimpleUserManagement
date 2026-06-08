import express, { Request, Response, NextFunction } from 'express';
import session from 'express-session';
import Database from 'better-sqlite3';
import { AuthRouter } from '../../src/routes/auth';
import { UsersRouter } from '../../src/routes/users';
import { testLogger } from './logger';

export function buildApp(db: Database.Database): express.Express {
  const app = express();

  app.use((req: Request, res: Response, next: NextFunction) => {
    const t0 = Date.now();
    res.on('finish', () => {
      testLogger.http(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - t0}ms)`);
    });
    next();
  });
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(session({
    secret: 'api-test-secret',
    resave: false,
    saveUninitialized: false,
    name: 'sid',
  }));
  app.use('/', new AuthRouter(db).getRouter());
  app.use('/users', new UsersRouter(db).getRouter());
  app.get('/dashboard', (req, res) => {
    if (!req.session?.userId) { res.redirect('/login'); return; }
    res.send(
      `<html><body data-user-id="${req.session.userId}" ` +
      `data-username="${req.session.username}">dashboard</body></html>`
    );
  });
  return app;
}
