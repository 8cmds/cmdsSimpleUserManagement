import { Request, Response } from 'express';
import Database from 'better-sqlite3';
import { BaseRouter } from './baseRouter';
import { UserService } from '../services/userService';
import { requireAuth, requireAdmin } from '../middleware/requireAuth';
import { CreateUserInput, UpdateUserInput } from '../types';

const NOT_FOUND_MSG = 'User not found';

export class UsersRouter extends BaseRouter {
  private readonly userService: UserService;

  constructor(db: Database.Database) {
    super();
    this.userService = new UserService(db);
    this.setupRoutes();
  }

  protected setupRoutes(): void {
    this.router.use(requireAuth);
    this.router.get('/',                    this.list.bind(this));
    this.router.get('/:id',                 this.getById.bind(this));
    this.router.post('/',                   requireAdmin, this.create.bind(this));
    this.router.put('/:id',                 requireAdmin, this.update.bind(this));
    this.router.delete('/:id',              requireAdmin, this.remove.bind(this));
    this.router.patch('/:id/toggle-active', requireAdmin, this.toggleActive.bind(this));
  }

  private list(req: Request, res: Response): void {
    const search = req.query.search as string | undefined;
    const users  = search ? this.userService.searchUsers(search) : this.userService.getAllUsers();
    res.json(users.map(({ password: _, ...u }) => u));
  }

  private getById(req: Request, res: Response): void {
    const id = this.parseId(req, res);
    if (id === null) return;
    const user = this.userService.getUserById(id);
    if (!user) {
      res.status(404).json({ error: NOT_FOUND_MSG });
      return;
    }
    const { password: _, ...safe } = user;
    res.json(safe);
  }

  private create(req: Request, res: Response): void {
    try {
      const user = this.userService.createUser(req.body as CreateUserInput);
      const { password: _, ...safe } = user;
      res.status(201).json(safe);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  }

  private update(req: Request, res: Response): void {
    const id = this.parseId(req, res);
    if (id === null) return;

    try {
      const user = this.userService.updateUser(id, req.body as UpdateUserInput);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (err) {
      const msg = (err as Error).message;
      res.status(msg === NOT_FOUND_MSG ? 404 : 400).json({ error: msg });
    }
  }

  private remove(req: Request, res: Response): void {
    const id = this.parseId(req, res);
    if (id === null) return;

    if (req.session.userId === id) {
      res.status(403).json({ error: 'Cannot delete your own account' });
      return;
    }

    try {
      this.userService.deleteUser(id);
      res.status(204).send();
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  }

  private toggleActive(req: Request, res: Response): void {
    const id = this.parseId(req, res);
    if (id === null) return;

    if (req.session.userId === id) {
      res.status(403).json({ error: 'Cannot deactivate your own account' });
      return;
    }

    try {
      const user = this.userService.toggleActive(id);
      const { password: _, ...safe } = user;
      res.json(safe);
    } catch (err) {
      res.status(404).json({ error: (err as Error).message });
    }
  }

  private parseId(req: Request, res: Response): number | null {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ error: 'Invalid user ID' });
      return null;
    }
    return id;
  }
}
