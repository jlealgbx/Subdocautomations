import { Page, Locator, expect } from '@playwright/test';

/**
 * LoginPage - Handles the access code login screen.
 *
 * This is the entry point for all investor-facing form tests.
 * The access code is provided via email after admin creates the form.
 */
export class LoginPage {
  readonly page: Page;
  readonly accessCodeInput: Locator;
  readonly loginButton: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.accessCodeInput = page.locator('input[type="password"]');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.locator('.error-message, .validation-error, .alert-danger');
  }

  /** Navigate to the form login page */
  async goto(): Promise<void> {
    const baseUrl = process.env.BASE_URL || 'https://na2-sandbox-gbx.intelledox.com';
    const wizardPath = process.env.FORM_WIZARD_PATH || '/Produce/wizard/be25996d-f94c-4e6a-a6b5-477c317154d4/';
    const workflowId = process.env.WORKFLOW_ID || '32579d01-4863-eb77-8ff8-cd267954a502';

    await this.page.goto(`${baseUrl}${wizardPath}?workflowId=${workflowId}&tu=1`);
    await expect(this.accessCodeInput).toBeVisible();
  }

  /** Login with an access code */
  async login(accessCode: string): Promise<void> {
    await this.accessCodeInput.fill(accessCode);
    await this.loginButton.click();
    // Wait for redirect to the Welcome page
    await this.page.waitForURL('**/wizard/**', { timeout: 15000 });
    await this.page.waitForLoadState('networkidle');
  }

  /** Attempt login and expect it to fail */
  async loginExpectingError(accessCode: string): Promise<void> {
    await this.accessCodeInput.fill(accessCode);
    await this.loginButton.click();
    await expect(this.errorMessage).toBeVisible({ timeout: 5000 });
  }

  /** Verify login error is displayed */
  async verifyLoginError(): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
  }

  /** Verify GBX branding is present */
  async verifyBranding(): Promise<void> {
    const logo = this.page.locator('img[src*="gbx"], img[alt*="GBX"], img[alt*="gbx"]');
    await expect(logo).toBeVisible();
  }
}
