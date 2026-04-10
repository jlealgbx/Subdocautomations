import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export type InvestorPathway = 'Individual' | 'Entity';

/**
 * InvestmentTypePage - The critical branching point of the form.
 *
 * Selecting Individual vs Entity changes the entire sidebar navigation
 * and determines which subsequent pages appear.
 *
 * Fields:
 * - Individual/Entity radio (required) -- BRANCH TRIGGER
 * - Commitment Amount (required)
 */
export class InvestmentTypePage extends BasePage {
  readonly individualRadio: Locator;
  readonly entityRadio: Locator;
  readonly commitmentAmountInput: Locator;

  constructor(page: any) {
    super(page);
    this.individualRadio = page.getByRole('radio', { name: /^Individual/ });
    this.entityRadio = page.getByRole('radio', { name: /^Entity/ });
    this.commitmentAmountInput = page.getByRole('textbox', { name: 'Commitment Amount' });
  }

  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Investment Type');
    await expect(this.page.locator('text=Are you investing as an Individual or an Entity?')).toBeVisible();
  }

  /**
   * Select the investment pathway.
   * This is the MOST CRITICAL interaction - it changes the entire form.
   */
  async selectPathway(pathway: InvestorPathway): Promise<void> {
    const radio = pathway === 'Individual' ? this.individualRadio : this.entityRadio;
    await radio.click({ force: true });

    await this.page.waitForLoadState('networkidle');

    if (pathway === 'Individual') {
      await expect(this.page.getByRole('link', { name: 'Investor Information' })).toBeVisible({ timeout: 5000 });
      await expect(this.page.getByRole('link', { name: 'Investor Eligibility' })).toBeVisible();
    } else {
      await expect(this.page.getByRole('link', { name: 'Entity Information' })).toBeVisible({ timeout: 5000 });
      await expect(this.page.getByRole('link', { name: 'Entity Certifications' })).toBeVisible();
    }
  }

  /** Enter the commitment amount */
  async enterCommitmentAmount(amount: string): Promise<void> {
    await this.commitmentAmountInput.click();
    await this.commitmentAmountInput.fill(amount);
  }

  /** Get the sidebar items after pathway selection */
  async getVisibleSidebarPages(): Promise<string[]> {
    return await this.getSidebarItems();
  }

  /** Verify Individual pathway sidebar pages */
  async verifyIndividualSidebar(): Promise<void> {
    const expectedPages = [
      'Welcome',
      'Investment Type',
      'Investor Information',
      'Primary Contact and Advisor',
      'Investor Eligibility',
      'Summary Review',
      'Acknowledgement',
    ];
    for (const pageName of expectedPages) {
      await expect(this.page.getByRole('link', { name: pageName })).toBeVisible();
    }
  }

  /** Verify Entity pathway sidebar pages */
  async verifyEntitySidebar(): Promise<void> {
    const expectedPages = [
      'Welcome',
      'Investment Type',
      'Entity Information',
      'Primary Contact and Advisor',
      'Entity Certifications',
      'Eligibility - Accredited Investor',
      'Eligibility - Qualified Purchaser',
      'Summary Review',
      'Acknowledgement',
    ];
    for (const pageName of expectedPages) {
      await expect(this.page.getByRole('link', { name: pageName })).toBeVisible();
    }
  }
}
