import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface AdvisorData {
  consentToPortalAccess: boolean;
  primaryContact?: 'Investor' | 'Advisor' | 'Other';
  firstName?: string;
  middleName?: string;
  lastName?: string;
  suffix?: string;
  company?: string;
  titleOrRelationship?: string;
  email?: string;
  phone?: string;
  officePhone?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface OtherContactData {
  firstName: string;
  middleName?: string;
  lastName: string;
  suffix?: string;
  titleOrRelationship?: string;
  email: string;
  phone: string;
  officePhone?: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
}

/**
 * PrimaryContactPage - Shared by both Individual and Entity pathways.
 *
 * Sections:
 * 1. Advisor Portal Consent (Yes/No) → Yes reveals advisor detail fields
 * 2. Advisor Information (conditional on consent=Yes): name, contact, address
 * 3. Primary Contact Selection (Investor/Advisor/Other)
 *    - "Investor" → hides contact detail form
 *    - "Other" → reveals full contact detail form
 */
export class PrimaryContactPage extends BasePage {
  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Primary Contact and Advisor');
    await expect(this.page.locator('text=Advisor Information')).toBeVisible();
  }

  /** Set advisor portal consent */
  async setAdvisorConsent(consent: boolean): Promise<void> {
    const value = consent ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /consent to allowing their advisor/i });
    await group.getByRole('radio', { name: value }).click({ force: true });
    await this.page.waitForTimeout(500);
    await this.page.waitForLoadState('networkidle');
  }

  /** Set primary contact selection (Investor/Advisor/Other) */
  async setPrimaryContact(contact: 'Investor' | 'Advisor' | 'Other'): Promise<void> {
    const group = this.page.getByRole('radiogroup', { name: /primary contact/i });
    await group.getByRole('radio', { name: contact }).click({ force: true });
    await this.page.waitForTimeout(500);
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill advisor details (all optional, conditional on consent=Yes) */
  async fillAdvisorDetails(data: AdvisorData): Promise<void> {
    await this.setAdvisorConsent(data.consentToPortalAccess);

    if (!data.consentToPortalAccess) return;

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

    await this.setPrimaryContact(data.primaryContact ?? 'Investor');
  }

  /** Fill 'Other' contact details (conditional on primaryContact=Other) */
  async fillOtherContact(data: OtherContactData): Promise<void> {
    await this.setPrimaryContact('Other');
    await this.page.waitForTimeout(500);

    const section = this.page.locator('*:has-text("Primary Contact Information")').last();
    const firstName = section.locator('input').first();
    await firstName.fill(data.firstName);

    if (data.lastName) {
      const lastNameInput = section.locator('input[placeholder*="Smith"], input').nth(2);
      await lastNameInput.fill(data.lastName);
    }
    if (data.email) {
      const emailInput = section.locator('input[placeholder*="email"], input[type="email"]').first();
      await emailInput.fill(data.email);
    }
    if (data.phone) {
      const phoneInput = section.locator('input[placeholder*="321-321-3210"]').first();
      await phoneInput.fill(data.phone);
    }
  }
}
