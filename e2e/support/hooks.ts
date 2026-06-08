import {
  Before,
  After,
  BeforeAll,
  AfterAll,
  ITestCaseHookParameter,
  Status,
  setDefaultTimeout,
} from '@cucumber/cucumber';
import http from 'http';

setDefaultTimeout(30_000);

import { chromium, Browser } from '@playwright/test';
import fs from 'fs';
import { CustomWorld } from './world';
import { createScenarioLogger } from './logger';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { UserModal } from '../pages/UserModal';
import { ConfirmDialog } from '../pages/ConfirmDialog';
import { loginAsAdmin } from './api-helpers';

let sharedBrowser: Browser;
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';

function resetRateLimiter(): Promise<void> {
  return new Promise((resolve) => {
    const url = new URL('/test/reset-rate-limit', BASE_URL);
    const req = http.request(
      { hostname: url.hostname, port: url.port || 3000, path: url.pathname, method: 'POST' },
      () => resolve()
    );
    req.on('error', () => resolve());
    req.end();
  });
}

BeforeAll(async () => {
  sharedBrowser = await chromium.launch({
    headless: process.env.HEADLESS !== 'false',
  });
});

AfterAll(async () => {
  await sharedBrowser?.close();
});

Before(async function (this: CustomWorld, { pickle }: ITestCaseHookParameter) {
  await resetRateLimiter();
  const { logger, filePath } = createScenarioLogger(pickle.name);
  this.logger      = logger;
  this.logFilePath = filePath;

  this.browser = sharedBrowser;
  this.context = await sharedBrowser.newContext({ baseURL: this.baseUrl });
  this.page    = await this.context.newPage();

  this.loginPage     = new LoginPage(this.page, this.logger);
  this.dashboardPage = new DashboardPage(this.page, this.logger);
  this.userModal     = new UserModal(this.page, this.logger);
  this.confirmDialog = new ConfirmDialog(this.page, this.logger);

  this.uniqueSuffix      = `_${Date.now().toString(36)}`;
  this.testUser          = null;
  this.secondTestUser    = null;
  this.storedCredentials = null;
  this.renamedUsername   = null;
  this.lastApiStatus     = null;
  this.createdUserIds    = [];
});

After(async function (this: CustomWorld, scenario: ITestCaseHookParameter) {
  const failed = scenario.result?.status === Status.FAILED;

  if (this.createdUserIds.length > 0) {
    this.logger.info('cleanup: deleting test users', { ids: this.createdUserIds });
    const cleanupPage = await this.context.newPage();
    try {
      await cleanupPage.goto('/dashboard');
      if (cleanupPage.url().includes('/login')) {
        await loginAsAdmin(cleanupPage);
      }
      for (const id of this.createdUserIds) {
        try {
          await cleanupPage.evaluate(
            (userId) => fetch(`/users/${userId}`, { method: 'DELETE' }),
            id
          );
          this.logger.debug('cleanup: deleted user', { id });
        } catch {
          this.logger.debug('cleanup: user already gone', { id });
        }
      }
    } catch (err) {
      this.logger.warn('cleanup failed – orphaned e2e_ users may remain', {
        error: (err as Error).message,
      });
    } finally {
      await cleanupPage.close();
    }
  }

  if (failed) {
    this.logger.error(`FAILED: "${scenario.pickle.name}"`);
    try {
      const screenshot = await this.page.screenshot({ fullPage: true });
      this.attach(screenshot, 'image/png');
    } catch {
      /* page may already be closed */
    }
    try {
      const logContent = fs.readFileSync(this.logFilePath, 'utf8');
      this.attach(logContent, 'text/plain');
    } catch {
      /* log file may not have flushed yet */
    }
  }

  this.logger.info('■ Scenario end');
  await this.context.close();
});
