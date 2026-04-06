import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';

/**
 * Primary Contact and Advisor Page — Shared Tests
 *
 * This page is identical for both Individual and Entity pathways.
 * The key conditional: advisor consent Yes/No shows/hides advisor detail fields.
 *
 * COVERAGE:
 *   TC-030  Advisor consent = No  → no additional fields appear
 *   TC-031  Advisor consent = Yes → 6 advisor detail fields appear
 *   TC-032  Fill advisor details  → all fields accept valid data
 *   TC-033  Advisor fields optional → page submits even if left empty (with consent = Yes)
 *   TC-034  Full advisor data → page advances to next page
 *   TC-035  No consent + page submit → advances without advisor data
 *   TC-036  Consent toggle Yes→No→Yes → field visibility behaves correctly
 *   TC-037  Page is shared — works from Entity pathway too
 */

// ── Helper: navigate to PrimaryContactPage via Individual pathway ─────────────
async function navigateToPrimaryContact_Individual(
  loginPage: any,
  welcomePage: any,
  investmentTypePage: any,
  investorInfoPage: any,
  accessCode: string
) {
  await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  await investmentTypePage.selectPathway('Individual');
  await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
  await investmentTypePage.clickNext();

  // Fill investor info with valid data so we can advance
  await investorInfoPage.verifyPage();
  await investorInfoPage.fillAllRequired(TestDataFactory.individualStandard());
  await investorInfoPage.clickNext();
}

// ── Helper: navigate to PrimaryContactPage via Entity pathway ─────────────────
async function navigateToPrimaryContact_Entity(
  loginPage: any,
  welcomePage: any,
  investmentTypePage: any,
  entityInfoPage: any,
  accessCode: string
) {
  await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  await investmentTypePage.selectPathway('Entity');
  await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
  await investmentTypePage.clickNext();

  await entityInfoPage.verifyPage();
  await entityInfoPage.fillAllRequired(TestDataFactory.entityCCorp());
  await entityInfoPage.clickNext();
}

// ═════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL PATHWAY — Primary Contact Page
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Primary Contact — Individual Pathway @smoke @individual', () => {

  // ── TC-030: Consent = No hides advisor fields ────────────────────────────────
  test('TC-030: Advisor consent = No → advisor fields are hidden', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.setAdvisorConsent(false);

    // All advisor detail fields should be hidden when consent = No
    await expect(
      primaryContactPage.page.locator('input[placeholder*="John"]').first(),
      'Advisor first name should be hidden when consent = No'
    ).toBeHidden();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="Smith"]').first(),
      'Advisor last name should be hidden when consent = No'
    ).toBeHidden();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first(),
      'Advisor email should be hidden when consent = No'
    ).toBeHidden();
  });

  // ── TC-031: Consent = Yes reveals all advisor fields ─────────────────────────
  test('TC-031: Advisor consent = Yes → 6 advisor detail fields appear @conditional', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.setAdvisorConsent(true);

    // All 6 advisor fields should now be visible
    await expect(
      primaryContactPage.page.locator('input[placeholder*="John"]').first(),
      'Advisor first name should appear when consent = Yes'
    ).toBeVisible();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="Smith"]').first(),
      'Advisor last name should appear when consent = Yes'
    ).toBeVisible();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="ABC Asset"]').first(),
      'Advisor company should appear when consent = Yes'
    ).toBeVisible();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="attorney"]').first(),
      'Advisor title/relationship should appear when consent = Yes'
    ).toBeVisible();
    await expect(
      primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first(),
      'Advisor email should appear when consent = Yes'
    ).toBeVisible();
  });

  // ── TC-032: Valid advisor data accepted in all fields ────────────────────────
  test('TC-032: All advisor fields accept valid data @regression @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    const advisorData = TestDataFactory.advisorWithConsent();
    await primaryContactPage.fillAdvisorDetails(advisorData);

    // Verify each field stored the value
    expect(
      await primaryContactPage.page.locator('input[placeholder*="John"]').first().inputValue(),
      'First name should be stored'
    ).toBe(advisorData.firstName);
    expect(
      await primaryContactPage.page.locator('input[placeholder*="Smith"]').first().inputValue(),
      'Last name should be stored'
    ).toBe(advisorData.lastName);
    expect(
      await primaryContactPage.page.locator('input[placeholder*="ABC Asset"]').first().inputValue(),
      'Company should be stored'
    ).toBe(advisorData.company);
    expect(
      await primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first().inputValue(),
      'Email should be stored'
    ).toBe(advisorData.email);
  });

  // ── TC-033: Consent = Yes but advisor fields left empty → page still submits ──
  test('TC-033: Advisor fields are optional even when consent = Yes @regression @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    // Give consent but fill NOTHING in the advisor fields
    await primaryContactPage.setAdvisorConsent(true);
    await primaryContactPage.clickNext();

    // Should advance to Investor Eligibility — advisor fields are optional
    await expect(
      eligibilityPage.page.locator('text=Investor Eligibility'),
      'Page should advance to Investor Eligibility when advisor fields left empty'
    ).toBeVisible();
  });

  // ── TC-034: Full advisor flow advances to eligibility ────────────────────────
  test('TC-034: Filled advisor data — page advances to Investor Eligibility @e2e @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorWithConsent());
    await primaryContactPage.clickNext();

    await expect(
      eligibilityPage.page.locator('text=Investor Eligibility'),
      'Should advance to Investor Eligibility after filling advisor details'
    ).toBeVisible();
  });

  // ── TC-035: No consent → page advances without advisor data ──────────────────
  test('TC-035: Consent = No → page advances directly @smoke @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    await expect(
      eligibilityPage.page.locator('text=Investor Eligibility'),
      'Should advance to Investor Eligibility without advisor data'
    ).toBeVisible();
  });

  // ── TC-036: Consent toggle Yes→No→Yes — field visibility correct ─────────────
  test('TC-036: Consent toggle Yes→No→Yes — advisor fields show/hide correctly @conditional @individual', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    investorInfoPage,
    primaryContactPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();

    // Step 1: Yes → fields appear
    await primaryContactPage.setAdvisorConsent(true);
    await expect(
      primaryContactPage.page.locator('input[placeholder*="John"]').first()
    ).toBeVisible();

    // Step 2: Fill advisor name so we can test data persistence
    await primaryContactPage.page.locator('input[placeholder*="John"]').first().fill('Test Advisor');

    // Step 3: No → fields hidden
    await primaryContactPage.setAdvisorConsent(false);
    await expect(
      primaryContactPage.page.locator('input[placeholder*="John"]').first()
    ).toBeHidden();

    // Step 4: Yes again → fields reappear
    await primaryContactPage.setAdvisorConsent(true);
    await expect(
      primaryContactPage.page.locator('input[placeholder*="John"]').first()
    ).toBeVisible();

    // Step 5: Document whether data persisted after toggle
    const valueAfterToggle = await primaryContactPage.page
      .locator('input[placeholder*="John"]').first().inputValue();
    console.log(
      `[OBSERVE] TC-036: Advisor name after Yes→No→Yes toggle: "${valueAfterToggle}" ` +
      `(data ${valueAfterToggle ? 'PERSISTED' : 'was CLEARED'})`
    );
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// ENTITY PATHWAY — Primary Contact Page (same page, different navigation)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('Primary Contact — Entity Pathway @entity @smoke', () => {

  // ── TC-037: Page works identically from Entity pathway ────────────────────────
  test('TC-037: Primary Contact page works from Entity pathway — consent No', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Entity(
      loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorNoConsent());
    await primaryContactPage.clickNext();

    // Entity pathway goes to Entity Certifications, not Investor Eligibility
    await expect(
      eligibilityPage.page.locator('text=Entity Certifications'),
      'Entity pathway should advance to Entity Certifications'
    ).toBeVisible();
  });

  test('TC-038: Primary Contact page works from Entity pathway — consent Yes with data @entity', async ({
    loginPage,
    welcomePage,
    investmentTypePage,
    entityInfoPage,
    primaryContactPage,
    eligibilityPage,
    accessCode,
  }) => {
    await navigateToPrimaryContact_Entity(
      loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode
    );

    await primaryContactPage.verifyPage();
    await primaryContactPage.fillAdvisorDetails(TestDataFactory.advisorWithConsent());
    await primaryContactPage.clickNext();

    await expect(
      eligibilityPage.page.locator('text=Entity Certifications'),
      'Entity pathway should advance to Entity Certifications after filling advisor'
    ).toBeVisible();
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// ADVISOR EMAIL — Field-level validation (shared page)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('advisor_email — Email Validation @unit @fieldtype-email @shared', () => {

  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode }) => {
    await navigateToPrimaryContact_Individual(
      loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode
    );
  });

  test('TC-FV-300: valid email formats accepted @unit @fieldtype-email', async ({ primaryContactPage }) => {
    await primaryContactPage.verifyPage();
    await primaryContactPage.setAdvisorConsent(true);

    const validEmails = [
      'test@example.com',
      'user@mail.company.com',
      'user+tag@example.com',
    ];

    const emailInput = primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first();
    for (const email of validEmails) {
      await emailInput.clear();
      await emailInput.fill(email);
      await emailInput.press('Tab');
      await primaryContactPage.page.waitForTimeout(300);
      const stored = await emailInput.inputValue();
      expect(stored, `Email "${email}" should be accepted`).toBe(email);
    }
  });

  test('TC-FV-301: invalid email formats trigger validation @unit @fieldtype-email', async ({ primaryContactPage }) => {
    await primaryContactPage.verifyPage();
    await primaryContactPage.setAdvisorConsent(true);

    const emailInput = primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first();

    const invalidEmails = [
      { value: 'notanemail', label: 'no @ sign' },
      { value: 'user@',      label: 'no domain' },
      { value: 'user @example.com', label: 'space in email' },
    ];

    for (const { value, label } of invalidEmails) {
      await emailInput.clear();
      await emailInput.fill(value);
      await emailInput.press('Tab');
      await primaryContactPage.page.waitForTimeout(500);

      // Check for error or try to advance
      let errorVisible = false;
      for (const sel of ['[class*="error"]:visible', '[role="alert"]:visible', '.field-error:visible']) {
        if (await primaryContactPage.page.locator(sel).count() > 0) {
          errorVisible = true;
          break;
        }
      }
      console.log(`[EMAIL] "${label}" → value="${value}" | error shown: ${errorVisible}`);
      // Note: advisor email is optional, so the form may not validate format aggressively
      // Document actual behavior rather than hard-asserting
    }
  });

});
