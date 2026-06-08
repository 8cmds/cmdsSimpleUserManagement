import { Request, Response } from 'express';
import Database from 'better-sqlite3';
import { BaseRouter } from './baseRouter';
import { AuthService } from '../services/authService';
import { RateLimiter } from '../middleware/rateLimiter';
import { requireAuth } from '../middleware/requireAuth';

function getClientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string ?? req.socket.remoteAddress ?? 'unknown')
    .split(',')[0].trim();
}

export class AuthRouter extends BaseRouter {
  private readonly authService: AuthService;
  private readonly rateLimiter: RateLimiter;

  constructor(db: Database.Database) {
    super();
    this.authService = new AuthService(db);
    this.rateLimiter = new RateLimiter(10, 15 * 60 * 1000);
    this.setupRoutes();
  }

  getRateLimiter(): RateLimiter {
    return this.rateLimiter;
  }

  protected setupRoutes(): void {
    this.router.get('/login', this.showLogin.bind(this));
    this.router.post('/login', this.handleLogin.bind(this));
    this.router.post('/logout', requireAuth, this.handleLogout.bind(this));
  }

  private showLogin(req: Request, res: Response): void {
    if (req.session?.userId) {
      res.redirect('/dashboard');
      return;
    }
    res.sendFile('login.html', { root: 'views' });
  }

  private async handleLogin(req: Request, res: Response): Promise<void> {
    const { allowed, retryAfterSec } = this.rateLimiter.check(getClientIp(req));

    if (!allowed) {
      res.status(429).json({
        error: `Too many login attempts. Try again in ${Math.ceil(retryAfterSec / 60)} min.`,
      });
      return;
    }

    const { username, password } = req.body as { username?: string; password?: string };

    try {
      const user = await this.authService.validateCredentials(username ?? '', password ?? '');

      req.session.regenerate((err) => {
        if (err) { res.status(500).json({ error: 'Session error' }); return; }

        req.session.userId   = user.id;
        req.session.username = user.username;
        req.session.isAdmin  = user.is_admin === 1;

        req.session.save((saveErr) => {
          if (saveErr) { res.status(500).json({ error: 'Session save error' }); return; }
          res.redirect('/dashboard');
        });
      });
    } catch (err) {
      res.status(401).json({ error: (err as Error).message });
    }
  }

  private handleLogout(req: Request, res: Response): void {
    req.session.destroy(() => {
      res.clearCookie('sid');
      res.redirect('/login');
    });
  }
}
