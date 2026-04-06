import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Individual Pathway - Investor Information Tests
 *
 * Focuses on the CRITICAL conditional logic:
 * - Revocable Grantor Trust Yes/No toggle (shows/hides 3 fields)
 * - Pre-populated field verification
 * - Required field validation
 * - Marital status dropdown
 * - US Person selection
 */

test.describe('Investor Information - Conditional Logic @conditional @regression', () => {
  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  });

  test('TC-021: Revocable Grantor Trust = Yes reveals trust fields', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    // Select Yes for trust
    await investorInfoPage.setRevocableGrantorTrust(true);

    // Verify all 3 conditional fields appeared
    await investorInfoPage.verifyTrustFieldsVisible();
  });

  test('TC-022: Revocable Grantor Trust = No hides trust fields', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    // First show them
    await investorInfoPage.setRevocableGrantorTrust(true);
    await investorInfoPage.verifyTrustFieldsVisible();

    // Now hide them
    await investorInfoPage.setRevocableGrantorTrust(false);
    await investorInfoPage.verifyTrustFieldsHidden();
  });

  test('TC-023: Trust field data persistence after toggle', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    // Show trust fields and fill them
    await investorInfoPage.setRevocableGrantorTrust(true);
    await investorInfoPage.fillTrustFields(
      'Test Family Trust',
      'John Grantor',
      '123-45-6789'
    );

    // Toggle to No (fields hidden)
    await investorInfoPage.setRevocableGrantorTrust(false);
    await investorInfoPage.verifyTrustFieldsHidden();

    // Toggle back to Yes - check if data persisted or was cleared
    await investorInfoPage.setRevocableGrantorTrust(true);
    await investorInfoPage.verifyTrustFieldsVisible();

    const trustNameInput = investorInfoPage.page
      .locator('text=Trust Name').locator('..').locator('input').first();
    const currentValue = await trustNameInput.inputValue();

    // SmartIQ clears conditional fields when their parent is toggled off.
    // This assertion documents the EXPECTED behavior — if SmartIQ changes this, the test will catch it.
    // If this fails and data IS persisting, update the expectation to `toBe('Test Family Trust')`.
    expect(currentValue, 'Trust Name should be cleared after Yes→No→Yes toggle (SmartIQ clears on hide)').toBe('');
    console.log(`[DOCUMENTED] TC-023: Trust field data after toggle: "${currentValue}" (expected: cleared)`);
  });
});

test.describe('Investor Information - Pre-populated Fields @smoke', () => {
  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  });

  test('TC-020: Admin-set fields are pre-populated', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    // Use named locators from InvestorInfoPage — avoids fragile nth(0) selectors
    const firstNameValue = await investorInfoPage.firstNameInput.inputValue();
    expect(firstNameValue.length, 'First name should be pre-populated by admin').toBeGreaterThan(0);

    // Email should be pre-populated and read-only
    await expect(investorInfoPage.emailInput, 'Email field should be visible').toBeVisible();
    const emailValue = await investorInfoPage.emailInput.inputValue();
    expect(emailValue, 'Email should contain @').toContain('@');
  });
});

test.describe('Investor Information - Dropdown Validation @regression', () => {
  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  });

  test('TC-025: Marital Status has all expected options', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    const options = await investorInfoPage.maritalStatusDropdown.locator('option').allTextContents();
    expect(options).toContain('Single');
    expect(options).toContain('Married');
    expect(options).toContain('Widowed');
    expect(options).toContain('Divorced');
    expect(options).toContain('Registered Partnership');
  });

  test('TC-024: State dropdown has all 50 states', async ({
    investorInfoPage,
  }) => {
    await investorInfoPage.verifyPage();

    const options = await investorInfoPage.stateDropdown.locator('option').allTextContents();
    // Use strict regex — length===2 would also match non-state 2-char values
    const stateOptions = options.filter((o) => /^[A-Z]{2}$/.test(o.trim()));
    expect(stateOptions.length).toBe(50);
    expect(stateOptions).toContain('OH');
    expect(stateOptions).toContain('CA');
    expect(stateOptions).toContain('NY');
  });
});
