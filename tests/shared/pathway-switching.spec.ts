import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Pathway Switching Tests
 *
 * Tests what happens when a user switches between Individual and Entity
 * after partially filling out the form. This is a critical edge case.
 */

test.describe('Pathway Switching @conditional @regression', () => {
  test.beforeEach(async ({ loginPage, welcomePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  });

  test('TC-110: Switch from Individual to Entity mid-form', async ({
    investmentTypePage,
    investorInfoPage,
  }) => {
    // Start Individual path
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    // Partially fill Investor Information
    await investorInfoPage.verifyPage();
    await investorInfoPage.fillPhoneNumber('555-123-4567');

    // Go back and switch to Entity
    await investorInfoPage.clickBack();
    await investmentTypePage.selectPathway('Entity');

    // Verify sidebar changed to Entity pages
    await investmentTypePage.verifyEntitySidebar();

    // Navigate forward - should see Entity Information, not Investor Information
    await investmentTypePage.clickNext();
    const currentPage = await investmentTypePage.getCurrentPageName();
    expect(currentPage).toContain('Entity Information');
  });

  test('TC-115: Commitment Amount persists after pathway switch', async ({
    investmentTypePage,
  }) => {
    // Enter amount with Individual selected
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount('$500,000.00');

    // Switch to Entity
    await investmentTypePage.selectPathway('Entity');

    // Verify commitment amount is still there
    const amountInput = investmentTypePage.commitmentAmountInput;
    const value = await amountInput.inputValue();
    expect(value).toContain('500');
  });
});
