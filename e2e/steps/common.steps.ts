import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';
import { loginAsAdmin, apiCreateUser } from '../support/api-helpers';

// ── Preconditions ─────────────────────────────────────────────────────────────

Given('I am on the login page', async function (this: CustomWorld) {
  this.logger.info('step: I am on the login page');
  try {
    await this.loginPage.goto();
  } catch (err) {
    this.logger.error('Failed to navigate to login page', { error: (err as Error).message });
    throw err;
  }
});

Given('I am logged in as admin', async function (this: CustomWorld) {
  this.logger.info('step: I am logged in as admin');
  try {
    await this.loginPage.goto();
    await this.loginPage.login('admin', 'Admin123!');
    await this.loginPage.waitForDashboard();
    await this.dashboardPage.waitForLoad();
  } catch (err) {
    this.logger.error('Failed to log in as admin', { error: (err as Error).message });
    throw err;
  }
});

Given(
  'there is an active user with password {string} in the system',
  async function (this: CustomWorld, password: string) {
    this.logger.info('step: there is an active user in the system');
    const username = this.generateUsername('activeuser');
    const setupCtx  = await this.browser.newContext({ baseURL: this.baseUrl });
    const setupPage = await setupCtx.newPage();
    try {
      await loginAsAdmin(setupPage, this.logger);
      const user = await apiCreateUser(
        setupPage,
        { username, password, is_active: 1 },
        this.logger
      );
      this.createdUserIds.push(user.id);
      this.storedCredentials = { username, password };
      this.logger.debug('active user created', { id: user.id, username });
    } finally {
      await setupCtx.close();
    }
  }
);

Given(
  'there is an inactive user with password {string} in the system',
  async function (this: CustomWorld, password: string) {
    this.logger.info('step: there is an inactive user in the system');
    const username = this.generateUsername('inactiveuser');
    const setupCtx  = await this.browser.newContext({ baseURL: this.baseUrl });
    const setupPage = await setupCtx.newPage();
    try {
      await loginAsAdmin(setupPage, this.logger);
      const user = await apiCreateUser(
        setupPage,
        { username, password, is_active: 0 },
        this.logger
      );
      this.createdUserIds.push(user.id);
      this.storedCredentials = { username, password };
      this.logger.debug('inactive user created', { id: user.id, username });
    } finally {
      await setupCtx.close();
    }
  }
);

Given(
  'there is an active non-admin user with password {string} in the system',
  async function (this: CustomWorld, password: string) {
    this.logger.info('step: there is an active non-admin user in the system');
    const username = this.generateUsername('nonadmin');
    const setupCtx  = await this.browser.newContext({ baseURL: this.baseUrl });
    const setupPage = await setupCtx.newPage();
    try {
      await loginAsAdmin(setupPage, this.logger);
      const user = await apiCreateUser(
        setupPage,
        { username, password, is_active: 1, is_admin: 0 },
        this.logger
      );
      this.createdUserIds.push(user.id);
      this.storedCredentials = { username, password };
      this.logger.debug('non-admin user created', { id: user.id, username });
    } finally {
      await setupCtx.close();
    }
  }
);

Given(
  'there is an active test user with password {string} in the system',
  async function (this: CustomWorld, password: string) {
    this.logger.info('step: there is an active test user with specific password');
    const username = this.generateUsername('testuser');
    const result = await this.page.evaluate(
      async (data): Promise<{ ok: true; id: number } | { ok: false; error: string }> => {
        try {
          const res  = await fetch('/users', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(data),
          });
          const json = (await res.json()) as { id?: number; error?: string };
          if (!res.ok) return { ok: false, error: json.error ?? `HTTP ${res.status}` };
          return { ok: true, id: json.id! };
        } catch (err) {
          return { ok: false, error: String(err) };
        }
      },
      { username, password, is_active: 1 } as Record<string, unknown>
    );
    if (!result.ok) throw new Error(`Failed to create active test user: ${result.error}`);
    this.testUser        = { id: result.id, username, password };
    this.storedCredentials = { username, password };
    this.createdUserIds.push(result.id);
    await this.page.reload();
    await this.dashboardPage.waitForLoad();
    this.logger.debug('active test user created', { id: result.id, username });
  }
);

// ── Actions ───────────────────────────────────────────────────────────────────

When(
  'I fill in the login form with valid admin credentials',
  async function (this: CustomWorld) {
    this.logger.info('step: fill login form with admin credentials');
    try {
      await this.loginPage.fillUsername('admin');
      await this.loginPage.fillPassword('Admin123!');
    } catch (err) {
      this.logger.error('Failed to fill admin credentials', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the login form with that user\'s credentials',
  async function (this: CustomWorld) {
    this.logger.info('step: fill login form with stored credentials');
    if (!this.storedCredentials) throw new Error('No stored credentials – check Given step');
    try {
      await this.loginPage.fillUsername(this.storedCredentials.username);
      await this.loginPage.fillPassword(this.storedCredentials.password);
    } catch (err) {
      this.logger.error('Failed to fill stored credentials', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I enter {string} in the username field',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: enter username', { value });
    try {
      await this.loginPage.fillUsername(value);
    } catch (err) {
      this.logger.error('Failed to enter username', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I enter {string} in the password field',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: enter password');
    try {
      await this.loginPage.fillPassword(value);
    } catch (err) {
      this.logger.error('Failed to enter password', { error: (err as Error).message });
      throw err;
    }
  }
);

When('I click the Login button', async function (this: CustomWorld) {
  this.logger.info('step: click Login button');
  try {
    await this.loginPage.clickLoginButton();
  } catch (err) {
    this.logger.error('Failed to click Login button', { error: (err as Error).message });
    throw err;
  }
});

When('I click the Logout button', async function (this: CustomWorld) {
  this.logger.info('step: click Logout button');
  try {
    await this.dashboardPage.logout();
  } catch (err) {
    this.logger.error('Failed to click Logout button', { error: (err as Error).message });
    throw err;
  }
});

When('I navigate to {string}', async function (this: CustomWorld, path: string) {
  this.logger.info('step: navigate to', { path });
  try {
    await this.page.goto(path);
  } catch (err) {
    this.logger.error('Failed to navigate', { path, error: (err as Error).message });
    throw err;
  }
});

// ── Assertions ────────────────────────────────────────────────────────────────

Then('I should see the dashboard', async function (this: CustomWorld) {
  this.logger.info('step: assert dashboard visible');
  try {
    await this.loginPage.waitForDashboard();
    await this.dashboardPage.waitForLoad();
  } catch (err) {
    this.logger.error('Dashboard not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('I should be on the login page', async function (this: CustomWorld) {
  this.logger.info('step: assert on login page');
  try {
    await expect(this.page).toHaveURL(/\/login/, { timeout: 8_000 });
  } catch (err) {
    this.logger.error('Not on login page', {
      actualUrl: this.page.url(),
      error: (err as Error).message,
    });
    throw err;
  }
});

Then('I should still be on the login page', async function (this: CustomWorld) {
  this.logger.info('step: assert still on login page');
  try {
    await expect(this.page).toHaveURL(/\/login/, { timeout: 5_000 });
  } catch (err) {
    this.logger.error('Not on login page anymore', {
      actualUrl: this.page.url(),
      error: (err as Error).message,
    });
    throw err;
  }
});

Then(
  'the header should display {string}',
  async function (this: CustomWorld, username: string) {
    this.logger.info('step: assert header username', { username });
    try {
      await expect(this.page.locator('#current-username')).toContainText(username, {
        timeout: 5_000,
      });
    } catch (err) {
      this.logger.error('Header username mismatch', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'I should see the login error {string}',
  async function (this: CustomWorld, message: string) {
    this.logger.info('step: assert login error', { message });
    try {
      await expect(this.loginPage.errorBox).toBeVisible({ timeout: 5_000 });
      await expect(this.loginPage.errorBox).toContainText(message);
    } catch (err) {
      this.logger.error('Login error not visible or wrong text', { error: (err as Error).message });
      throw err;
    }
  }
);

Then('the username validation error should be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert username validation error visible');
  try {
    await expect(this.loginPage.usernameFieldError).toHaveClass(/visible/, { timeout: 5_000 });
  } catch (err) {
    this.logger.error('Username validation error not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('the password validation error should be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert password validation error visible');
  try {
    await expect(this.loginPage.passwordFieldError).toHaveClass(/visible/, { timeout: 5_000 });
  } catch (err) {
    this.logger.error('Password validation error not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('the login page heading should be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert login page heading');
  try {
    await expect(this.page.getByText('Sign in to the panel', { exact: false })).toBeVisible({
      timeout: 5_000,
    });
  } catch (err) {
    this.logger.error('Login page heading not visible', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'I should see the success toast {string}',
  async function (this: CustomWorld, text: string) {
    this.logger.info('step: assert success toast', { text });
    try {
      await expect(
        this.page.locator(`.toast.toast-success:has-text("${text}")`)
      ).toBeVisible({ timeout: 8_000 });
    } catch (err) {
      this.logger.error('Success toast not visible', { text, error: (err as Error).message });
      throw err;
    }
  }
);

Then('I should see the text {string}', async function (this: CustomWorld, text: string) {
  this.logger.info('step: assert text on page', { text });
  try {
    await expect(this.page.getByText(text, { exact: false }).first()).toBeVisible({
      timeout: 5_000,
    });
  } catch (err) {
    this.logger.error('Text not visible on page', { text, error: (err as Error).message });
    throw err;
  }
});
