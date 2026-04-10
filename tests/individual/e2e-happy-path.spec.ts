import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Individual Pathway - End-to-End Happy Path Tests
 *
 * Complete form submissions through the entire Individual pathway.
 * These are the highest-priority tests (P0).
 *
 * IMPORTANT: Each test consumes one access code / form instance.
 * In CI, the admin-side automation generates fresh codes before each run.
 */

test.describe('Individual E2E Happy Path @e2e @smoke', () => {
  test('TC-100: Complete Individual submission (no trust)', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    // Step 1: Login
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    // Step 2: Select Individual + Commitment Amount
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    // Step 3: Fill Investor Information (Trust = No)
    await investorInfoPage.verifyPage();
    const investorData = TestDataFactory.individualStandard();
    await investorInfoPage.fillAllRequired(investorData);
    await investorInfoPage.clickNext();

    // Step 4: Fill Primary Contact and Advisor
    await primaryContactPage.verifyPage();
    const advisorData = TestDataFactory.advisorWithConsent();
    await primaryContactPage.fillAdvisorDetails(advisorData);
    await primaryContactPage.clickNext();

    // Step 5: Fill Investor Eligibility
    await eligibilityPage.verifyPage('Investor Eligibility');
    const eligibility = TestDataFactory.individualEligibilityTypical();
    await eligibilityPage.fillIndividualEligibility(eligibility);
    await eligibilityPage.clickNext();

    // Step 6: Summary Review - verify we reached this page
    await expect(eligibilityPage.page.getByRole('heading', { level: 2 }).first()).toContainText('Summary Review');

    // Step 7: Navigate to Acknowledgement
    await eligibilityPage.navigateToPage('Acknowledgement');
    await expect(eligibilityPage.page.getByRole('heading', { level: 2 }).first()).toContainText('Acknowledgement');

    console.log('Individual happy path (no trust) completed successfully');
  });

  test('TC-101: Complete Individual submission with Trust', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    // Select Individual
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount('$250,000.00');
    await investmentTypePage.clickNext();

    // Fill with trust data (Trust = Yes -> conditional fields appear)
    await investorInfoPage.verifyPage();
    const investorData = TestDataFactory.individualWithTrust();
    await investorInfoPage.fillAllRequired(investorData);

    // Verify trust fields were filled
    await investorInfoPage.verifyTrustFieldsVisible();
    await investorInfoPage.clickNext();

    // Continue through remaining pages
    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.fillIndividualEligibility(TestDataFactory.individualEligibilityAllYes());
    await eligibilityPage.clickNext();

    // Verify Summary Review reached
    await expect(eligibilityPage.page.getByRole('heading', { level: 2 }).first()).toContainText('Summary Review');

    console.log('Individual happy path (with trust) completed successfully');
  });
});
