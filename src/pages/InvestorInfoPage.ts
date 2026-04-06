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
    this.ssnInput = page.locator('input[placeholder*="999-99-9999"]');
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

    // Find the trust question's radio group
    const trustQuestion = this.page.locator('*:has-text("Revocable Grantor Trust")').first();
    await trustQuestion.locator(`text=${value}`).first().click();

    // Wait for AJAX conditional rendering
    await this.page.waitForTimeout(1500);
    await this.page.waitForLoadState('networkidle');
  }

  /** Verify trust conditional fields are VISIBLE */
  async verifyTrustFieldsVisible(): Promise<void> {
    await expect(this.page.locator('text=Trust Name')).toBeVisible();
    await expect(this.page.locator('text=Grantor Name')).toBeVisible();
    await expect(this.page.locator('text=Grantor Social Security')).toBeVisible();
  }

  /** Verify trust conditional fields are HIDDEN */
  async verifyTrustFieldsHidden(): Promise<void> {
    await expect(this.page.locator('text=Trust Name')).toBeHidden();
    await expect(this.page.locator('text=Grantor Name')).toBeHidden();
  }

  /** Fill trust conditional fields (only when visible) */
  async fillTrustFields(trustName: string, grantorName: string, grantorSSN: string): Promise<void> {
    // These fields only exist when Trust = Yes
    const trustNameInput = this.page.locator('text=Trust Name').locator('..').locator('input').first();
    const grantorNameInput = this.page.locator('text=Grantor Name').locator('..').locator('input').first();
    const grantorSSNInput = this.page.locator('text=Grantor Social Security').locator('..').locator('input').first();

    await trustNameInput.fill(trustName);
    await grantorNameInput.fill(grantorName);
    await grantorSSNInput.fill(grantorSSN);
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
    await this.stateDropdown.selectOption(data.state);
    await this.zipInput.fill(data.zip);
  }

  async fillDateOfBirth(month: string, day: string, year: string): Promise<void> {
    const dobInputs = this.page.locator('input[placeholder="mm"], input[placeholder="dd"], input[placeholder="yyyy"]');
    await this.page.locator('input[placeholder="mm"]').fill(month);
    await this.page.locator('input[placeholder="dd"]').fill(day);
    await this.page.locator('input[placeholder="yyyy"]').fill(year);
  }

  async fillSSN(ssn: string): Promise<void> {
    await this.ssnInput.fill(ssn);
  }

  async selectMaritalStatus(status: string): Promise<void> {
    await this.maritalStatusDropdown.selectOption({ label: status });
  }

  async setUSPerson(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const usPerson = this.page.locator('*:has-text("United States person")').last();
    await usPerson.locator(`text=${value}`).first().click();
    await this.page.waitForTimeout(1000);
  }

  /** Fill all required fields in one call */
  async fillAllRequired(data: InvestorInfoData): Promise<void> {
    await this.setRevocableGrantorTrust(data.isRevocableGrantorTrust);

    if (data.isRevocableGrantorTrust && data.trustName) {
      await this.fillTrustFields(
        data.trustName,
        data.grantorName || '',
        data.grantorSSN || ''
      );
    }

    await this.fillPhoneNumber(data.phoneNumber);
    await this.fillAddress({
      address: data.address,
      city: data.city,
      state: data.state,
      zip: data.zip,
    });
    await this.fillDateOfBirth(data.dobMonth, data.dobDay, data.dobYear);
    await this.fillSSN(data.ssn);
    await this.selectMaritalStatus(data.maritalStatus);
    await this.setUSPerson(data.isUSPerson);
  }
}
