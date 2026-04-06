import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface AdvisorData {
  consentToPortalAccess: boolean;
  firstName?: string;
  lastName?: string;
  company?: string;
  titleOrRelationship?: string;
  email?: string;
  phone?: string;
}

/**
 * PrimaryContactPage - Shared by both Individual and Entity pathways.
 *
 * Contains advisor consent question (Yes/No) and advisor details.
 * All advisor fields are optional.
 */
export class PrimaryContactPage extends BasePage {
  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Primary Contact and Advisor');
    await expect(this.page.locator('text=Advisor Information')).toBeVisible();
  }

  /** Set advisor portal consent */
  async setAdvisorConsent(consent: boolean): Promise<void> {
    const value = consent ? 'Yes' : 'No';
    const consentQuestion = this.page.locator('*:has-text("consent to allowing their advisor")').first();
    await consentQuestion.locator(`text=${value}`).first().click();
    await this.page.waitForTimeout(500);
  }

  /** Fill advisor details (all optional) */
  async fillAdvisorDetails(data: AdvisorData): Promise<void> {
    await this.setAdvisorConsent(data.consentToPortalAccess);

    if (data.firstName) {
      await this.page.locator('input[placeholder*="John"]').fill(data.firstName);
    }
    if (data.lastName) {
      await this.page.locator('input[placeholder*="Smith"]').fill(data.lastName);
    }
    if (data.company) {
      await this.page.locator('input[placeholder*="ABC Asset"]').fill(data.company);
    }
    if (data.titleOrRelationship) {
      await this.page.locator('input[placeholder*="attorney"]').fill(data.titleOrRelationship);
    }
    if (data.email) {
      await this.page.locator('input[placeholder*="johnsmith@email"]').fill(data.email);
    }
  }
}
