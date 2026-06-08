import express, { Request, Response, NextFunction } from 'express';
import session from 'express-session';
import path from 'path';
import fs from 'fs';
import { createDatabase } from './database/connection';
import { runMigrations, seedAdmin } from './database/migrations';
import { AuthRouter } from './routes/auth';
import { UsersRouter } from './routes/users';
import { requireAuth } from './middleware/requireAuth';
import { createSwaggerRouter } from './swagger';

export class Application {
  private readonly expressApp: express.Application;
  private readonly db: ReturnType<typeof createDatabase>;

  constructor(dbPath?: string) {
    this.expressApp = express();
    this.db = createDatabase(dbPath);
    this.bootstrap();
  }

  private bootstrap(): void {
    runMigrations(this.db);
    seedAdmin(this.db);
    this.setupSecurity();
    this.setupParsers();
    this.setupStatic();
    this.setupSession();
    this.setupRoutes();
    this.setupErrorHandlers();
  }

  private setupSecurity(): void {
    this.expressApp.use((_req: Request, res: Response, next: NextFunction) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
      res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
      res.removeHeader('X-Powered-By');
      next();
    });
  }

  private setupParsers(): void {
    this.expressApp.use(express.json({ limit: '50kb' }));
    this.expressApp.use(express.urlencoded({ extended: true, limit: '50kb' }));
  }

  private setupStatic(): void {
    this.expressApp.use(express.static(path.join(process.cwd(), 'public'), {
      etag: true,
      lastModified: true,
    }));
  }

  private setupSession(): void {
    this.expressApp.use(session({
      secret: process.env.SESSION_SECRET ?? 'cmds-dev-secret-change-in-production',
      resave: false,
      saveUninitialized: false,
      name: 'sid',
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 8 * 60 * 60 * 1000,
      },
    }));
  }

  private injectSession(html: string, req: Request): string {
    const username = req.session.username ?? '';
    const safeUsername = username.replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
    return html
      .replace('__USER_ID__', String(req.session.userId ?? ''))
      .replace(/__USERNAME__/g, safeUsername)
      .replace('__IS_ADMIN__', req.session.isAdmin ? '1' : '0');
  }

  private setupRoutes(): void {
    const authRouter = new AuthRouter(this.db);
    this.expressApp.use('/', authRouter.getRouter());
    this.expressApp.use('/users', new UsersRouter(this.db).getRouter());
    this.expressApp.use('/api-docs', createSwaggerRouter());

    if (process.env.NODE_ENV !== 'production') {
      this.expressApp.post('/test/reset-rate-limit', (_req: Request, res: Response) => {
        authRouter.getRateLimiter().reset();
        res.json({ ok: true });
      });
    }

    this.expressApp.get('/', (_req: Request, res: Response) => res.redirect('/dashboard'));

    this.expressApp.get('/dashboard', requireAuth, (req: Request, res: Response) => {
      const html = fs.readFileSync(path.join(process.cwd(), 'views', 'dashboard.html'), 'utf8');
      res.send(this.injectSession(html, req));
    });

    this.expressApp.get('/profile/:id', requireAuth, (req: Request, res: Response) => {
      const profileId = parseInt(req.params.id, 10);
      if (isNaN(profileId)) {
        res.status(400).send('Invalid user ID');
        return;
      }
      const html = fs.readFileSync(path.join(process.cwd(), 'views', 'user.html'), 'utf8');
      res.send(this.injectSession(html, req));
    });
  }

  private setupErrorHandlers(): void {
    this.expressApp.use((_req: Request, res: Response) => {
      res.status(404).send(`<!DOCTYPE html><html lang="en"><head>
        <meta charset="UTF-8"><title>404</title>
        <link rel="stylesheet" href="/css/style.css"></head>
        <body><div class="error-page">
          <div class="error-code">404</div>
          <p>Page not found</p>
          <a href="/dashboard" class="btn btn-primary">Back to dashboard</a>
        </div></body></html>`);
    });

    this.expressApp.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
      console.error(err.stack);
      res.status(500).json({ error: 'Internal server error' });
    });
  }

  listen(port: number): void {
    this.expressApp.listen(port, () => {
      console.log(`Server running at http://localhost:${port}`);
      console.log(`Default login: admin / Admin123!`);
    });
  }

  get app(): express.Application {
    return this.expressApp;
  }
}

if (require.main === module) {
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  new Application().listen(PORT);
}
