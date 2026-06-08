import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { CustomWorld } from '../support/world';

// ── Actions ───────────────────────────────────────────────────────────────────

When('I search for the test user\'s username', async function (this: CustomWorld) {
  if (!this.testUser) throw new Error('No test user – check Given step');
  const { username } = this.testUser;
  this.logger.info('step: search for test user', { username });
  try {
    await this.dashboardPage.search(username);
  } catch (err) {
    this.logger.error('Search failed', { username, error: (err as Error).message });
    throw err;
  }
});

When('I search for {string}', async function (this: CustomWorld, query: string) {
  this.logger.info('step: search', { query });
  try {
    await this.dashboardPage.search(query);
  } catch (err) {
    this.logger.error('Search failed', { query, error: (err as Error).message });
    throw err;
  }
});

When('I clear the search field', async function (this: CustomWorld) {
  this.logger.info('step: clear search field');
  try {
    await this.dashboardPage.clearSearch();
  } catch (err) {
    this.logger.error('Failed to clear search field', { error: (err as Error).message });
    throw err;
  }
});

// ── Assertions ────────────────────────────────────────────────────────────────

Then('the statistics bar should be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert stats bar visible');
  try {
    await expect(this.dashboardPage.statsBar).toBeVisible({ timeout: 8_000 });
  } catch (err) {
    this.logger.error('Stats bar not visible', { error: (err as Error).message });
    throw err;
  }
});

Then('the statistics bar should not be visible', async function (this: CustomWorld) {
  this.logger.info('step: assert stats bar not visible');
  try {
    await expect(this.dashboardPage.statsBar).not.toBeVisible({ timeout: 5_000 });
  } catch (err) {
    this.logger.error('Stats bar is still visible', { error: (err as Error).message });
    throw err;
  }
});

Then(
  'the total user count should be at least {int}',
  async function (this: CustomWorld, minCount: number) {
    this.logger.info('step: assert total count at least', { minCount });
    try {
      await expect(this.dashboardPage.statsBar).toBeVisible({ timeout: 8_000 });
      const count = await this.dashboardPage.getTotalCount();
      expect(count).toBeGreaterThanOrEqual(minCount);
      this.logger.debug('total count', { count });
    } catch (err) {
      this.logger.error('Total user count assertion failed', { error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the statistics bar should show exactly {int} user',
  async function (this: CustomWorld, expectedCount: number) {
    this.logger.info('step: assert stats show exactly N users', { expectedCount });
    try {
      await expect(this.dashboardPage.statTotal).toHaveText(String(expectedCount), {
        timeout: 8_000,
      });
    } catch (err) {
      this.logger.error('Stats count mismatch', { expectedCount, error: (err as Error).message });
      throw err;
    }
  }
);

Then(
  'the statistics bar should show more than {int} user',
  async function (this: CustomWorld, minCount: number) {
    this.logger.info('step: assert stats show more than N users', { minCount });
    try {
      await expect(this.dashboardPage.statsBar).toBeVisible({ timeout: 8_000 });
      const count = await this.dashboardPage.getTotalCount();
      expect(count).toBeGreaterThan(minCount);
      this.logger.debug('total count', { count });
    } catch (err) {
      this.logger.error('Stats count not greater than expected', { error: (err as Error).message });
      throw err;
    }
  }
);
