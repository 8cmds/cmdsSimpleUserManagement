import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';
import { loginAsAdmin, apiCreateUser } from '../support/api-helpers';

// ── Preconditions ─────────────────────────────────────────────────────────────

Given(
  'there is also a test user in the system',
  async function (this: CustomWorld) {
    this.logger.info('step: create also a test user (for authorization tests)');
    const username = this.generateUsername('authtest');
    const password = 'Pass123!';

    // Create test user using a separate admin context (current user is non-admin)
    const setupCtx  = await this.browser.newContext({ baseURL: this.baseUrl });
    const setupPage = await setupCtx.newPage();
    try {
      await loginAsAdmin(setupPage, this.logger);
      const user = await apiCreateUser(
        setupPage,
        { username, password, is_active: 1 },
        this.logger
      );
      this.testUser = { id: user.id, username, password };
      this.createdUserIds.push(user.id);
      this.logger.debug('also test user created', { id: user.id, username });
    } finally {
      await setupCtx.close();
    }
  }
);

// ── UI Assertions ─────────────────────────────────────────────────────────────

Then('the Add User button should not be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert Add User button not visible');
  try {
    await this.dashboardPage.waitForLoad();
    await expect(this.dashboardPage.addUserButton).not.toBeVisible({ timeout: 5_000 });
  } catch (err) {
    this.logger.error('Add User button is visible for non-admin', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'the user table should not contain any action buttons',
  async function (this: CustomWorld) {
    this.logger.info('step: assert no action buttons in table');
    try {
      await this.dashboardPage.waitForLoad();
      await expect(
        this.dashboardPage.tableBody.locator('[data-action="edit"]')
      ).toHaveCount(0, { timeout: 5_000 });
      await expect(
        this.dashboardPage.tableBody.locator('[data-action="delete"]')
      ).toHaveCount(0);
      await expect(
        this.dashboardPage.tableBody.locator('[data-action="toggle"]')
      ).toHaveCount(0);
    } catch (err) {
      this.logger.error('Action buttons found in table for non-admin', { error: (err as Error).message });
      throw err;
    }
  }
);

// ── API Calls ─────────────────────────────────────────────────────────────────

When('I send a POST API request to create a new user', async function (this: CustomWorld) {
  this.logger.info('step: POST /users as non-admin');
  try {
    const status = await this.page.evaluate(async (): Promise<number> => {
      const res = await fetch('/users', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ username: 'e2e_forbidden_test', password: 'Pass123!' }),
      });
      return res.status;
    });
    this.lastApiStatus = status;
    this.logger.debug('POST /users response status', { status });
  } catch (err) {
    this.logger.error('API POST request failed unexpectedly', { error: (err as Error).message });
    throw err;
  }
});

When('I send a DELETE API request for the test user', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  const { id } = this.testUser;
  this.logger.info('step: DELETE /users/:id as non-admin', { id });
  try {
    const status = await this.page.evaluate(async (userId: number): Promise<number> => {
      const res = await fetch(`/users/${userId}`, { method: 'DELETE' });
      return res.status;
    }, id);
    this.lastApiStatus = status;
    this.logger.debug('DELETE /users response status', { status });
  } catch (err) {
    this.logger.error('API DELETE request failed unexpectedly', { error: (err as Error).message });
    throw err;
  }
});

When('I send a DELETE API request for my own account', async function (this: CustomWorld) {
  this.logger.info('step: DELETE own account via API');
  try {
    const myIdStr = await this.page.locator('body').getAttribute('data-user-id');
    const myId    = parseInt(myIdStr ?? '0', 10);
    const status  = await this.page.evaluate(
      async (userId: number): Promise<number> => {
        const res = await fetch(`/users/${userId}`, { method: 'DELETE' });
        return res.status;
      },
      myId
    );
    this.lastApiStatus = status;
    this.logger.debug('DELETE own account status', { status });
  } catch (err) {
    this.logger.error('API self-delete request failed unexpectedly', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'the API response status should be {int}',
  async function (this: CustomWorld, expectedStatus: number) {
    this.logger.info('step: assert API response status', { expectedStatus });
    try {
      expect(this.lastApiStatus).toBe(expectedStatus);
    } catch (err) {
      this.logger.error('API status mismatch', {
        expected: expectedStatus,
        actual: this.lastApiStatus,
        error: (err as Error).message,
      });
      throw err;
    }
  }
);
