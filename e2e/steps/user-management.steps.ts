import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';

// ── Helper: create user via current page session ──────────────────────────────

async function createUserViaApi(
  world: CustomWorld,
  payload: Record<string, unknown>
): Promise<{ id: number; username: string }> {
  const result = await world.page.evaluate(
    async (data): Promise<{ ok: true; id: number; username: string } | { ok: false; error: string }> => {
      try {
        const res  = await fetch('/users', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify(data),
        });
        const json = (await res.json()) as { id?: number; username?: string; error?: string };
        if (!res.ok) return { ok: false, error: json.error ?? `HTTP ${res.status}` };
        return { ok: true, id: json.id!, username: json.username! };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    },
    payload
  );
  if (!result.ok) throw new Error(`API create user failed: ${result.error}`);
  return result;
}

// ── Preconditions ─────────────────────────────────────────────────────────────

Given('there is a test user in the system', async function (this: CustomWorld) {
  this.logger.info('step: create test user via API');
  const username = this.generateUsername('testuser');
  const password = 'Pass123!';
  try {
    const user = await createUserViaApi(this, { username, password, is_active: 1 });
    this.testUser = { id: user.id, username, password };
    this.createdUserIds.push(user.id);
    await this.page.reload();
    await this.dashboardPage.waitForLoad();
    this.logger.debug('test user created', { id: user.id, username });
  } catch (err) {
    this.logger.error('Failed to create test user', { error: (err as Error).message });
    throw err;
  }
});

Given('there is a second test user in the system', async function (this: CustomWorld) {
  this.logger.info('step: create second test user via API');
  const username = this.generateUsername('testuser2');
  const password = 'Pass123!';
  try {
    const user = await createUserViaApi(this, { username, password, is_active: 1 });
    this.secondTestUser = { id: user.id, username, password };
    this.createdUserIds.push(user.id);
    await this.page.reload();
    await this.dashboardPage.waitForLoad();
    this.logger.debug('second test user created', { id: user.id, username });
  } catch (err) {
    this.logger.error('Failed to create second test user', { error: (err as Error).message });
    throw err;
  }
});

Given('there is an active test user in the system', async function (this: CustomWorld) {
  this.logger.info('step: create active test user');
  const username = this.generateUsername('activetest');
  const password = 'Pass123!';
  try {
    const user = await createUserViaApi(this, { username, password, is_active: 1 });
    this.testUser        = { id: user.id, username, password };
    this.storedCredentials = { username, password };
    this.createdUserIds.push(user.id);
    await this.page.reload();
    await this.dashboardPage.waitForLoad();
    this.logger.debug('active test user created', { id: user.id, username });
  } catch (err) {
    this.logger.error('Failed to create active test user', { error: (err as Error).message });
    throw err;
  }
});

Given('there is an inactive test user in the system', async function (this: CustomWorld) {
  this.logger.info('step: create inactive test user');
  const username = this.generateUsername('inactivetest');
  const password = 'Pass123!';
  try {
    const user = await createUserViaApi(this, { username, password, is_active: 0 });
    this.testUser = { id: user.id, username, password };
    this.createdUserIds.push(user.id);
    await this.page.reload();
    await this.dashboardPage.waitForLoad();
    this.logger.debug('inactive test user created', { id: user.id, username });
  } catch (err) {
    this.logger.error('Failed to create inactive test user', { error: (err as Error).message });
    throw err;
  }
});

Given(
  'there is a test user with email {string} in the system',
  async function (this: CustomWorld, email: string) {
    this.logger.info('step: create test user with email', { email });
    const username = this.generateUsername('emailtest');
    const password = 'Pass123!';
    try {
      const user = await createUserViaApi(this, { username, password, email, is_active: 1 });
      this.testUser = { id: user.id, username, password, email };
      this.createdUserIds.push(user.id);
      await this.page.reload();
      await this.dashboardPage.waitForLoad();
      this.logger.debug('test user with email created', { id: user.id, username, email });
    } catch (err) {
      this.logger.error('Failed to create test user with email', { error: (err as Error).message });
      throw err;
    }
  }
);

Given(
  'there is a test user with first name {string} in the system',
  async function (this: CustomWorld, firstName: string) {
    this.logger.info('step: create test user with first name', { firstName });
    const username = this.generateUsername('fntest');
    const password = 'Pass123!';
    try {
      const user = await createUserViaApi(this, {
        username, password, first_name: firstName, is_active: 1,
      });
      this.testUser = { id: user.id, username, password, first_name: firstName };
      this.createdUserIds.push(user.id);
      await this.page.reload();
      await this.dashboardPage.waitForLoad();
      this.logger.debug('test user with first name created', { id: user.id, username });
    } catch (err) {
      this.logger.error('Failed to create test user with first name', { error: (err as Error).message });
      throw err;
    }
  }
);

// ── Dashboard – toolbar ───────────────────────────────────────────────────────

When('I click the Add User button', async function (this: CustomWorld) {
  this.logger.info('step: click Add User button');
  try {
    await this.dashboardPage.clickAddUser();
  } catch (err) {
    this.logger.error('Failed to click Add User button', { error: (err as Error).message });
    throw err;
  }
});

// ── Form – open assertions ────────────────────────────────────────────────────

Then('I should see the Add User form', async function (this: CustomWorld) {
  this.logger.info('step: assert Add User form visible');
  try {
    await this.userModal.waitForOpen();
    await expect(this.userModal.title).toContainText('Add', { timeout: 3_000 });
  } catch (err) {
    this.logger.error('Add User form not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('I should see the Edit User form', async function (this: CustomWorld) {
  this.logger.info('step: assert Edit User form visible');
  try {
    await this.userModal.waitForOpen();
    await expect(this.userModal.title).toContainText('Edit', { timeout: 3_000 });
  } catch (err) {
    this.logger.error('Edit User form not visible', { error: (err as Error).message });
    throw err;
  }
});

// ── Form – fill fields ────────────────────────────────────────────────────────

When('I fill in the required user fields', async function (this: CustomWorld) {
  this.logger.info('step: fill required user fields');
  const username = this.generateUsername('newuser');
  const password = 'Pass123!';
  try {
    await this.userModal.fillUsername(username);
    await this.userModal.fillPassword(password);
    this.testUser = { id: 0, username, password };
    this.logger.debug('required fields filled', { username });
  } catch (err) {
    this.logger.error('Failed to fill required fields', { error: (err as Error).message });
    throw err;
  }
});

When('I fill in the email field with a unique test email', async function (this: CustomWorld) {
  const email = `e2e_test${this.uniqueSuffix}@example.com`;
  this.logger.info('step: fill unique test email', { email });
  try {
    await this.userModal.fillEmail(email);
  } catch (err) {
    this.logger.error('Failed to fill unique test email', { error: (err as Error).message });
    throw err;
  }
});

When(
  'I fill in the email field with {string}',
  async function (this: CustomWorld, email: string) {
    this.logger.info('step: fill email field', { email });
    try {
      await this.userModal.fillEmail(email);
    } catch (err) {
      this.logger.error('Failed to fill email field', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the first name field with {string}',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: fill first name', { value });
    try {
      await this.userModal.fillFirstName(value);
    } catch (err) {
      this.logger.error('Failed to fill first name', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the last name field with {string}',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: fill last name', { value });
    try {
      await this.userModal.fillLastName(value);
    } catch (err) {
      this.logger.error('Failed to fill last name', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the password field with {string}',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: fill password field');
    try {
      await this.userModal.fillPassword(value);
    } catch (err) {
      this.logger.error('Failed to fill password field', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the username field in the form with {string}',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: fill username field in form', { value });
    try {
      await this.userModal.fillUsername(value);
    } catch (err) {
      this.logger.error('Failed to fill username in form', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the username field in the form with a unique test username',
  async function (this: CustomWorld) {
    const username = this.generateUsername('uniquetest');
    this.logger.info('step: fill unique test username', { username });
    try {
      await this.userModal.fillUsername(username);
    } catch (err) {
      this.logger.error('Failed to fill unique test username', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I fill in the username field in the form with the test user\'s username',
  async function (this: CustomWorld) {
    if (!this.testUser) throw new Error('No test user – check Given step');
    this.logger.info('step: fill test user username in form', { username: this.testUser.username });
    try {
      await this.userModal.fillUsername(this.testUser.username);
    } catch (err) {
      this.logger.error('Failed to fill test user username', { error: (err as Error).message });
      throw err;
    }
  }
);

When('I fill in the password field in the form with {string}',
  async function (this: CustomWorld, value: string) {
    this.logger.info('step: fill password in form');
    try {
      await this.userModal.fillPassword(value);
    } catch (err) {
      this.logger.error('Failed to fill password in form', { error: (err as Error).message });
      throw err;
    }
  }
);

When('I check the Is Active checkbox', async function (this: CustomWorld) {
  this.logger.info('step: check Is Active checkbox');
  try {
    await this.userModal.checkIsActive();
  } catch (err) {
    this.logger.error('Failed to check Is Active', { error: (err as Error).message });
    throw err;
  }
});

When('I check the Is Admin checkbox', async function (this: CustomWorld) {
  this.logger.info('step: check Is Admin checkbox');
  try {
    await this.userModal.checkIsAdmin();
  } catch (err) {
    this.logger.error('Failed to check Is Admin', { error: (err as Error).message });
    throw err;
  }
});

When(
  'I clear and fill in the username field with a new unique username',
  async function (this: CustomWorld) {
    const newUsername = this.generateUsername('renamed');
    this.logger.info('step: clear and fill username with new unique', { newUsername });
    try {
      await this.userModal.fillUsername('');
      await this.userModal.fillUsername(newUsername);
      this.renamedUsername = newUsername;
    } catch (err) {
      this.logger.error('Failed to clear and fill username', { error: (err as Error).message });
      throw err;
    }
  }
);

When(
  'I clear and fill in the username field with the second test user\'s username',
  async function (this: CustomWorld) {
    if (!this.secondTestUser) throw new Error('No second test user – check Given step');
    const { username } = this.secondTestUser;
    this.logger.info('step: fill second test user username', { username });
    try {
      await this.userModal.fillUsername('');
      await this.userModal.fillUsername(username);
    } catch (err) {
      this.logger.error('Failed to fill second test user username', { error: (err as Error).message });
      throw err;
    }
  }
);

When('I click the Submit button', async function (this: CustomWorld) {
  this.logger.info('step: click Submit button');
  try {
    await this.userModal.submit();
  } catch (err) {
    this.logger.error('Failed to click Submit', { error: (err as Error).message });
    throw err;
  }
});

When('I click the Cancel button in the form', async function (this: CustomWorld) {
  this.logger.info('step: click Cancel in form');
  try {
    await this.userModal.cancel();
  } catch (err) {
    this.logger.error('Failed to click Cancel in form', { error: (err as Error).message });
    throw err;
  }
});

// ── Table actions ─────────────────────────────────────────────────────────────

When('I click the Edit button for the test user', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  this.logger.info('step: click Edit for test user', { username: this.testUser.username });
  try {
    await this.dashboardPage.clickEditFor(this.testUser.username);
  } catch (err) {
    this.logger.error('Failed to click Edit', { error: (err as Error).message });
    throw err;
  }
});

When('I click the Delete button for the test user', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  this.logger.info('step: click Delete for test user', { username: this.testUser.username });
  try {
    await this.dashboardPage.clickDeleteFor(this.testUser.username);
  } catch (err) {
    this.logger.error('Failed to click Delete', { error: (err as Error).message });
    throw err;
  }
});

When('I click the Deactivate button for the test user', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  this.logger.info('step: click Deactivate for test user', { username: this.testUser.username });
  try {
    await this.dashboardPage.clickDeactivateFor(this.testUser.username);
  } catch (err) {
    this.logger.error('Failed to click Deactivate', { error: (err as Error).message });
    throw err;
  }
});

When('I click the Activate button for the test user', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  this.logger.info('step: click Activate for test user', { username: this.testUser.username });
  try {
    await this.dashboardPage.clickActivateFor(this.testUser.username);
  } catch (err) {
    this.logger.error('Failed to click Activate', { error: (err as Error).message });
    throw err;
  }
});

// ── Confirm dialog ────────────────────────────────────────────────────────────

Then('the confirmation dialog should be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert confirmation dialog visible');
  try {
    await this.confirmDialog.waitForOpen();
  } catch (err) {
    this.logger.error('Confirmation dialog not visible', { error: (err as Error).message });
    throw err;
  }
});

When('I confirm the action', async function (this: CustomWorld) {
  this.logger.info('step: confirm action');
  try {
    await this.confirmDialog.confirm();
  } catch (err) {
    this.logger.error('Failed to confirm action', { error: (err as Error).message });
    throw err;
  }
});

When('I cancel the action', async function (this: CustomWorld) {
  this.logger.info('step: cancel action');
  try {
    await this.confirmDialog.cancel();
  } catch (err) {
    this.logger.error('Failed to cancel action', { error: (err as Error).message });
    throw err;
  }
});

// ── Form assertions ───────────────────────────────────────────────────────────

Then('the user form should close', async function (this: CustomWorld) {
  this.logger.info('step: assert user form closed');
  try {
    await this.userModal.waitForClosed();
  } catch (err) {
    this.logger.error('User form did not close', { error: (err as Error).message });
    throw err;
  }
});

Then('the user form should remain open', async function (this: CustomWorld) {
  this.logger.info('step: assert user form remains open');
  try {
    expect(await this.userModal.isOpen()).toBe(true);
  } catch (err) {
    this.logger.error('User form is not open', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'I should see the form error {string}',
  async function (this: CustomWorld, message: string) {
    this.logger.info('step: assert form error', { message });
    try {
      await expect(this.userModal.errorBox).toBeVisible({ timeout: 5_000 });
      await expect(this.userModal.errorBox).toContainText(message);
    } catch (err) {
      this.logger.error('Form error not visible or wrong text', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'I should see the email field error {string}',
  async function (this: CustomWorld, message: string) {
    this.logger.info('step: assert email field error', { message });
    try {
      await expect(this.userModal.emailFieldError).toHaveClass(/visible/, { timeout: 5_000 });
      await expect(this.userModal.emailFieldError).toContainText(message);
    } catch (err) {
      this.logger.error('Email field error not visible', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'I should see the password field error {string}',
  async function (this: CustomWorld, message: string) {
    this.logger.info('step: assert password field error', { message });
    try {
      await expect(this.userModal.passwordFieldError).toHaveClass(/visible/, { timeout: 5_000 });
      await expect(this.userModal.passwordFieldError).toContainText(message);
    } catch (err) {
      this.logger.error('Password field error not visible', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'I should see the username field error {string}',
  async function (this: CustomWorld, message: string) {
    this.logger.info('step: assert username field error', { message });
    try {
      await expect(this.userModal.usernameFieldError).toHaveClass(/visible/, { timeout: 5_000 });
      await expect(this.userModal.usernameFieldError).toContainText(message);
    } catch (err) {
      this.logger.error('Username field error not visible', { error: (err as Error).message });
      throw err;
    }
  }
);

// ── Table assertions ──────────────────────────────────────────────────────────

Then('the test user should appear in the user list', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user');
  this.logger.info('step: assert test user appears', { username: this.testUser.username });
  try {
    await expect(
      this.dashboardPage.rowFor(this.testUser.username)
    ).toBeVisible({ timeout: 8_000 });

    if (this.testUser.id === 0) {
      const users = await this.page.evaluate(async (username: string) => {
        const res = await fetch(`/users?search=${encodeURIComponent(username)}`);
        return res.json() as Promise<Array<{ id: number; username: string }>>;
      }, this.testUser.username);
      const found = (users as Array<{ id: number; username: string }>)
        .find(u => u.username === this.testUser!.username);
      if (found && !this.createdUserIds.includes(found.id)) {
        this.testUser.id = found.id;
        this.createdUserIds.push(found.id);
        this.logger.debug('tracked modal-created user ID', { id: found.id });
      }
    }
  } catch (err) {
    this.logger.error('Test user row not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('the test user should not appear in the user list', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user');
  this.logger.info('step: assert test user gone', { username: this.testUser.username });
  try {
    await expect(
      this.dashboardPage.rowFor(this.testUser.username)
    ).not.toBeVisible({ timeout: 8_000 });
  } catch (err) {
    this.logger.error('Test user row still visible', { error: (err as Error).message });
    throw err;
  }
});

Then('the test user should still appear in the user list', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user');
  this.logger.info('step: assert test user still present', { username: this.testUser.username });
  try {
    await expect(
      this.dashboardPage.rowFor(this.testUser.username)
    ).toBeVisible({ timeout: 5_000 });
  } catch (err) {
    this.logger.error('Test user row missing', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'the test user should appear in the user list with status {string}',
  async function (this: CustomWorld, status: string) {
    if (!this.testUser) throw new Error('No test user');
    this.logger.info('step: assert test user status', { username: this.testUser.username, status });
    try {
      await expect(
        this.dashboardPage.rowFor(this.testUser.username)
      ).toContainText(status, { timeout: 8_000 });
    } catch (err) {
      this.logger.error('Test user status not matching', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the test user should appear in the user list with role {string}',
  async function (this: CustomWorld, role: string) {
    if (!this.testUser) throw new Error('No test user');
    this.logger.info('step: assert test user role', { username: this.testUser.username, role });
    try {
      await expect(
        this.dashboardPage.rowFor(this.testUser.username)
      ).toContainText(role, { timeout: 8_000 });
    } catch (err) {
      this.logger.error('Test user role not matching', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the test user should show the status badge {string}',
  async function (this: CustomWorld, status: string) {
    if (!this.testUser) throw new Error('No test user');
    this.logger.info('step: assert status badge', { username: this.testUser.username, status });
    try {
      await expect(
        this.dashboardPage.rowFor(this.testUser.username)
      ).toContainText(status, { timeout: 8_000 });
    } catch (err) {
      this.logger.error('Status badge not matching', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the email {string} should be visible in the test user\'s row',
  async function (this: CustomWorld, email: string) {
    if (!this.testUser) throw new Error('No test user');
    this.logger.info('step: assert email in row', { email });
    try {
      await expect(
        this.dashboardPage.rowFor(this.testUser.username)
      ).toContainText(email, { timeout: 8_000 });
    } catch (err) {
      this.logger.error('Email not in row', { error: (err as Error).message });
      throw err;
    }
  }
);

Then('the renamed user should appear in the user list', async function (this: CustomWorld) {
  if (!this.renamedUsername) throw new Error('No renamed username – check When step');
  this.logger.info('step: assert renamed user appears', { renamedUsername: this.renamedUsername });
  try {
    await expect(
      this.dashboardPage.rowFor(this.renamedUsername)
    ).toBeVisible({ timeout: 8_000 });
    // Update testUser for cleanup purposes
    if (this.testUser) this.testUser.username = this.renamedUsername;
  } catch (err) {
    this.logger.error('Renamed user row not visible', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'the Delete button for {string} should be disabled',
  async function (this: CustomWorld, username: string) {
    this.logger.info('step: assert delete button disabled', { username });
    try {
      await this.dashboardPage.waitForLoad();
      await expect(
        this.dashboardPage.deleteButtonFor(username)
      ).toBeDisabled({ timeout: 5_000 });
    } catch (err) {
      this.logger.error('Delete button not disabled', { username, error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the Deactivate button for {string} should be disabled',
  async function (this: CustomWorld, username: string) {
    this.logger.info('step: assert deactivate button disabled', { username });
    try {
      await this.dashboardPage.waitForLoad();
      await expect(
        this.dashboardPage.toggleButtonFor(username)
      ).toBeDisabled({ timeout: 5_000 });
    } catch (err) {
      this.logger.error('Deactivate button not disabled', { username, error: (err as Error).message });
      throw err;
    }
  }
);
