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
    // SmartIQ radio buttons: target by nearby label text
    this.individualRadio = page.locator('input[type="radio"]').locator('xpath=ancestor::*[contains(., "Individual")][1]//input[@type="radio"]').first();
    this.entityRadio = page.locator('input[type="radio"]').locator('xpath=ancestor::*[contains(., "Entity")][1]//input[@type="radio"]').first();
    this.commitmentAmountInput = page.locator('input[placeholder*="$100,000"]');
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
    // Click the radio label text which SmartIQ associates with the radio input
    const label = this.page.locator(`text=${pathway}`).first();
    await label.click();

    // Wait for SmartIQ to AJAX-update the sidebar navigation
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1500); // SmartIQ rendering delay

    // Verify the sidebar updated correctly
    if (pathway === 'Individual') {
      await expect(this.page.locator('text=Investor Information')).toBeVisible();
      await expect(this.page.locator('text=Investor Eligibility')).toBeVisible();
    } else {
      await expect(this.page.locator('text=Entity Information')).toBeVisible();
      await expect(this.page.locator('text=Entity Certifications')).toBeVisible();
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
      await expect(this.page.locator(`a:has-text("${pageName}")`).first()).toBeVisible();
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
      await expect(this.page.locator(`a:has-text("${pageName}")`).first()).toBeVisible();
    }
  }
}
