import { Request, Response, NextFunction } from 'express';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.session?.userId) {
    next();
    return;
  }
  res.redirect('/login');
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (req.session?.userId && req.session?.isAdmin) {
    next();
    return;
  }
  if (!req.session?.userId) {
    res.redirect('/login');
    return;
  }
  res.status(403).json({ error: 'Forbidden' });
}
