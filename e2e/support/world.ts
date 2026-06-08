import { World, IWorldOptions, setWorldConstructor } from '@cucumber/cucumber';
import { Browser, BrowserContext, Page } from '@playwright/test';
import winston from 'winston';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { UserModal } from '../pages/UserModal';
import { ConfirmDialog } from '../pages/ConfirmDialog';

export interface TestUser {
  id: number;
  username: string;
  password: string;
  email?: string;
  first_name?: string;
  last_name?: string;
}

export class CustomWorld extends World {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;

  loginPage!: LoginPage;
  dashboardPage!: DashboardPage;
  userModal!: UserModal;
  confirmDialog!: ConfirmDialog;

  logger!: winston.Logger;
  logFilePath!: string;

  baseUrl: string = process.env.BASE_URL ?? 'http://localhost:3000';
  uniqueSuffix: string = '';

  testUser: TestUser | null = null;
  secondTestUser: TestUser | null = null;
  storedCredentials: { username: string; password: string } | null = null;
  renamedUsername: string | null = null;
  lastApiStatus: number | null = null;
  createdUserIds: number[] = [];

  constructor(options: IWorldOptions) {
    super(options);
  }

  generateUsername(base: string): string {
    return `e2e_${base}${this.uniqueSuffix}`;
  }
}

setWorldConstructor(CustomWorld);
