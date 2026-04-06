import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Eligibility Page Tests — Individual Pathway
 *
 * The EligibilityPage handles Yes/No accredited investor and qualified
 * purchaser questions. This suite tests:
 *   - Page is reachable and shows expected questions
 *   - All questions can be answered Yes
 *   - All questions can be answered No
 *   - Mixed answers are accepted
 *   - Unanswered questions block navigation
 *   - Page advances to Summary Review after completion
 *
 * TAGS:
 *   @smoke        — reachability + one passing scenario
 *   @regression   — all answer combinations
 *   @unit         — individual question validation
 *   @individual   — individual pathway only
 *   @e2e          — end-to-end page traversal
 */

// ── Helper: navigate to EligibilityPage via Individual pathway ───────────────
async function navigateToEligibility(
  loginPage: any,
  welcomePage: any,
  investmentTypePage: any,
  investorInfoPage: any,
  primaryContactPage: any,
  accessCode: string
) {
  await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  await investmentTypePage.selectPathway('Individual');
  await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
  await investmentTypePage.clickNext();

  await investorInfoPage.verifyPage();
  await investorInfoPage.fillAllRequired(TestDataFactory.individualStandard());
  await investorInfoPage.clickNext();

  await primaryContactPage.verifyPage();
  await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
  await primaryContactPage.clickNext();
}

// ═════════════════════════════════════════════════════════════════════════════
// PAGE REACHABILITY & STRUCTURE
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Eligibility Page — Reachability @smoke @individual', () => {

  test('TC-EL-001: Investor Eligibility page is reachable from Individual pathway', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Investor Eligibility');
    // Verify at least one Yes/No question is present
    const questionCount = await eligibilityPage.getQuestionCount();
    expect(questionCount, 'Eligibility page should have at least 5 questions').toBeGreaterThanOrEqual(5);
  });

  test('TC-EL-002: Eligibility page shows exactly 7 questions (5 accredited + 2 qualified purchaser) @smoke @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Investor Eligibility');

    const questionCount = await eligibilityPage.getQuestionCount();
    console.log(`[INFO] TC-EL-002: Found ${questionCount} eligibility questions on page`);
    // 5 Accredited Investor + 2 Qualified Purchaser = 7 total
    // Note: if SmartIQ adds questions, this test will catch it
    expect(questionCount, 'Individual eligibility should have 7 questions').toBe(7);
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// ANSWER COMBINATIONS
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Eligibility — Answer Combinations @regression @individual', () => {

  test('TC-EL-010: All Yes answers accepted and page advances @e2e @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Investor Eligibility');

    await eligibilityPage.fillIndividualEligibility(TestDataFactory.individualEligibilityAllYes());
    await eligibilityPage.clickNext();

    // After all-Yes, page should advance to Summary Review
    await expect(
      eligibilityPage.page.locator('text=Summary Review'),
      'All-Yes eligibility answers should advance to Summary Review'
    ).toBeVisible();
  });

  test('TC-EL-011: All No answers accepted and page advances @e2e @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Investor Eligibility');

    await eligibilityPage.fillIndividualEligibility(TestDataFactory.individualEligibilityAllNo());
    await eligibilityPage.clickNext();

    // All-No is a valid set of answers — form should still advance (not block)
    await expect(
      eligibilityPage.page.locator('text=Summary Review'),
      'All-No eligibility answers should still advance to Summary Review'
    ).toBeVisible();
  });

  test('TC-EL-012: Typical investor answers (income + net worth) advance page @smoke @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Investor Eligibility');

    await eligibilityPage.fillIndividualEligibility(TestDataFactory.individualEligibilityTypical());
    await eligibilityPage.clickNext();

    await expect(
      eligibilityPage.page.locator('text=Summary Review'),
      'Typical eligibility answers should advance to Summary Review'
    ).toBeVisible();
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL QUESTION VALIDATION
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Eligibility — Individual Question Validation @unit @individual', () => {

  test.beforeEach(async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    accessCode,
  }) => {
    await navigateToEligibility(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode
    );
  });

  test('TC-EL-020: Income question can be answered Yes @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.answerQuestion('$200,000', 'Yes');
    // Verify page is still on eligibility (No error thrown)
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

  test('TC-EL-021: Income question can be answered No @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.answerQuestion('$200,000', 'No');
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

  test('TC-EL-022: Net Worth question can be answered Yes @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.answerQuestion('Net Worth', 'Yes');
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

  test('TC-EL-023: Qualified Purchaser — $5M investments question can be answered @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.answerQuestion('$5,000,000 in investments', 'Yes');
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

  test('TC-EL-024: Unanswered eligibility questions block navigation @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    // Do NOT answer any questions — click Next immediately
    await eligibilityPage.clickNext();
    await eligibilityPage.page.waitForTimeout(1000);
    // Page should remain on Investor Eligibility
    const heading = await eligibilityPage.page.locator('h1, h2, .page-heading').first().textContent();
    const stillOnPage = heading?.includes('Investor Eligibility') ?? false;
    console.log(`[OBSERVE] TC-EL-024: Unanswered eligibility Next — still on page: ${stillOnPage}`);
    // SmartIQ should require all eligibility questions to be answered before advancing
    expect(stillOnPage, 'Unanswered eligibility questions should block navigation').toBe(true);
  });

  test('TC-EL-025: answerAllQuestions helper works for Yes @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    // This exercises the EligibilityPage.answerAllQuestions helper
    await eligibilityPage.answerAllQuestions('Yes');
    // No assertion needed — just verify it doesn't throw
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

  test('TC-EL-026: answerAllQuestions helper works for No @unit @individual', async ({ eligibilityPage }) => {
    await eligibilityPage.verifyPage('Investor Eligibility');
    await eligibilityPage.answerAllQuestions('No');
    await expect(eligibilityPage.page.locator('text=Investor Eligibility').first()).toBeVisible();
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// ENTITY ELIGIBILITY — STRUCTURAL SMOKE TESTS
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Entity Eligibility — Page Reachability @smoke @entity', () => {

  // Navigate to entity eligibility (Entity Certifications page)
  async function navigateToEntityEligibility(
    loginPage: any,
    welcomePage: any,
    investmentTypePage: any,
    entityInfoPage: any,
    primaryContactPage: any,
    accessCode: string
  ) {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    await entityInfoPage.verifyPage();
    await entityInfoPage.fillAllRequired(TestDataFactory.entityCCorp());
    await entityInfoPage.clickNext();

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();
  }

  test('TC-EL-030: Entity Certifications page is reachable @smoke @entity', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEntityEligibility(
      loginPage, welcomePage, investmentTypePage, entityInfoPage, primaryContactPage, accessCode
    );
    await eligibilityPage.verifyPage('Entity Certifications');
    const questionCount = await eligibilityPage.getQuestionCount();
    expect(questionCount, 'Entity Certifications should have at least 5 questions').toBeGreaterThanOrEqual(5);
  });

  test('TC-EL-031: Entity eligibility pages advance in correct order @regression @entity', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToEntityEligibility(
      loginPage, welcomePage, investmentTypePage, entityInfoPage, primaryContactPage, accessCode
    );

    // Page 1: Entity Certifications
    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    // Page 2: Eligibility - Accredited Investor
    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    // Page 3: Eligibility - Qualified Purchaser
    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    // Should reach Summary Review
    await expect(
      eligibilityPage.page.locator('text=Summary Review'),
      'Entity eligibility pages should conclude at Summary Review'
    ).toBeVisible();
  });

});
