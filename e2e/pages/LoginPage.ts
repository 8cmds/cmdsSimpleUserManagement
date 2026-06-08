import { Page, Locator } from '@playwright/test';
import winston from 'winston';
import { NavigationError, PageLoadError } from '../support/errors';

export class LoginPage {
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorBox: Locator;
  readonly usernameFieldError: Locator;
  readonly passwordFieldError: Locator;
  readonly pageHeading: Locator;

  constructor(private readonly page: Page, private readonly logger: winston.Logger) {
    this.usernameInput      = page.locator('#username');
    this.passwordInput      = page.locator('#password');
    this.submitButton       = page.locator('#login-btn');
    this.errorBox           = page.locator('#login-error');
    this.usernameFieldError = page.locator('#err-username');
    this.passwordFieldError = page.locator('#err-password');
    this.pageHeading        = page.locator('h1');
  }

  async goto(): Promise<void> {
    this.logger.info('LoginPage.goto');
    try {
      await this.page.goto('/login');
      await this.page.waitForSelector('#login-form');
    } catch (err) {
      this.logger.error('LoginPage.goto failed', { error: (err as Error).message });
      throw new PageLoadError('LoginPage', (err as Error).message);
    }
  }

  async fillUsername(value: string): Promise<void> {
    this.logger.debug('LoginPage.fillUsername', { value });
    try {
      await this.usernameInput.fill(value);
    } catch (err) {
      this.logger.error('LoginPage.fillUsername failed', { error: (err as Error).message });
      throw err;
    }
  }

  async fillPassword(value: string): Promise<void> {
    this.logger.debug('LoginPage.fillPassword');
    try {
      await this.passwordInput.fill(value);
    } catch (err) {
      this.logger.error('LoginPage.fillPassword failed', { error: (err as Error).message });
      throw err;
    }
  }

  async clickLoginButton(): Promise<void> {
    this.logger.info('LoginPage.clickLoginButton');
    try {
      await this.submitButton.click();
    } catch (err) {
      this.logger.error('LoginPage.clickLoginButton failed', { error: (err as Error).message });
      throw err;
    }
  }

  async login(username: string, password: string): Promise<void> {
    this.logger.info('LoginPage.login', { username });
    try {
      if (username) await this.fillUsername(username);
      if (password) await this.fillPassword(password);
      await this.clickLoginButton();
    } catch (err) {
      this.logger.error('LoginPage.login failed', { error: (err as Error).message });
      throw err;
    }
  }

  async waitForDashboard(): Promise<void> {
    this.logger.debug('LoginPage.waitForDashboard');
    try {
      await this.page.waitForURL('**/dashboard', { timeout: 10_000 });
    } catch {
      const actualUrl = this.page.url();
      this.logger.error('LoginPage.waitForDashboard timed out', { actualUrl });
      throw new NavigationError('/dashboard', actualUrl);
    }
  }
}
