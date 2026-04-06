import { test, expect } from '../../src/fixtures/formFixture';

/**
 * Login & Access Tests
 *
 * Tests the access code login flow, including valid/invalid codes,
 * branding verification, and session handling.
 *
 * NOTE: Each access code may be single-use. These tests need fresh
 * codes or should be run against a reusable sandbox code.
 */

test.describe('Login & Access @smoke', () => {
  test('TC-001: Valid access code redirects to Welcome page', async ({
    loginPage,
    accessCode,
  }) => {
    await loginPage.goto();
    await loginPage.verifyBranding();
    await loginPage.login(accessCode);

    // Should be on Welcome page after successful login
    await expect(loginPage.page.locator('text=Welcome')).toBeVisible();
    await expect(loginPage.page.locator('text=GBX Fund Management')).toBeVisible();
  });

  test('TC-002: Invalid access code shows error', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.loginExpectingError('INVALID_CODE_123');
    // The page should NOT redirect to the wizard
    await expect(loginPage.page).toHaveURL(/TempLogin|Account/);
  });

  test('TC-003: Empty access code shows validation', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.loginExpectingError('');
    await expect(loginPage.page).toHaveURL(/TempLogin|Account/);
  });

  test('TC-004: GBX branding is displayed on login page', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.verifyBranding();
    await expect(loginPage.page.locator('text=Login')).toBeVisible();
    await expect(loginPage.page.locator('text=Access Code')).toBeVisible();
  });
});
