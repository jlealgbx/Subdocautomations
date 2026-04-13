import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';

/**
 * Navigation & Sidebar Tests
 *
 * Tests navigation between pages, sidebar behavior, Save/Back/Next
 * buttons, and the dynamic sidebar changes when switching pathways.
 */

test.describe('Navigation @smoke', () => {
  test.beforeEach(async ({ loginPage, welcomePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  });

  test('TC-005: Welcome page Next navigates to Investment Type', async ({
    loginPage,
    welcomePage,
    accessCode,
  }) => {
    // Already handled by beforeEach - verify we're on Investment Type
    await expect(loginPage.page.locator('text=Investment Type')).toBeVisible();
    await expect(loginPage.page.locator('text=Individual')).toBeVisible();
    await expect(loginPage.page.locator('text=Entity')).toBeVisible();
  });

  test('TC-010: Selecting Individual updates sidebar', async ({
    investmentTypePage,
  }) => {
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.verifyIndividualSidebar();
  });

  test('TC-011: Selecting Entity updates sidebar', async ({
    investmentTypePage,
  }) => {
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.verifyEntitySidebar();
  });

  test('TC-012: Switching Individual to Entity changes sidebar @conditional', async ({
    investmentTypePage,
  }) => {
    // Select Individual first
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.verifyIndividualSidebar();

    // Now switch to Entity
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.verifyEntitySidebar();

    // Individual-specific pages should NOT be in sidebar
    await expect(investmentTypePage.page.locator('a:has-text("Investor Information")')).toBeHidden();
    await expect(investmentTypePage.page.locator('a:has-text("Investor Eligibility")')).toBeHidden();
  });
});

test.describe('Save & Back @regression', () => {
  test.beforeEach(async ({ loginPage, welcomePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  });

  test('TC-006: Back button returns to previous page', async ({
    investmentTypePage,
  }) => {
    // We're on Investment Type, click Back
    await investmentTypePage.clickBack();
    // Should be back on Welcome
    await expect(investmentTypePage.page.getByRole('heading', { level: 2 })).toContainText('Welcome');
  });
});
