import { Page, Locator, expect } from '@playwright/test';
import winston from 'winston';
import { ModalStateError } from '../support/errors';

export class UserModal {
  readonly overlay: Locator;
  readonly title: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly emailInput: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly isAdminCheckbox: Locator;
  readonly isActiveCheckbox: Locator;
  readonly submitButton: Locator;
  readonly cancelButton: Locator;
  readonly errorBox: Locator;
  readonly usernameFieldError: Locator;
  readonly passwordFieldError: Locator;
  readonly emailFieldError: Locator;

  constructor(page: Page, private readonly logger: winston.Logger) {
    this.overlay            = page.locator('#modal-overlay');
    this.title              = page.locator('#modal-title');
    this.usernameInput      = page.locator('#field-username');
    this.passwordInput      = page.locator('#field-password');
    this.emailInput         = page.locator('#field-email');
    this.firstNameInput     = page.locator('#field-first-name');
    this.lastNameInput      = page.locator('#field-last-name');
    this.isAdminCheckbox    = page.locator('#field-is-admin');
    this.isActiveCheckbox   = page.locator('#field-is-active');
    this.submitButton       = page.locator('#modal-submit');
    this.cancelButton       = page.locator('#btn-cancel-modal');
    this.errorBox           = page.locator('#modal-error');
    this.usernameFieldError = page.locator('#ferr-username');
    this.passwordFieldError = page.locator('#ferr-password');
    this.emailFieldError    = page.locator('#ferr-email');
  }

  async waitForOpen(): Promise<void> {
    this.logger.debug('UserModal.waitForOpen');
    try {
      await expect(this.overlay).toHaveClass(/open/, { timeout: 5_000 });
    } catch (err) {
      this.logger.error('UserModal.waitForOpen timed out');
      throw new ModalStateError('UserModal', 'open', (err as Error).message);
    }
  }

  async waitForClosed(): Promise<void> {
    this.logger.debug('UserModal.waitForClosed');
    try {
      await expect(this.overlay).not.toHaveClass(/open/, { timeout: 8_000 });
    } catch (err) {
      this.logger.error('UserModal.waitForClosed timed out – modal is still open');
      throw new ModalStateError('UserModal', 'closed', (err as Error).message);
    }
  }

  isOpen(): Promise<boolean> {
    return this.overlay.evaluate((el) => el.classList.contains('open'));
  }

  async fillUsername(value: string): Promise<void> {
    this.logger.debug('UserModal.fillUsername', { value });
    await this.usernameInput.fill(value);
  }

  async fillPassword(value: string): Promise<void> {
    this.logger.debug('UserModal.fillPassword');
    await this.passwordInput.fill(value);
  }

  async fillEmail(value: string): Promise<void> {
    this.logger.debug('UserModal.fillEmail', { value });
    await this.emailInput.fill(value);
  }

  async fillFirstName(value: string): Promise<void> {
    this.logger.debug('UserModal.fillFirstName', { value });
    await this.firstNameInput.fill(value);
  }

  async fillLastName(value: string): Promise<void> {
    this.logger.debug('UserModal.fillLastName', { value });
    await this.lastNameInput.fill(value);
  }

  async checkIsActive(): Promise<void> {
    this.logger.debug('UserModal.checkIsActive');
    if (!(await this.isActiveCheckbox.isChecked())) {
      await this.isActiveCheckbox.check();
    }
  }

  async checkIsAdmin(): Promise<void> {
    this.logger.debug('UserModal.checkIsAdmin');
    if (!(await this.isAdminCheckbox.isChecked())) {
      await this.isAdminCheckbox.check();
    }
  }

  async submit(): Promise<void> {
    this.logger.info('UserModal.submit');
    await this.submitButton.click();
  }

  async cancel(): Promise<void> {
    this.logger.info('UserModal.cancel');
    await this.cancelButton.click();
  }
}
