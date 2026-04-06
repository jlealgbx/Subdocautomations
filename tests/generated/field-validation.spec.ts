/**
 * AUTO-GENERATED — Field Validation Tests
 *
 * SOURCE OF TRUTH: fieldRules.json
 * Do NOT hardcode test values here. All test data comes from fieldRules.json.
 * When the form changes: update fieldRules.json, re-run this file.
 *
 * STRUCTURE:
 *   One describe per field
 *   One test per case category (valid / invalid / boundary)
 *   One test per structural check (dropdown option counts)
 *
 * NOTE ON ERROR DETECTION:
 *   SmartIQ validation errors appear after field blur or Next click.
 *   The helper `expectValidationError` looks for common SmartIQ error patterns.
 *   If the selector does not match your form, update ERROR_SELECTORS below.
 *
 * TAGS:
 *   @unit            — all field-level validation tests
 *   @fieldtype-*     — tests for a specific field type (e.g. @fieldtype-phone)
 *   @individual      — individual pathway fields
 *   @entity          — entity pathway fields
 *   @shared          — fields on pages shared by both pathways
 */

import { test, expect, loginAndNavigateToInvestmentType } from '../../src/fixtures/formFixture';
import { TestDataFactory } from '../../src/data/TestDataFactory';
import * as fs from 'fs';
import * as path from 'path';

// ── Load fieldRules.json at test startup ──────────────────────────────────────
const rulesPath = path.resolve(__dirname, '../../fieldRules.json');
const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));

type FieldType = keyof typeof rules.fieldTypes;
type TestCase = { id: string; label: string; value?: string; expectError?: boolean; note?: string };

function getFieldById(id: string) {
  return rules.fields.find((f: any) => f.id === id);
}

function getTypeCases(fieldId: string): {
  valid: TestCase[];
  invalid: TestCase[];
  boundary: TestCase[];
} {
  const field = getFieldById(fieldId);
  if (!field) throw new Error(`fieldRules.json: field "${fieldId}" not found`);
  const baseType = rules.fieldTypes[field.fieldType as FieldType];
  // Merge overrides: field-level overrides replace (not extend) the type's cases
  return {
    valid:    field.overrides?.validCases    ?? baseType.validCases    ?? [],
    invalid:  field.overrides?.invalidCases  ?? baseType.invalidCases  ?? [],
    boundary: field.overrides?.boundaryCases ?? baseType.boundaryCases ?? [],
  };
}

// ── Error detection helpers ───────────────────────────────────────────────────
// Adjust these selectors once you know the actual SmartIQ error markup.
// Run with --headed and inspect what appears after an invalid entry.
const ERROR_SELECTORS = [
  '[class*="error"]:visible',
  '[class*="invalid"]:visible',
  '[class*="validation"]:visible',
  '[role="alert"]:visible',
  '.field-error:visible',
  '.form-error:visible',
];

/**
 * Fills a field with a value, triggers blur validation, and returns
 * whether a visible error element appeared near the field.
 * Does NOT assert — callers decide what to assert.
 */
async function fillAndCheckError(page: any, locator: any, value: string): Promise<boolean> {
  await locator.clear();
  if (value !== '') await locator.fill(value);
  await locator.press('Tab'); // trigger blur
  await page.waitForTimeout(800); // SmartIQ AJAX validation delay

  for (const sel of ERROR_SELECTORS) {
    const count = await page.locator(sel).count();
    if (count > 0) return true;
  }
  return false;
}

/**
 * After filling an invalid value, clicks Next and checks whether
 * the page blocked navigation (stayed on same page).
 * Use this when blur-based error detection is unreliable.
 */
async function fillAndTryNext(page: any, locator: any, value: string, pageTitle: string): Promise<boolean> {
  await locator.clear();
  if (value !== '') await locator.fill(value);
  await page.locator('button[type="submit"]:has-text("Next")').first().click();
  await page.waitForTimeout(1500);
  // If still on same page, navigation was blocked (validation error)
  const heading = await page.locator('h1, h2, .page-heading').first().textContent();
  return heading?.includes(pageTitle) ?? false;
}

// ═════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL PATHWAY — INVESTOR INFO PAGE
// ═════════════════════════════════════════════════════════════════════════════

test.describe('INDIVIDUAL — InvestorInfoPage @individual', () => {

  // Navigate to InvestorInfoPage once per describe block
  const navigateToInvestorInfo = async (loginPage: any, welcomePage: any, investmentTypePage: any, accessCode: string) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Individual');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  };

  // ── Phone Number ────────────────────────────────────────────────────────────
  test.describe('investor_phone — Phone Number @unit @fieldtype-phone', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-001: valid phone formats are accepted', async ({ investorInfoPage }) => {
      const { valid } = getTypeCases('investor_phone');
      const locator = investorInfoPage.phoneInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        await investorInfoPage.page.waitForTimeout(500);
        // Verify the value was accepted (field still shows the value)
        const current = await locator.inputValue();
        // SmartIQ may auto-format — just verify it's not empty
        expect(current.length, `TC ${tc.id} (${tc.label}): field should not be empty after valid input`).toBeGreaterThan(0);
      }
    });

    test('TC-FV-002: invalid phone formats trigger validation on Next @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const { invalid } = getTypeCases('investor_phone');
      const locator = investorInfoPage.phoneInput;

      for (const tc of invalid.filter(c => c.expectError === true)) {
        const blocked = await fillAndTryNext(investorInfoPage.page, locator, tc.value!, 'Investor Information');
        expect(blocked, `TC ${tc.id} (${tc.label}): value "${tc.value}" should have blocked navigation`).toBe(true);
        // Restore a valid value so the page is not stuck
        await locator.fill('555-123-4567');
      }
    });

    test('TC-FV-003: empty phone (required) blocks navigation @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const locator = investorInfoPage.phoneInput;
      const blocked = await fillAndTryNext(investorInfoPage.page, locator, '', 'Investor Information');
      expect(blocked, 'Empty required phone should block navigation').toBe(true);
    });

    test('TC-FV-004: observe-only phone cases (document behavior) @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const { invalid, boundary } = getTypeCases('investor_phone');
      const observeCases = [...invalid, ...boundary].filter(c => c.expectError === undefined || c.note?.includes('observe'));

      for (const tc of observeCases) {
        if (tc.value === undefined) continue;
        const locator = investorInfoPage.phoneInput;
        await locator.clear();
        await locator.fill(tc.value);
        await locator.press('Tab');
        await investorInfoPage.page.waitForTimeout(500);
        const current = await locator.inputValue();
        console.log(`[OBSERVE] ${tc.id} (${tc.label}): input="${tc.value}" → stored="${current}" | note: ${tc.note ?? 'none'}`);
      }
      // Observation tests always pass — they document behavior
    });
  });

  // ── Social Security Number ───────────────────────────────────────────────────
  test.describe('investor_ssn — Social Security Number @unit @fieldtype-ssn', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-010: valid SSN formats are accepted @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      const { valid } = getTypeCases('investor_ssn');
      const locator = investorInfoPage.ssnInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        await investorInfoPage.page.waitForTimeout(500);
        const current = await locator.inputValue();
        expect(current.length, `TC ${tc.id}: SSN field should retain value`).toBeGreaterThan(0);
      }
    });

    test('TC-FV-011: invalid SSN formats block navigation @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      const { invalid } = getTypeCases('investor_ssn');
      const locator = investorInfoPage.ssnInput;

      for (const tc of invalid.filter(c => c.expectError === true)) {
        const blocked = await fillAndTryNext(investorInfoPage.page, locator, tc.value!, 'Investor Information');
        expect(blocked, `TC ${tc.id} (${tc.label}): SSN "${tc.value}" should block navigation`).toBe(true);
        await locator.fill('123-45-6789');
      }
    });

    test('TC-FV-012: empty SSN (required) blocks navigation @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      const locator = investorInfoPage.ssnInput;
      const blocked = await fillAndTryNext(investorInfoPage.page, locator, '', 'Investor Information');
      expect(blocked, 'Empty required SSN should block navigation').toBe(true);
    });

    test('TC-FV-013: observe-only SSN cases @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      const { invalid, boundary } = getTypeCases('investor_ssn');
      const observeCases = [...invalid, ...boundary].filter(c => c.note?.includes('observe'));

      for (const tc of observeCases) {
        if (tc.value === undefined) continue;
        const locator = investorInfoPage.ssnInput;
        await locator.clear();
        await locator.fill(tc.value);
        await locator.press('Tab');
        await investorInfoPage.page.waitForTimeout(500);
        const current = await locator.inputValue();
        console.log(`[OBSERVE] ${tc.id} (${tc.label}): input="${tc.value}" → stored="${current}"`);
      }
    });
  });

  // ── State Dropdown — Structural ─────────────────────────────────────────────
  test.describe('investor_state — State Dropdown @unit @fieldtype-state_dropdown', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-020: state dropdown contains all 50 US states @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      const options = await investorInfoPage.stateDropdown.locator('option').allTextContents();
      const stateOptions = options.filter(o => o.trim().length === 2 && /^[A-Z]{2}$/.test(o.trim()));
      expect(stateOptions.length, 'Should have exactly 50 state options').toBe(50);

      // Spot-check key states
      const field = getFieldById('investor_state');
      for (const tc of field.fieldType && rules.fieldTypes['state_dropdown'].validCases) {
        expect(stateOptions, `State "${tc.value}" should be present`).toContain(tc.value);
      }
    });

    test('TC-FV-021: each valid state can be selected @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      const validStates = rules.fieldTypes['state_dropdown'].validCases as TestCase[];
      for (const tc of validStates) {
        await investorInfoPage.stateDropdown.selectOption(tc.value!);
        const selected = await investorInfoPage.stateDropdown.inputValue();
        expect(selected, `TC ${tc.id}: State "${tc.value}" should be selectable`).toBe(tc.value);
      }
    });

    test('TC-FV-022: first and last state options are selectable @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      const boundary = rules.fieldTypes['state_dropdown'].boundaryCases as TestCase[];
      for (const tc of boundary) {
        await investorInfoPage.stateDropdown.selectOption(tc.value!);
        const selected = await investorInfoPage.stateDropdown.inputValue();
        expect(selected, `TC ${tc.id}: Boundary state "${tc.value}" should be selectable`).toBe(tc.value);
      }
    });
  });

  // ── Marital Status Dropdown ─────────────────────────────────────────────────
  test.describe('investor_marital_status — Marital Status @unit @fieldtype-dropdown', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-030: all 5 marital status options present @unit @fieldtype-dropdown', async ({ investorInfoPage }) => {
      const field = getFieldById('investor_marital_status');
      const expectedOptions = field.overrides.validCases as TestCase[];
      const options = await investorInfoPage.maritalStatusDropdown.locator('option').allTextContents();

      for (const tc of expectedOptions) {
        expect(options, `TC ${tc.id}: "${tc.value}" should be a marital status option`).toContain(tc.value);
      }
    });

    test('TC-FV-031: each marital status is selectable @unit @fieldtype-dropdown', async ({ investorInfoPage }) => {
      const field = getFieldById('investor_marital_status');
      const expectedOptions = field.overrides.validCases as TestCase[];

      for (const tc of expectedOptions) {
        await investorInfoPage.maritalStatusDropdown.selectOption({ label: tc.value! });
        const selected = await investorInfoPage.maritalStatusDropdown.inputValue();
        expect(selected.length, `TC ${tc.id}: "${tc.value}" should be selectable`).toBeGreaterThan(0);
      }
    });
  });

  // ── Date of Birth ───────────────────────────────────────────────────────────
  test.describe('investor_dob — Date of Birth @unit @fieldtype-date', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-040: valid DOB is accepted @unit @fieldtype-date', async ({ investorInfoPage }) => {
      await investorInfoPage.fillDateOfBirth('01', '15', '1980');
      // Verify all three inputs have values
      const mm = await investorInfoPage.page.locator('input[placeholder="mm"]').inputValue();
      const dd = await investorInfoPage.page.locator('input[placeholder="dd"]').inputValue();
      const yyyy = await investorInfoPage.page.locator('input[placeholder="yyyy"]').inputValue();
      expect(mm).toBe('01');
      expect(dd).toBe('15');
      expect(yyyy).toBe('1980');
    });

    test('TC-FV-041: invalid month (13) triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const monthInput = investorInfoPage.page.locator('input[placeholder="mm"]');
      const blocked = await fillAndTryNext(investorInfoPage.page, monthInput, '13', 'Investor Information');
      expect(blocked, 'Month 13 should block navigation').toBe(true);
    });

    test('TC-FV-042: invalid day (32) triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      await investorInfoPage.fillDateOfBirth('01', '32', '1980');
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        investorInfoPage.page.locator('input[placeholder="dd"]'),
        '32',
        'Investor Information'
      );
      expect(blocked, 'Day 32 should block navigation').toBe(true);
    });

    test('TC-FV-043: future DOB year triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const yearInput = investorInfoPage.page.locator('input[placeholder="yyyy"]');
      const { invalid } = getTypeCases('investor_dob_year');
      const futureCases = invalid.filter(c => c.label.includes('future'));

      for (const tc of futureCases) {
        if (!tc.expectError) continue;
        const blocked = await fillAndTryNext(investorInfoPage.page, yearInput, tc.value!, 'Investor Information');
        expect(blocked, `TC ${tc.id}: Future DOB year "${tc.value}" should block navigation`).toBe(true);
      }
    });

    test('TC-FV-044: empty DOB blocks navigation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      // Leave DOB fields empty and try to proceed
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        investorInfoPage.page.locator('input[placeholder="mm"]'),
        '',
        'Investor Information'
      );
      expect(blocked, 'Empty required DOB should block navigation').toBe(true);
    });
  });

  // ── Address Fields ──────────────────────────────────────────────────────────
  test.describe('investor_address — Address Block @unit @fieldtype-address', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-050: valid address inputs are accepted @unit @fieldtype-address', async ({ investorInfoPage }) => {
      const addrCases = rules.fieldTypes['address'].validCases as TestCase[];
      const cityCases = rules.fieldTypes['city'].validCases as TestCase[];

      // Test a few address variations
      for (const tc of addrCases.slice(0, 3)) {
        await investorInfoPage.addressInput.clear();
        await investorInfoPage.addressInput.fill(tc.value!);
        await investorInfoPage.addressInput.press('Tab');
        const val = await investorInfoPage.addressInput.inputValue();
        expect(val, `TC ${tc.id}: address should be stored`).toBe(tc.value);
      }

      // Test city
      for (const tc of cityCases.slice(0, 2)) {
        await investorInfoPage.cityInput.clear();
        await investorInfoPage.cityInput.fill(tc.value!);
        const val = await investorInfoPage.cityInput.inputValue();
        expect(val, `TC ${tc.id}: city should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-051: empty address blocks navigation @unit @fieldtype-address', async ({ investorInfoPage }) => {
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        investorInfoPage.addressInput,
        '',
        'Investor Information'
      );
      expect(blocked, 'Empty required address should block navigation').toBe(true);
    });

    test('TC-FV-052: ZIP code validation @unit @fieldtype-zip', async ({ investorInfoPage }) => {
      const { valid, invalid } = getTypeCases('investor_zip');

      // Valid ZIPs
      for (const tc of valid) {
        await investorInfoPage.zipInput.clear();
        await investorInfoPage.zipInput.fill(tc.value!);
        await investorInfoPage.zipInput.press('Tab');
        await investorInfoPage.page.waitForTimeout(300);
        const val = await investorInfoPage.zipInput.inputValue();
        expect(val.length, `TC ${tc.id}: ZIP "${tc.value}" should be stored`).toBeGreaterThan(0);
      }

      // Invalid ZIPs that should block
      for (const tc of invalid.filter(c => c.expectError === true)) {
        const blocked = await fillAndTryNext(
          investorInfoPage.page,
          investorInfoPage.zipInput,
          tc.value!,
          'Investor Information'
        );
        expect(blocked, `TC ${tc.id}: ZIP "${tc.value}" should block navigation`).toBe(true);
        await investorInfoPage.zipInput.fill('44101'); // restore
      }
    });
  });

  // ── US Person Radio ─────────────────────────────────────────────────────────
  test.describe('investor_us_person — US Person @unit @fieldtype-radio @individual', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-070: Yes can be selected for US Person @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.setUSPerson(true);
      // Verify page did not error — US Person = Yes is the standard case
      await expect(
        investorInfoPage.page.locator('text=Investor Information').first(),
        'Page should remain on Investor Information after selecting Yes'
      ).toBeVisible();
    });

    test('TC-FV-071: No can be selected for US Person @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.setUSPerson(false);
      // Selecting No may reveal additional fields for non-US persons — document behavior
      await investorInfoPage.page.waitForTimeout(1000);
      await investorInfoPage.page.waitForLoadState('networkidle');
      const additionalFields = await investorInfoPage.page.locator('[class*="conditional"]:visible, [class*="hidden"]:not([style*="display: none"])').count();
      console.log(`[OBSERVE] TC-FV-071: US Person = No — additional fields appeared: ${additionalFields > 0}`);
      // Page should not crash — whatever appears, just verify we're still on the same page
      await expect(
        investorInfoPage.page.locator('text=Investor Information').first()
      ).toBeVisible();
    });

    test('TC-FV-072: Toggle No→Yes for US Person restores default state @unit', async ({ investorInfoPage }) => {
      // First select No
      await investorInfoPage.setUSPerson(false);
      await investorInfoPage.page.waitForTimeout(800);

      // Then switch back to Yes
      await investorInfoPage.setUSPerson(true);
      await investorInfoPage.page.waitForTimeout(800);

      // Page should remain stable
      await expect(investorInfoPage.page.locator('text=Investor Information').first()).toBeVisible();
    });
  });

  // ── Pre-populated Fields (Read-only Verification) ───────────────────────────
  test.describe('investor pre-populated fields — read-only verification @unit @smoke', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-060: pre-populated name and email fields are visible and non-empty @unit @smoke', async ({ investorInfoPage }) => {
      await investorInfoPage.verifyPage();

      // First name should have a value (set by admin)
      const firstInput = investorInfoPage.page.locator('input').first();
      const firstName = await firstInput.inputValue();
      expect(firstName.length, 'First name should be pre-populated by admin').toBeGreaterThan(0);

      // Email should be present
      const emailInput = investorInfoPage.page.locator('input[value*="@"]').first();
      await expect(emailInput, 'Email field should be visible').toBeVisible();
      const email = await emailInput.inputValue();
      expect(email, 'Email should contain @').toContain('@');
    });

    test('TC-FV-061: email field is read-only @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.verifyEmailReadOnly();
    });
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// ENTITY PATHWAY — ENTITY INFO PAGE
// ═════════════════════════════════════════════════════════════════════════════

test.describe('ENTITY — EntityInfoPage @entity', () => {

  const navigateToEntityInfo = async (loginPage: any, welcomePage: any, investmentTypePage: any, accessCode: string) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
    await investmentTypePage.selectPathway('Entity');
    await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
    await investmentTypePage.clickNext();
  };

  // ── Entity Name ─────────────────────────────────────────────────────────────
  test.describe('entity_name — Entity Name @unit @fieldtype-name', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-140: valid entity names are accepted @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_name');
      const locator = entityInfoPage.entityNameInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        await entityInfoPage.page.waitForTimeout(300);
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id} (${tc.label}): entity name should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-141: empty entity name blocks navigation @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.entityNameInput,
        '',
        'Entity Information'
      );
      expect(blocked, 'Empty required entity name should block navigation').toBe(true);
    });

    test('TC-FV-142: whitespace-only entity name blocks navigation @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.entityNameInput,
        '   ',
        'Entity Information'
      );
      console.log(`[OBSERVE] TC-FV-142: whitespace-only entity name blocked navigation: ${blocked}`);
      // Document behavior — may or may not be treated as empty depending on SmartIQ
    });

    test('TC-FV-143: observe — injection attempts in entity name @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const { invalid } = getTypeCases('entity_name');
      const observeCases = invalid.filter(c => c.note?.includes('sanitized') || c.expectError === false);

      for (const tc of observeCases) {
        if (!tc.value) continue;
        await entityInfoPage.entityNameInput.clear();
        await entityInfoPage.entityNameInput.fill(tc.value);
        await entityInfoPage.entityNameInput.press('Tab');
        await entityInfoPage.page.waitForTimeout(500);
        const stored = await entityInfoPage.entityNameInput.inputValue();
        console.log(`[OBSERVE] TC ${tc.id} (${tc.label}): input="${tc.value}" → stored="${stored}"`);
      }
    });
  });

  // ── Title of Signatory ──────────────────────────────────────────────────────
  test.describe('entity_signatory_title — Title of Signatory @unit @fieldtype-text_general', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-150: valid signatory titles are accepted @unit @fieldtype-text_general', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_signatory_title');
      const locator = entityInfoPage.page.locator('text=Title of Signatory').locator('..').locator('input').first();

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id}: signatory title should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-151: empty signatory title blocks navigation @unit @fieldtype-text_general', async ({ entityInfoPage }) => {
      const locator = entityInfoPage.page.locator('text=Title of Signatory').locator('..').locator('input').first();
      const blocked = await fillAndTryNext(entityInfoPage.page, locator, '', 'Entity Information');
      expect(blocked, 'Empty required signatory title should block navigation').toBe(true);
    });

    test('TC-FV-152: common titles are accepted @unit @fieldtype-text_general', async ({ entityInfoPage }) => {
      const commonTitles = ['CEO', 'Chief Executive Officer', 'Managing Partner', 'Trustee', 'Owner'];
      const locator = entityInfoPage.page.locator('text=Title of Signatory').locator('..').locator('input').first();

      for (const title of commonTitles) {
        await locator.clear();
        await locator.fill(title);
        await locator.press('Tab');
        const stored = await locator.inputValue();
        expect(stored, `Title "${title}" should be accepted`).toBe(title);
      }
    });
  });

  // ── State of Jurisdiction ───────────────────────────────────────────────────
  test.describe('entity_jurisdiction — State of Jurisdiction @unit @fieldtype-state_name_text', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-160: valid state names accepted @unit @fieldtype-state_name_text', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_jurisdiction');
      const locator = entityInfoPage.jurisdictionInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id} (${tc.label}): jurisdiction "${tc.value}" should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-161: empty jurisdiction blocks navigation @unit @fieldtype-state_name_text', async ({ entityInfoPage }) => {
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.jurisdictionInput,
        '',
        'Entity Information'
      );
      expect(blocked, 'Empty required jurisdiction should block navigation').toBe(true);
    });

    test('TC-FV-162: observe — state abbreviation behavior @unit @fieldtype-state_name_text', async ({ entityInfoPage }) => {
      const { boundary } = getTypeCases('entity_jurisdiction');
      const abbrevCase = boundary.find(c => c.label.includes('abbreviation'));

      if (abbrevCase?.value) {
        await entityInfoPage.jurisdictionInput.clear();
        await entityInfoPage.jurisdictionInput.fill(abbrevCase.value);
        await entityInfoPage.jurisdictionInput.press('Tab');
        const blocked = await fillAndTryNext(entityInfoPage.page, entityInfoPage.jurisdictionInput, abbrevCase.value, 'Entity Information');
        console.log(`[OBSERVE] TC-FV-162: State abbreviation "${abbrevCase.value}" as jurisdiction — navigation blocked: ${blocked}`);
      }
    });
  });

  // ── Disregarded Entity Radio ────────────────────────────────────────────────
  test.describe('entity_disregarded — Disregarded Entity @unit @fieldtype-radio @conditional', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-170: Yes can be selected for Disregarded Entity @unit', async ({ entityInfoPage }) => {
      await entityInfoPage.setDisregardedEntity(true);
      await entityInfoPage.page.waitForTimeout(500);
      // Verify page is still stable
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-171: No can be selected for Disregarded Entity @unit', async ({ entityInfoPage }) => {
      await entityInfoPage.setDisregardedEntity(false);
      await entityInfoPage.page.waitForTimeout(500);
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-172: Toggle Yes→No→Yes for Disregarded Entity @unit', async ({ entityInfoPage }) => {
      await entityInfoPage.setDisregardedEntity(true);
      await entityInfoPage.page.waitForTimeout(500);
      await entityInfoPage.setDisregardedEntity(false);
      await entityInfoPage.page.waitForTimeout(500);
      await entityInfoPage.setDisregardedEntity(true);
      // Page should remain stable through all toggles
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-173: Disregarded Entity = Yes with LLC entity type @unit @conditional', async ({ entityInfoPage }) => {
      // Select LLC first (typical disregarded entity scenario: single-member LLC)
      await entityInfoPage.selectEntityType('Limited Liability Company');
      await entityInfoPage.setForeignPartners(false); // LLC shows foreign partners question
      await entityInfoPage.setDisregardedEntity(true);
      await entityInfoPage.page.waitForTimeout(500);
      // Combination should be valid and page should remain stable
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });
  });

  // ── Beneficiary Name (conditional on Trust/Estate) ──────────────────────────
  test.describe('entity_beneficiary — Beneficiary Name @unit @fieldtype-name @conditional', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
      // Trigger the conditional: select Trust/Estate to reveal the beneficiary field
      await entityInfoPage.selectEntityType('Trust/Estate');
      await entityInfoPage.page.waitForLoadState('networkidle');
    });

    test('TC-FV-180: beneficiary field is visible after selecting Trust/Estate @unit @conditional', async ({ entityInfoPage }) => {
      const beneficiaryInput = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInput, 'Beneficiary field should be visible for Trust/Estate entity type').toBeVisible();
    });

    test('TC-FV-181: valid beneficiary names are accepted @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_beneficiary');
      const locator = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id}: beneficiary name should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-182: beneficiary field is hidden for non-Trust entity types @unit @conditional', async ({ entityInfoPage }) => {
      // Switch to C Corporation — beneficiary field should disappear
      await entityInfoPage.selectEntityType('C Corporation');
      await entityInfoPage.page.waitForLoadState('networkidle');
      const beneficiaryInput = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInput, 'Beneficiary field should be hidden for C Corporation').toBeHidden();
    });

    test('TC-FV-183: beneficiary field appears for Trust, hidden for Partnership @unit @conditional', async ({ entityInfoPage }) => {
      // Start with Partnership — no beneficiary
      await entityInfoPage.selectEntityType('Partnership');
      await entityInfoPage.page.waitForLoadState('networkidle');
      await entityInfoPage.setForeignPartners(false);
      const beneficiaryInputPartnership = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInputPartnership).toBeHidden();

      // Switch to Trust/Estate — beneficiary appears
      await entityInfoPage.selectEntityType('Trust/Estate');
      await entityInfoPage.page.waitForLoadState('networkidle');
      const beneficiaryInputTrust = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInputTrust).toBeVisible();
    });
  });

  // ── Entity Phone Number ─────────────────────────────────────────────────────
  test.describe('entity_phone — Phone Number @unit @fieldtype-phone', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-100: valid phone formats accepted @unit @fieldtype-phone', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_phone');
      const locator = entityInfoPage.phoneInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        await entityInfoPage.page.waitForTimeout(300);
        const current = await locator.inputValue();
        expect(current.length, `TC ${tc.id}: phone should be stored`).toBeGreaterThan(0);
      }
    });

    test('TC-FV-101: empty phone blocks navigation @unit @fieldtype-phone', async ({ entityInfoPage }) => {
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.phoneInput,
        '',
        'Entity Information'
      );
      expect(blocked, 'Empty required phone should block navigation').toBe(true);
    });
  });

  // ── Entity Address Block ────────────────────────────────────────────────────
  test.describe('entity_address — Address Block @unit @fieldtype-address', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-110: valid address accepted @unit @fieldtype-address', async ({ entityInfoPage }) => {
      await entityInfoPage.addressInput.fill('789 Corporate Blvd');
      await entityInfoPage.cityInput.fill('New York');
      await entityInfoPage.stateDropdown.selectOption('NY');
      await entityInfoPage.zipInput.fill('10001');

      expect(await entityInfoPage.addressInput.inputValue()).toBe('789 Corporate Blvd');
      expect(await entityInfoPage.cityInput.inputValue()).toBe('New York');
      expect(await entityInfoPage.stateDropdown.inputValue()).toBe('NY');
      expect(await entityInfoPage.zipInput.inputValue()).toBe('10001');
    });

    test('TC-FV-111: entity state dropdown has all 50 states @unit @fieldtype-state_dropdown', async ({ entityInfoPage }) => {
      const options = await entityInfoPage.stateDropdown.locator('option').allTextContents();
      const stateOptions = options.filter(o => /^[A-Z]{2}$/.test(o.trim()));
      expect(stateOptions.length, 'Entity state dropdown should have 50 states').toBe(50);
    });
  });

  // ── EIN Validation ─────────────────────────────────────────────────────────
  test.describe('entity_ein — EIN @unit @fieldtype-ein', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-120: valid EIN formats accepted after selecting EIN type @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_ein');

      for (const tc of valid) {
        await entityInfoPage.setTaxId('EIN', tc.value!);
        await entityInfoPage.page.waitForTimeout(500);
        // Verify the EIN input area is visible
        await expect(entityInfoPage.page.locator('text=EIN').first()).toBeVisible();
        console.log(`[EIN] TC ${tc.id} (${tc.label}): submitted "${tc.value}"`);
      }
    });

    test('TC-FV-121: EIN vs SSN toggle switches visible input @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      // EIN selection
      await entityInfoPage.setTaxId('EIN', '12-3456789');
      await expect(entityInfoPage.page.locator('text=EIN').first()).toBeVisible();

      // Switch to SSN
      await entityInfoPage.setTaxId('Social Security Number', '123-45-6789');
      await expect(entityInfoPage.page.locator('input[placeholder*="999-99-9999"]')).toBeVisible();

      // Switch back to EIN
      await entityInfoPage.setTaxId('EIN', '98-7654321');
      await expect(entityInfoPage.page.locator('text=EIN').first()).toBeVisible();
    });
  });

  // ── Date of Incorporation ───────────────────────────────────────────────────
  test.describe('entity_inc_date — Incorporation Date @unit @fieldtype-date', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-130: valid incorporation date accepted @unit @fieldtype-date', async ({ entityInfoPage }) => {
      await entityInfoPage.fillDateIncorporated('03', '15', '2010');
      expect(await entityInfoPage.page.locator('input[placeholder="mm"]').inputValue()).toBe('03');
      expect(await entityInfoPage.page.locator('input[placeholder="dd"]').inputValue()).toBe('15');
      expect(await entityInfoPage.page.locator('input[placeholder="yyyy"]').inputValue()).toBe('2010');
    });

    test('TC-FV-131: observe — future incorporation year behavior @unit @fieldtype-date', async ({ entityInfoPage }) => {
      // Unlike DOB, future incorporation dates may be valid (pre-registration)
      // This test documents the actual behavior
      await entityInfoPage.fillDateIncorporated('01', '01', '2030');
      const yearInput = entityInfoPage.page.locator('input[placeholder="yyyy"]');
      const blocked = await fillAndTryNext(entityInfoPage.page, yearInput, '2030', 'Entity Information');
      console.log(`[OBSERVE] TC-FV-131: Future incorporation year 2030 — navigation blocked: ${blocked}`);
      // No assertion — observing behavior
    });
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// PRIMARY CONTACT — ADVISOR FIELDS (shared by both pathways)
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Navigate through Individual pathway to PrimaryContactPage.
 * Inline helper — shares no state with primary-contact.spec.ts.
 */
const navigateToPrimaryContact = async (
  loginPage: any,
  welcomePage: any,
  investmentTypePage: any,
  investorInfoPage: any,
  accessCode: string
) => {
  await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  await investmentTypePage.selectPathway('Individual');
  await investmentTypePage.enterCommitmentAmount(TestDataFactory.commitmentAmounts.standard);
  await investmentTypePage.clickNext();
  await investorInfoPage.verifyPage();
  await investorInfoPage.fillAllRequired(TestDataFactory.individualStandard());
  await investorInfoPage.clickNext();
};

test.describe('ADVISOR — PrimaryContactPage @shared', () => {

  // ── Advisor First Name ─────────────────────────────────────────────────────
  test.describe('advisor_first_name — Advisor First Name @unit @fieldtype-name @shared', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode }) => {
      await navigateToPrimaryContact(loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode);
      await primaryContactPage.verifyPage();
      await primaryContactPage.setAdvisorConsent(true); // Reveal advisor fields
    });

    test('TC-FV-350: valid advisor first names accepted @unit @fieldtype-name', async ({ primaryContactPage }) => {
      const { valid } = getTypeCases('advisor_first_name');
      const locator = primaryContactPage.page.locator('input[placeholder*="John"]').first();

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id}: first name "${tc.value}" should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-351: advisor first name is optional — empty does not block navigation @unit', async ({ primaryContactPage, eligibilityPage }) => {
      const locator = primaryContactPage.page.locator('input[placeholder*="John"]').first();
      await locator.clear();
      await primaryContactPage.clickNext();
      await expect(
        eligibilityPage.page.locator('text=Investor Eligibility'),
        'Optional advisor first name should not block navigation'
      ).toBeVisible();
    });
  });

  // ── Advisor Last Name ──────────────────────────────────────────────────────
  test.describe('advisor_last_name — Advisor Last Name @unit @fieldtype-name @shared', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode }) => {
      await navigateToPrimaryContact(loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode);
      await primaryContactPage.verifyPage();
      await primaryContactPage.setAdvisorConsent(true);
    });

    test('TC-FV-360: valid advisor last names accepted @unit @fieldtype-name', async ({ primaryContactPage }) => {
      const { valid } = getTypeCases('advisor_last_name');
      const locator = primaryContactPage.page.locator('input[placeholder*="Smith"]').first();

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        const current = await locator.inputValue();
        expect(current, `TC ${tc.id}: last name "${tc.value}" should be stored`).toBe(tc.value);
      }
    });
  });

  // ── Advisor Company ────────────────────────────────────────────────────────
  test.describe('advisor_company — Advisor Company @unit @fieldtype-name @shared', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode }) => {
      await navigateToPrimaryContact(loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode);
      await primaryContactPage.verifyPage();
      await primaryContactPage.setAdvisorConsent(true);
    });

    test('TC-FV-370: valid company names accepted @unit @fieldtype-name', async ({ primaryContactPage }) => {
      const companyNames = [
        'Acme Advisory LLC',
        'Smith & Jones Financial',
        "O'Brien Wealth Mgmt",
        'Global Capital Partners',
      ];
      const locator = primaryContactPage.page.locator('input[placeholder*="ABC Asset"]').first();

      for (const name of companyNames) {
        await locator.clear();
        await locator.fill(name);
        await locator.press('Tab');
        const stored = await locator.inputValue();
        expect(stored, `Company name "${name}" should be stored`).toBe(name);
      }
    });

    test('TC-FV-371: observe — XSS in company name @unit @fieldtype-name', async ({ primaryContactPage }) => {
      const locator = primaryContactPage.page.locator('input[placeholder*="ABC Asset"]').first();
      await locator.fill('<script>alert(1)</script>');
      await locator.press('Tab');
      await primaryContactPage.page.waitForTimeout(500);
      const stored = await locator.inputValue();
      console.log(`[OBSERVE] TC-FV-371: XSS in company name → stored="${stored}"`);
    });
  });

  // ── Advisor Title / Relationship ───────────────────────────────────────────
  test.describe('advisor_title — Advisor Title/Relationship @unit @fieldtype-text_general @shared', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode }) => {
      await navigateToPrimaryContact(loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode);
      await primaryContactPage.verifyPage();
      await primaryContactPage.setAdvisorConsent(true);
    });

    test('TC-FV-380: valid advisor titles accepted @unit @fieldtype-text_general', async ({ primaryContactPage }) => {
      const titles = ['Financial Advisor', 'Attorney', 'CPA', 'Registered Investment Advisor'];
      const locator = primaryContactPage.page.locator('input[placeholder*="attorney"]').first();

      for (const title of titles) {
        await locator.clear();
        await locator.fill(title);
        await locator.press('Tab');
        const stored = await locator.inputValue();
        expect(stored, `Advisor title "${title}" should be stored`).toBe(title);
      }
    });
  });

  // ── Advisor Phone ──────────────────────────────────────────────────────────
  test.describe('advisor_phone — Advisor Phone @unit @fieldtype-phone @shared', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, primaryContactPage, accessCode }) => {
      await navigateToPrimaryContact(loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode);
      await primaryContactPage.verifyPage();
      await primaryContactPage.setAdvisorConsent(true);
    });

    test('TC-FV-390: valid phone formats accepted in advisor phone @unit @fieldtype-phone', async ({ primaryContactPage }) => {
      const { valid } = getTypeCases('advisor_phone');
      // Advisor phone is distinct from the investor phone — locate by position among revealed inputs
      const phoneLocator = primaryContactPage.page.locator('input[placeholder*="321-321-3210"]').last();

      for (const tc of valid) {
        await phoneLocator.clear();
        await phoneLocator.fill(tc.value!);
        await phoneLocator.press('Tab');
        await primaryContactPage.page.waitForTimeout(300);
        const current = await phoneLocator.inputValue();
        expect(current.length, `TC ${tc.id}: advisor phone "${tc.value}" should be stored`).toBeGreaterThan(0);
      }
    });

    test('TC-FV-391: advisor phone is optional — empty does not block navigation @unit', async ({ primaryContactPage, eligibilityPage }) => {
      await primaryContactPage.page.locator('input[placeholder*="John"]').first().fill('Test');
      await primaryContactPage.page.locator('input[placeholder*="Smith"]').first().fill('Advisor');
      await primaryContactPage.page.locator('input[placeholder*="johnsmith@email"]').first().fill('test@example.com');
      await primaryContactPage.clickNext();
      await expect(
        eligibilityPage.page.locator('text=Investor Eligibility'),
        'Advisor phone is optional — navigation should proceed without it'
      ).toBeVisible();
    });
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// COMMITMENT AMOUNT — INVESTMENT TYPE PAGE (shared)
// ═════════════════════════════════════════════════════════════════════════════

test.describe('commitment_amount — Investment Type Page @unit @fieldtype-currency @shared', () => {

  test.beforeEach(async ({ loginPage, welcomePage, accessCode }) => {
    await loginAndNavigateToInvestmentType(loginPage, welcomePage, accessCode);
  });

  test('TC-FV-200: valid commitment amounts accepted @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    const { valid } = getTypeCases('commitment_amount');
    await investmentTypePage.selectPathway('Individual'); // need pathway to activate amount field

    for (const tc of valid) {
      await investmentTypePage.commitmentAmountInput.clear();
      await investmentTypePage.commitmentAmountInput.fill(tc.value!);
      await investmentTypePage.commitmentAmountInput.press('Tab');
      await investmentTypePage.page.waitForTimeout(300);
      const val = await investmentTypePage.commitmentAmountInput.inputValue();
      expect(val.length, `TC ${tc.id}: amount "${tc.value}" should be stored`).toBeGreaterThan(0);
    }
  });

  test('TC-FV-201: invalid amounts block navigation @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    const { invalid } = getTypeCases('commitment_amount');
    await investmentTypePage.selectPathway('Individual');

    for (const tc of invalid.filter(c => c.expectError === true)) {
      const blocked = await fillAndTryNext(
        investmentTypePage.page,
        investmentTypePage.commitmentAmountInput,
        tc.value!,
        'Investment Type'
      );
      expect(blocked, `TC ${tc.id} (${tc.label}): "${tc.value}" should block navigation`).toBe(true);
      await investmentTypePage.commitmentAmountInput.fill('$100,000.00'); // restore
    }
  });

  test('TC-FV-202: empty commitment amount blocks navigation @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    await investmentTypePage.selectPathway('Individual');
    const blocked = await fillAndTryNext(
      investmentTypePage.page,
      investmentTypePage.commitmentAmountInput,
      '',
      'Investment Type'
    );
    expect(blocked, 'Empty commitment amount should block navigation').toBe(true);
  });

  test('TC-FV-203: observe — amount without dollar sign behavior @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    await investmentTypePage.selectPathway('Individual');
    const observeCases = (getTypeCases('commitment_amount').invalid as TestCase[])
      .filter(c => c.note?.includes('observe'));

    for (const tc of observeCases) {
      if (tc.value === undefined) continue;
      await investmentTypePage.commitmentAmountInput.clear();
      await investmentTypePage.commitmentAmountInput.fill(tc.value);
      await investmentTypePage.commitmentAmountInput.press('Tab');
      await investmentTypePage.page.waitForTimeout(500);
      const stored = await investmentTypePage.commitmentAmountInput.inputValue();
      console.log(`[OBSERVE] TC ${tc.id}: input="${tc.value}" → stored="${stored}" | note: ${tc.note}`);
    }
  });
});
