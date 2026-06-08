import { Page, Locator, expect } from '@playwright/test';
import winston from 'winston';
import { ElementNotFoundError, NavigationError, PageLoadError } from '../support/errors';

export class DashboardPage {
  readonly searchInput: Locator;
  readonly addUserButton: Locator;
  readonly tableBody: Locator;
  readonly statsBar: Locator;
  readonly statTotal: Locator;
  readonly statActive: Locator;
  readonly statAdmins: Locator;
  readonly logoutButton: Locator;

  constructor(private readonly page: Page, private readonly logger: winston.Logger) {
    this.searchInput   = page.locator('#search-input');
    this.addUserButton = page.locator('#btn-add-user');
    this.tableBody     = page.locator('#users-tbody');
    this.statsBar      = page.locator('#stats-bar');
    this.statTotal     = page.locator('#stat-total');
    this.statActive    = page.locator('#stat-active');
    this.statAdmins    = page.locator('#stat-admins');
    this.logoutButton  = page.locator('form[action="/logout"] button[type="submit"]');
  }

  rowFor(username: string): Locator {
    return this.tableBody.locator(`tr:has(a.user-link:text-is("${username}"))`);
  }

  editButtonFor(username: string): Locator {
    return this.rowFor(username).locator('[data-action="edit"]');
  }

  deleteButtonFor(username: string): Locator {
    return this.rowFor(username).locator('[data-action="delete"]');
  }

  toggleButtonFor(username: string): Locator {
    return this.rowFor(username).locator('[data-action="toggle"]');
  }

  deactivateButtonFor(username: string): Locator {
    return this.rowFor(username).locator('[data-action="toggle"]:has-text("Deactivate")');
  }

  activateButtonFor(username: string): Locator {
    return this.rowFor(username).locator('[data-action="toggle"]:has-text("Activate")');
  }

  async waitForLoad(): Promise<void> {
    this.logger.debug('DashboardPage.waitForLoad');
    try {
      await expect(this.tableBody).not.toContainText('Loading', { timeout: 10_000 });
    } catch (err) {
      this.logger.error('DashboardPage.waitForLoad timed out');
      throw new PageLoadError('DashboardPage', (err as Error).message);
    }
  }

  async search(query: string): Promise<void> {
    this.logger.info('DashboardPage.search', { query });
    try {
      const responsePromise = this.page.waitForResponse(
        (r) => r.url().includes('/users') && r.status() === 200,
        { timeout: 10_000 }
      );
      await this.searchInput.fill(query);
      await responsePromise;
    } catch (err) {
      this.logger.error('DashboardPage.search failed', { query, error: (err as Error).message });
      throw err;
    }
  }

  async clearSearch(): Promise<void> {
    await this.search('');
  }

  async getTotalCount(): Promise<number> {
    const text = await this.statTotal.textContent();
    return parseInt(text ?? '0', 10);
  }

  async logout(): Promise<void> {
    this.logger.info('DashboardPage.logout');
    try {
      await this.logoutButton.click();
      await this.page.waitForURL('**/login', { timeout: 10_000 });
    } catch {
      const actualUrl = this.page.url();
      this.logger.error('DashboardPage.logout – no redirect to /login', { actualUrl });
      throw new NavigationError('/login', actualUrl);
    }
  }

  async clickAddUser(): Promise<void> {
    this.logger.info('DashboardPage.clickAddUser');
    try {
      await this.addUserButton.click();
    } catch (err) {
      this.logger.error('DashboardPage.clickAddUser failed', { error: (err as Error).message });
      throw new ElementNotFoundError('#btn-add-user', 'DashboardPage');
    }
  }

  async clickEditFor(username: string): Promise<void> {
    this.logger.info('DashboardPage.clickEditFor', { username });
    try {
      await this.editButtonFor(username).click();
    } catch {
      this.logger.error('DashboardPage.clickEditFor – row not found', { username });
      throw new ElementNotFoundError(`edit button for "${username}"`, 'DashboardPage');
    }
  }

  async clickDeleteFor(username: string): Promise<void> {
    this.logger.info('DashboardPage.clickDeleteFor', { username });
    try {
      await this.deleteButtonFor(username).click();
    } catch {
      this.logger.error('DashboardPage.clickDeleteFor – row not found', { username });
      throw new ElementNotFoundError(`delete button for "${username}"`, 'DashboardPage');
    }
  }

  async clickDeactivateFor(username: string): Promise<void> {
    this.logger.info('DashboardPage.clickDeactivateFor', { username });
    try {
      await this.deactivateButtonFor(username).click();
    } catch {
      this.logger.error('DashboardPage.clickDeactivateFor – row not found', { username });
      throw new ElementNotFoundError(`deactivate button for "${username}"`, 'DashboardPage');
    }
  }

  async clickActivateFor(username: string): Promise<void> {
    this.logger.info('DashboardPage.clickActivateFor', { username });
    try {
      await this.activateButtonFor(username).click();
    } catch {
      this.logger.error('DashboardPage.clickActivateFor – row not found', { username });
      throw new ElementNotFoundError(`activate button for "${username}"`, 'DashboardPage');
    }
  }
}
