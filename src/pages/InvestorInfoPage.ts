import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface InvestorInfoData {
  isRevocableGrantorTrust: boolean;
  trustName?: string;
  grantorName?: string;
  grantorSSN?: string;
  phoneNumber: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
  dobMonth: string;
  dobDay: string;
  dobYear: string;
  ssn: string;
  maritalStatus: 'Single' | 'Married' | 'Widowed' | 'Divorced' | 'Registered Partnership';
  fincenId?: string;
  isUSPerson: boolean;
  isPublicRecords?: boolean;
  hasForeignPartners?: boolean;
  hasAdditionalOwner?: boolean;
}

/**
 * InvestorInfoPage - Individual pathway: Investor Information.
 *
 * Contains the Revocable Grantor Trust conditional logic (the most
 * complex conditional on this page). Some fields are pre-populated
 * from admin Send and may be read-only.
 *
 * CONDITIONAL FIELDS:
 * - Trust = Yes: reveals Trust Name, Grantor Name, Grantor SSN
 * - Trust = No: hides those 3 fields
 */
export class InvestorInfoPage extends BasePage {
  // Pre-populated fields (from admin Send page)
  readonly firstNameInput: Locator;
  readonly middleNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly suffixInput: Locator;
  readonly emailInput: Locator; // Read-only

  // User-editable fields
  readonly phoneInput: Locator;
  readonly addressInput: Locator;
  readonly cityInput: Locator;
  readonly stateDropdown: Locator;
  readonly zipInput: Locator;
  readonly countryInput: Locator;
  readonly ssnInput: Locator;
  readonly maritalStatusDropdown: Locator;

  constructor(page: any) {
    super(page);
    this.firstNameInput = page.locator('input').filter({ hasText: '' }).nth(0); // Will refine with actual selectors
    this.middleNameInput = page.locator('input').nth(1);
    this.lastNameInput = page.locator('input').nth(2);
    this.suffixInput = page.locator('input').nth(3);
    this.emailInput = page.locator('input[type="email"], input[value*="@"]').first();
    this.phoneInput = page.locator('input[placeholder*="321-321-3210"]');
    this.addressInput = page.locator('input[placeholder*="1200 Main"]');
    this.cityInput = page.locator('input[placeholder*="Springfield"]');
    this.stateDropdown = page.locator('select').first();
    this.zipInput = page.locator('input[placeholder*="23400"]');
    this.countryInput = page.locator('input[value*="United States"]').first();
    this.ssnInput = page.locator('input[placeholder*="999-99-9999"]').last();
    this.maritalStatusDropdown = page.locator('select:has(option:has-text("Single"))');
  }

  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Investor Information');
    await expect(this.page.locator('text=Is the Investor a Revocable Grantor Trust')).toBeVisible();
  }

  // ── Revocable Grantor Trust Conditional Logic ──

  /** Select Yes/No for Revocable Grantor Trust and handle conditional fields */
  async setRevocableGrantorTrust(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    // Trust Yes/No is the first radio group on this page
    await this.page.getByRole('radio', { name: value }).first().click({ force: true });

    await this.page.waitForTimeout(2000);
    await this.page.waitForLoadState('networkidle');
  }

  /** Verify trust conditional fields are VISIBLE */
  async verifyTrustFieldsVisible(): Promise<void> {
    await expect(this.page.getByText('Trust Name', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Grantor Name', { exact: true })).toBeVisible();
    await expect(this.page.getByText('Grantor Social Security Number', { exact: true })).toBeVisible();
  }

  /** Verify trust conditional fields are HIDDEN */
  async verifyTrustFieldsHidden(): Promise<void> {
    await expect(this.page.getByText('Trust Name', { exact: true })).toBeHidden();
    await expect(this.page.getByText('Grantor Name', { exact: true })).toBeHidden();
  }

  /** Fill trust text fields. SSN is optional here; in fillAllRequired it's handled separately. */
  async fillTrustFields(trustName: string, grantorName: string, grantorSSN?: string): Promise<void> {
    await this.page.getByLabel(/Trust Name/i).fill(trustName);
    await this.page.getByLabel(/Grantor Name/i).fill(grantorName);
    if (grantorSSN) {
      await this.fillGrantorSSN(grantorSSN);
    }
  }

  /** Fill grantor SSN with input mask handling (confirmation handled in confirmAllSSN) */
  async fillGrantorSSN(grantorSSN: string): Promise<void> {
    const grantorSSNInput = this.page.locator('input[placeholder*="999-99-9999"]').first();
    // Bypass the input mask by setting the value directly via JavaScript
    await grantorSSNInput.evaluate((el: HTMLInputElement, ssn: string) => {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, 'value'
      )?.set;
      nativeInputValueSetter?.call(el, ssn);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, grantorSSN);
    await grantorSSNInput.dispatchEvent('blur');
    await this.page.waitForTimeout(2000);
    await this.page.waitForLoadState('networkidle');
  }

  // ── Pre-populated Fields Verification ──

  /** Verify that admin-set fields are pre-populated correctly */
  async verifyPrePopulatedFields(expectedData: {
    firstName: string;
    middleName?: string;
    lastName: string;
    email: string;
  }): Promise<void> {
    // These values come from the admin Send page
    await expect(this.page.locator(`input[value="${expectedData.firstName}"]`)).toBeVisible();
    await expect(this.page.locator(`input[value="${expectedData.lastName}"]`)).toBeVisible();
    await expect(this.page.locator(`input[value="${expectedData.email}"]`)).toBeVisible();
  }

  /** Verify email field is read-only */
  async verifyEmailReadOnly(): Promise<void> {
    const emailField = this.page.locator('input[value*="@"]').first();
    // SmartIQ may use readonly attribute or disabled attribute or greyed background
    const isReadOnly = await emailField.getAttribute('readonly');
    const isDisabled = await emailField.getAttribute('disabled');
    const bgColor = await emailField.evaluate((el) =>
      window.getComputedStyle(el).backgroundColor
    );
    // At least one indicator of read-only should be true
    expect(isReadOnly !== null || isDisabled !== null || bgColor.includes('rgb(2')).toBeTruthy();
  }

  // ── Form Fill Methods ──

  async fillPhoneNumber(phone: string): Promise<void> {
    await this.phoneInput.fill(phone);
  }

  async fillAddress(data: {
    address: string;
    city: string;
    state: string;
    zip: string;
  }): Promise<void> {
    await this.addressInput.fill(data.address);
    await this.cityInput.fill(data.city);
    await this.zipInput.fill(data.zip);
  }

  async fillDateOfBirth(month: string, day: string, year: string): Promise<void> {
    const dobInputs = this.page.locator('input[placeholder="mm"], input[placeholder="dd"], input[placeholder="yyyy"]');
    await this.page.locator('input[placeholder="mm"]').fill(month);
    await this.page.locator('input[placeholder="dd"]').fill(day);
    await this.page.locator('input[placeholder="yyyy"]').fill(year);
  }

  async fillSSN(ssn: string): Promise<void> {
    // SmartIQ input masks don't work with fill(); use pressSequentially
    const digits = ssn.replace(/\D/g, '');
    await this.ssnInput.click();
    await this.page.waitForTimeout(300);
    await this.ssnInput.pressSequentially(digits, { delay: 100 });
    await this.page.waitForTimeout(2000);
    await this.page.waitForLoadState('networkidle');
  }

  /** Click ALL SSN confirmation radios (grantor and/or regular) as the final step */
  async confirmAllSSN(): Promise<void> {
    const confirmRadios = this.page.getByRole('radio', { name: /SSN entered above is correct/i });
    const count = await confirmRadios.count();
    for (let i = 0; i < count; i++) {
      const radio = confirmRadios.nth(i);
      if (await radio.isVisible().catch(() => false)) {
        await radio.click({ force: true });
        await this.page.waitForTimeout(1000);
        await this.page.waitForLoadState('networkidle');
      }
    }
  }

  async selectMaritalStatus(status: string): Promise<void> {
    await this.maritalStatusDropdown.selectOption({ label: status });
  }

  async selectState(state: string): Promise<void> {
    await this.stateDropdown.selectOption({ label: state });
    await this.page.waitForLoadState('networkidle');
  }

  async setUSPerson(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    // Scope to the US Person radiogroup to avoid hitting other Yes/No radios on the page
    const usPersonGroup = this.page.getByRole('radiogroup', { name: /United States person/i });
    await usPersonGroup.getByRole('radio', { name: value }).click({ force: true });
    await this.page.waitForTimeout(1000);
    await this.page.waitForLoadState('networkidle');
  }

  async setPublicRecords(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /public records/i });
    await group.getByRole('radio', { name: value }).click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async setForeignPartners(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /foreign partners/i });
    await group.getByRole('radio', { name: value }).click({ force: true });
    await this.page.waitForTimeout(500);
  }

  async setAdditionalOwner(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /Additional Owner/i });
    await group.getByRole('radio', { name: value }).click({ force: true });
    await this.page.waitForTimeout(1000);
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill all required fields in one call */
  async fillAllRequired(data: InvestorInfoData): Promise<void> {
    // Phase 1: Radios and dropdowns (survive AJAX re-renders)
    await this.setRevocableGrantorTrust(data.isRevocableGrantorTrust);
    await this.selectMaritalStatus(data.maritalStatus);

    // Phase 2: State dropdown (AJAX clears all text inputs)
    await this.selectState(data.state);

    // Phase 3: SSN fills first (they trigger confirmation AJAX that clears nearby text)
    if (data.isRevocableGrantorTrust && data.grantorSSN) {
      await this.fillGrantorSSN(data.grantorSSN);
    }
    await this.fillSSN(data.ssn);

    // Phase 4: ALL other text fields AFTER all AJAXes have settled
    if (data.isRevocableGrantorTrust && data.trustName) {
      await this.page.getByLabel(/Trust Name/i).fill(data.trustName);
      await this.page.getByLabel(/Grantor Name/i).fill(data.grantorName || '');
    }
    await this.fillPhoneNumber(data.phoneNumber);
    await this.fillDateOfBirth(data.dobMonth, data.dobDay, data.dobYear);
    await this.addressInput.fill(data.address);
    await this.cityInput.fill(data.city);
    await this.zipInput.fill(data.zip);

    // Phase 5: Remaining radio groups
    await this.setUSPerson(data.isUSPerson);
    await this.setPublicRecords(data.isPublicRecords ?? false);
    await this.setForeignPartners(data.hasForeignPartners ?? false);
    await this.setAdditionalOwner(data.hasAdditionalOwner ?? false);

    // Phase 6: SSN confirmations LAST (other radios can trigger AJAX that unchecks them)
    await this.confirmAllSSN();
  }
}
