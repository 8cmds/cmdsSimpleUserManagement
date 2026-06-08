import { Page, Locator, expect } from '@playwright/test';
import winston from 'winston';
import { ModalStateError } from '../support/errors';

export class ConfirmDialog {
  readonly overlay: Locator;
  readonly titleEl: Locator;
  readonly textEl: Locator;
  readonly okButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page, private readonly logger: winston.Logger) {
    this.overlay      = page.locator('#confirm-overlay');
    this.titleEl      = page.locator('#confirm-title');
    this.textEl       = page.locator('#confirm-text');
    this.okButton     = page.locator('#confirm-ok');
    this.cancelButton = page.locator('#confirm-cancel');
  }

  async waitForOpen(): Promise<void> {
    this.logger.debug('ConfirmDialog.waitForOpen');
    try {
      await expect(this.overlay).toHaveClass(/open/, { timeout: 5_000 });
    } catch (err) {
      this.logger.error('ConfirmDialog.waitForOpen timed out');
      throw new ModalStateError('ConfirmDialog', 'open', (err as Error).message);
    }
  }

  async waitForClosed(): Promise<void> {
    this.logger.debug('ConfirmDialog.waitForClosed');
    try {
      await expect(this.overlay).not.toHaveClass(/open/, { timeout: 5_000 });
    } catch (err) {
      this.logger.error('ConfirmDialog.waitForClosed timed out – dialog is still open');
      throw new ModalStateError('ConfirmDialog', 'closed', (err as Error).message);
    }
  }

  async confirm(): Promise<void> {
    this.logger.info('ConfirmDialog.confirm');
    try {
      await this.okButton.click();
      await this.waitForClosed();
    } catch (err) {
      this.logger.error('ConfirmDialog.confirm failed', { error: (err as Error).message });
      throw err;
    }
  }

  async cancel(): Promise<void> {
    this.logger.info('ConfirmDialog.cancel');
    try {
      await this.cancelButton.click();
      await this.waitForClosed();
    } catch (err) {
      this.logger.error('ConfirmDialog.cancel failed', { error: (err as Error).message });
      throw err;
    }
  }
}
