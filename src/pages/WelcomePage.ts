import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * WelcomePage - The first page after login.
 * Static welcome message from Linda Bishop, Director of Investor Relations.
 * No input fields - just navigation.
 */
export class WelcomePage extends BasePage {
  /** Verify we're on the Welcome page */
  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Welcome');
    await expect(this.page.locator('text=Welcome to the GBX Fund Management')).toBeVisible();
  }

  /** Verify the Director signature is present */
  async verifyDirectorSignature(): Promise<void> {
    await expect(this.page.locator('text=Linda Bishop')).toBeVisible();
    await expect(this.page.locator('text=Director of Investor Relations')).toBeVisible();
  }

  /** Proceed to Investment Type page */
  async proceedToInvestmentType(): Promise<void> {
    await this.clickNext();
    await this.verifyPageTitle('Investment Type');
  }
}
