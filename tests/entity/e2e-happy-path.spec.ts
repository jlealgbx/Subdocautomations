import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Entity Pathway - End-to-End Happy Path Tests
 *
 * Complete form submissions through the Entity pathway for each entity type.
 * Each test covers a distinct entity type with its own conditional logic.
 *
 * ENTITY TYPE COVERAGE:
 *   TC-110  C Corporation            — EIN, no foreign partners question
 *   TC-111  Partnership              — EIN, has foreign partners = No
 *   TC-112  LLC (foreign + disreg.)  — EIN, foreign partners = Yes, disregarded = Yes
 *   TC-113  Trust/Estate             — EIN, foreign partners = No, beneficiary field
 *   TC-114  Sole Proprietor          — SSN instead of EIN (tax ID toggle)
 *
 * IMPORTANT: Each test requires a fresh access code.
 */

test.describe('Entity E2E Happy Path @e2e @entity', () => {

  // ── TC-110: C Corporation ───────────────────────────────────────────────────
  test('TC-110: Complete C Corporation submission', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    // Investment Type
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    // Entity Information
    await entityInfoPage.verifyPage();
    const data = TestDataFactory.entityCCorp();
    await entityInfoPage.fillAllRequired(data);

    // C Corp should NOT show the foreign partners question
    await entityInfoPage.verifyForeignPartnersHidden();
    await entityInfoPage.clickNext();

    // Primary Contact
    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    // Eligibility pages — answer all questions for fastest traversal
    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    // Should reach Summary Review
    await expect(eligibilityPage.page.locator('text=Summary Review')).toBeVisible();
    console.log('TC-110: C Corporation entity submission reached Summary Review ✓');
  });

  // ── TC-111: Partnership (foreign partners = No) ─────────────────────────────
  test('TC-111: Complete Partnership submission — no foreign partners', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    await entityInfoPage.verifyPage();
    const data = TestDataFactory.entityPartnership(); // hasForeignPartners: false
    await entityInfoPage.fillAllRequired(data);

    // Partnership MUST show the foreign partners question
    await entityInfoPage.verifyForeignPartnersVisible();
    await entityInfoPage.clickNext();

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await expect(eligibilityPage.page.locator('text=Summary Review')).toBeVisible();
    console.log('TC-111: Partnership entity submission reached Summary Review ✓');
  });

  // ── TC-112: LLC (foreign partners = Yes, disregarded = Yes) ─────────────────
  test('TC-112: Complete LLC submission — foreign partners + disregarded entity', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.large);
    await investmentTypePage.clickNext();

    await entityInfoPage.verifyPage();
    // LLC with hasForeignPartners: true and isDisregardedEntity: true
    const data = TestDataFactory.entityLLC();
    await entityInfoPage.fillAllRequired(data);

    // LLC must show foreign partners question
    await entityInfoPage.verifyForeignPartnersVisible();
    await entityInfoPage.clickNext();

    await primaryContactPage.verifyPage();
    // Use advisor with consent to cover that conditional path
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorWithConsent());
    await primaryContactPage.clickNext();

    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await expect(eligibilityPage.page.locator('text=Summary Review')).toBeVisible();
    console.log('TC-112: LLC (foreign partners + disregarded) reached Summary Review ✓');
  });

  // ── TC-113: Trust/Estate (with beneficiary) ─────────────────────────────────
  test('TC-113: Complete Trust/Estate submission — with beneficiary', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();

    await entityInfoPage.verifyPage();
    const data = TestDataFactory.entityTrust(); // hasForeignPartners: false, beneficiaryName set
    await entityInfoPage.fillAllRequired(data);

    // Trust/Estate shows foreign partners question
    await entityInfoPage.verifyForeignPartnersVisible();

    // Verify beneficiary field was filled (conditional on Trust/Estate)
    const beneficiaryInput = entityInfoPage.page
      .locator('text=Beneficiary').locator('..').locator('input').first();
    await expect(beneficiaryInput).toBeVisible();
    const beneficiaryValue = await beneficiaryInput.inputValue();
    expect(beneficiaryValue, 'Beneficiary name should be filled').toBe(data.beneficiaryName);

    await entityInfoPage.clickNext();

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await expect(eligibilityPage.page.locator('text=Summary Review')).toBeVisible();
    console.log('TC-113: Trust/Estate entity (with beneficiary) reached Summary Review ✓');
  });

  // ── TC-114: Sole Proprietor (SSN instead of EIN) ────────────────────────────
  test('TC-114: Complete Sole Proprietor submission — SSN as tax ID', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.minimum);
    await investmentTypePage.clickNext();

    await entityInfoPage.verifyPage();
    // Sole proprietor uses SSN as tax ID — verifies the EIN/SSN toggle works
    const data = TestDataFactory.entitySoleProprietor();
    await entityInfoPage.fillAllRequired(data);

    // Verify SSN input field is active (not EIN)
    await expect(
      entityInfoPage.page.locator('input[placeholder*="999-99-9999"]'),
      'SSN input should be visible after selecting Social Security Number tax type'
    ).toBeVisible();

    await entityInfoPage.clickNext();

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    await eligibilityPage.verifyPage('Entity Certifications');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Accredited Investor');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await eligibilityPage.verifyPage('Eligibility - Qualified Purchaser');
    await eligibilityPage.answerAllQuestions('No');
    await eligibilityPage.clickNext();

    await expect(eligibilityPage.page.locator('text=Summary Review')).toBeVisible();
    console.log('TC-114: Sole Proprietor (SSN tax ID) reached Summary Review ✓');
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// Entity Pathway — Sidebar Verification @smoke
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Entity Pathway — Sidebar Navigation @smoke @entity', () => {

  test('TC-115: Entity pathway shows correct sidebar pages after type selection', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.verifyEntitySidebar();
  });

  test('TC-116: Switching pathway Individual→Entity updates sidebar correctly', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    accessCode,
  }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);

    // Start as Individual
    await investmentTypePage.selectPathway('Individual');
    await expect(
      investmentTypePage.page.locator('a:has-text("Investor Information")').first()
    ).toBeVisible();

    // Switch to Entity — sidebar should update
    await investmentTypePage.selectPathway('Entity');
    await expect(
      investmentTypePage.page.locator('a:has-text("Entity Information")').first(),
      'Sidebar should show Entity Information after switching to Entity pathway'
    ).toBeVisible();
    await expect(
      investmentTypePage.page.locator('a:has-text("Investor Information")').first(),
      'Investor Information should no longer be visible in Entity pathway'
    ).toBeHidden();
  });

});
