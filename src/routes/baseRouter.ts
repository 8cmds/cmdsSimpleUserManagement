import { Router } from 'express';

export abstract class BaseRouter {
  protected readonly router: Router;

  constructor() {
    this.router = Router();
  }

  protected abstract setupRoutes(): void;

  getRouter(): Router {
    return this.router;
  }
}
