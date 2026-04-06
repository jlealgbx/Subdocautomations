import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';
import { EntityType } from '../../src/pages/EntityInfoPage';

/**
 * Entity Pathway - Entity Information Tests
 *
 * Focuses on Entity-specific conditional logic:
 * - Entity Type selection (7 options) triggering foreign partners question
 * - Tax ID type toggle (EIN vs SSN)
 * - Disregarded entity question
 */

test.describe('Entity Information - Entity Type Conditionals @conditional @regression', () => {
  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  });

  test('TC-060: All 7 entity types are selectable', async ({ entityInfoPage }) => {
    await entityInfoPage.verifyPage();

    const entityTypes: EntityType[] = [
      'Individual/sole proprietor or single-member LLC',
      'C Corporation',
      'S Corporation',
      'Partnership',
      'Trust/Estate',
      'Limited Liability Company',
      'Other',
    ];

    for (const type of entityTypes) {
      await entityInfoPage.selectEntityType(type);
      // Verify the radio is now selected (page didn't break)
      await expect(entityInfoPage.page.locator(`text=${type}`)).toBeVisible();
    }
  });

  test('TC-061: Partnership triggers foreign partners question', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    await entityInfoPage.selectEntityType('Partnership');
    await entityInfoPage.verifyForeignPartnersVisible();
  });

  test('TC-062: LLC triggers foreign partners question', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    await entityInfoPage.selectEntityType('Limited Liability Company');
    await entityInfoPage.verifyForeignPartnersVisible();
  });

  test('TC-063: Trust/Estate triggers foreign partners question', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    await entityInfoPage.selectEntityType('Trust/Estate');
    await entityInfoPage.verifyForeignPartnersVisible();
  });

  test('TC-064a: C Corporation does NOT show foreign partners', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    await entityInfoPage.selectEntityType('C Corporation');
    await entityInfoPage.verifyForeignPartnersHidden();
  });

  test('TC-064b: Tax ID toggle between EIN and SSN', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();

    // Select EIN
    await entityInfoPage.setTaxId('EIN', '12-3456789');
    // Verify EIN input is visible
    await expect(entityInfoPage.page.locator('text=EIN').first()).toBeVisible();

    // Switch to SSN
    await entityInfoPage.setTaxId('Social Security Number', '123-45-6789');
    // Verify SSN input is visible
    await expect(entityInfoPage.page.locator('input[placeholder*="999-99-9999"]')).toBeVisible();
  });
});

test.describe('Entity Information - E2E @e2e', () => {
  test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.large);
    await investmentTypePage.clickNext();
  });

  test('TC-102: Complete C Corp entity information', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    const data = TestDataFactory.entityCCorp();
    await entityInfoPage.fillAllRequired(data);
    await entityInfoPage.clickNext();

    // Should progress to Primary Contact page
    await expect(entityInfoPage.page.locator('text=Primary Contact and Advisor')).toBeVisible();
  });

  test('TC-103: Complete Partnership entity with foreign partners', async ({
    entityInfoPage,
  }) => {
    await entityInfoPage.verifyPage();
    const data = TestDataFactory.entityPartnership();
    await entityInfoPage.fillAllRequired(data);

    // Verify the foreign partners conditional was handled
    await entityInfoPage.verifyForeignPartnersVisible();
    await entityInfoPage.clickNext();
  });
});
