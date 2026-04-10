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
    await this.page.waitForLoadState('networkidle');
  }

  /** Set primary contact selection (Investor/Advisor/Other) */
  async setPrimaryContact(contact: 'Investor' | 'Advisor' | 'Other'): Promise<void> {
    const group = this.page.getByRole('radiogroup', { name: /primary contact/i });
    await group.getByRole('radio', { name: contact }).click({ force: true });
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill advisor details (all optional, conditional on consent=Yes) */
  async fillAdvisorDetails(data: AdvisorData): Promise<void> {
    await this.setAdvisorConsent(data.consentToPortalAccess);

    if (!data.consentToPortalAccess) return;

    if (data.firstName) {
      await this.page.getByPlaceholder(/John/).fill(data.firstName);
    }
    if (data.lastName) {
      await this.page.getByPlaceholder(/Smith/).fill(data.lastName);
    }
    if (data.company) {
      await this.page.getByPlaceholder(/ABC Asset/).fill(data.company);
    }
    if (data.titleOrRelationship) {
      await this.page.getByPlaceholder(/attorney/).fill(data.titleOrRelationship);
    }
    if (data.email) {
      await this.page.getByPlaceholder(/johnsmith@email/).fill(data.email);
    }

    await this.setPrimaryContact(data.primaryContact ?? 'Investor');
  }

  /** Fill 'Other' contact details (conditional on primaryContact=Other) */
  async fillOtherContact(data: OtherContactData): Promise<void> {
    await this.setPrimaryContact('Other');

    const section = this.page.locator('*:has-text("Primary Contact Information")');
    
    await expect(section.getByLabel(/First Name/i)).toBeVisible({ timeout: 5000 });
    await section.getByLabel(/First Name/i).fill(data.firstName);

    if (data.lastName) {
      await section.getByLabel(/Last Name/i).fill(data.lastName);
    }
    if (data.email) {
      await section.getByLabel(/Email/i).fill(data.email);
    }
    if (data.phone) {
      await section.getByPlaceholder(/321-321-3210/).fill(data.phone);
    }
  }
}
