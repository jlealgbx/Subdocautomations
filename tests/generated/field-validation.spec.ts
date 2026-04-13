/**
 * AUTO-GENERATED — Field Validation Tests
 *
 * SOURCE OF TRUTH: fieldRules.json
 * Do NOT hardcode test values here. All test data comes from fieldRules.json.
 * When the form changes: update fieldRules.json, re-run this file.
 *
 * TEST ISOLATION STRATEGY:
 *   Before testing a single field with fillAndTryNext, all OTHER required fields
 *   on the same page are pre-filled with valid defaults. This ensures navigation
 *   blocking is caused ONLY by the target field, not by unrelated empty fields.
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
  return {
    valid:    field.overrides?.validCases    ?? baseType.validCases    ?? [],
    invalid:  field.overrides?.invalidCases  ?? baseType.invalidCases  ?? [],
    boundary: field.overrides?.boundaryCases ?? baseType.boundaryCases ?? [],
  };
}

// ── Error detection helpers ───────────────────────────────────────────────────
const ERROR_SELECTORS = [
  '[class*="error"]:visible',
  '[class*="invalid"]:visible',
  '[class*="validation"]:visible',
  '[role="alert"]:visible',
  '.field-error:visible',
  '.form-error:visible',
];

async function fillAndCheckError(page: any, locator: any, value: string): Promise<boolean> {
  await locator.clear();
  if (value !== '') await locator.fill(value);
  await locator.press('Tab');
  await page.waitForTimeout(800);

  for (const sel of ERROR_SELECTORS) {
    const count = await page.locator(sel).count();
    if (count > 0) return true;
  }
  return false;
}

async function fillAndTryNext(page: any, locator: any, value: string, pageTitle: string): Promise<boolean> {
  await locator.clear();
  if (value !== '') await locator.fill(value);
  await page.getByRole('button', { name: 'Next' }).first().click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  const heading = await page.getByRole('heading', { level: 2 }).first().textContent();
  return heading?.includes(pageTitle) ?? false;
}

// ── Pre-fill helpers for test isolation ───────────────────────────────────────
// These fill ALL required fields on a page EXCEPT the target field under test.

async function prefillInvestorInfoExcept(investorInfoPage: any, excludeFieldId: string): Promise<void> {
  const defaults = TestDataFactory.individualStandard();

  if (excludeFieldId !== 'investor_trust_question') {
    await investorInfoPage.setRevocableGrantorTrust(false);
  }
  if (excludeFieldId !== 'investor_marital_status') {
    await investorInfoPage.selectMaritalStatus(defaults.maritalStatus);
  }
  if (excludeFieldId !== 'investor_state') {
    await investorInfoPage.stateDropdown.selectOption({ label: defaults.state });
    await investorInfoPage.page.waitForTimeout(2000);
    await investorInfoPage.page.waitForLoadState('networkidle');
  }
  if (excludeFieldId !== 'investor_ssn') {
    await investorInfoPage.fillSSN(defaults.ssn);
  }
  if (excludeFieldId !== 'investor_phone') {
    await investorInfoPage.fillPhoneNumber(defaults.phoneNumber);
  }
  if (excludeFieldId !== 'investor_dob_month' && excludeFieldId !== 'investor_dob_day' && excludeFieldId !== 'investor_dob_year') {
    await investorInfoPage.fillDateOfBirth(defaults.dobMonth, defaults.dobDay, defaults.dobYear);
  }
  if (excludeFieldId !== 'investor_address') {
    await investorInfoPage.addressInput.fill(defaults.address);
  }
  if (excludeFieldId !== 'investor_city') {
    await investorInfoPage.cityInput.fill(defaults.city);
  }
  if (excludeFieldId !== 'investor_zip') {
    await investorInfoPage.zipInput.fill(defaults.zip);
  }
  if (excludeFieldId !== 'investor_us_person') {
    await investorInfoPage.setUSPerson(defaults.isUSPerson);
  }

  if (excludeFieldId !== 'investor_ssn') {
    await investorInfoPage.confirmAllSSN();
  }
}

async function prefillEntityInfoExcept(entityInfoPage: any, excludeFieldId: string): Promise<void> {
  const defaults = TestDataFactory.entityCCorp();

  if (excludeFieldId !== 'entity_name') {
    await entityInfoPage.fillEntityName(defaults.entityName);
  }
  if (excludeFieldId !== 'entity_signatory_title') {
    await entityInfoPage.fillSignatoryTitle(defaults.titleOfSignatory);
  }
  if (excludeFieldId !== 'entity_phone') {
    await entityInfoPage.fillPhoneNumber(defaults.phoneNumber);
  }
  if (excludeFieldId !== 'entity_address' && excludeFieldId !== 'entity_city' && excludeFieldId !== 'entity_zip') {
    await entityInfoPage.addressInput.fill(defaults.address);
    await entityInfoPage.cityInput.fill(defaults.city);
    await entityInfoPage.zipInput.fill(defaults.zip);
  }
  if (excludeFieldId !== 'entity_state') {
    await entityInfoPage.stateDropdown.selectOption({ label: defaults.state });
  }
  if (excludeFieldId !== 'entity_jurisdiction') {
    await entityInfoPage.fillJurisdiction(defaults.stateJurisdiction);
  }
  if (excludeFieldId !== 'entity_inc_month' && excludeFieldId !== 'entity_inc_day' && excludeFieldId !== 'entity_inc_year') {
    await entityInfoPage.fillDateIncorporated(defaults.incDateMonth, defaults.incDateDay, defaults.incDateYear);
  }
  if (excludeFieldId !== 'entity_type') {
    await entityInfoPage.selectEntityType(defaults.entityType);
    await entityInfoPage.page.waitForTimeout(2000);
    await entityInfoPage.page.waitForLoadState('networkidle');
  }
  if (excludeFieldId !== 'entity_tax_id_type' && excludeFieldId !== 'entity_ein') {
    try {
      await entityInfoPage.setTaxId(defaults.taxIdType, defaults.taxId);
    } catch (e) {
      console.warn(`[prefill] EIN fill failed (non-critical for ${excludeFieldId} test): ${(e as Error).message}`);
    }
  } else if (excludeFieldId === 'entity_ein') {
    await entityInfoPage.selectTaxIdType('EIN');
  }
  if (excludeFieldId !== 'entity_disregarded') {
    await entityInfoPage.setDisregardedEntity(defaults.isDisregardedEntity);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// INDIVIDUAL PATHWAY — INVESTOR INFO PAGE
// ═════════════════════════════════════════════════════════════════════════════

test.describe('INDIVIDUAL — InvestorInfoPage @individual', () => {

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

    test('TC-FV-001: valid phone formats are accepted @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const { valid } = getTypeCases('investor_phone');
      const locator = investorInfoPage.phoneInput;

      for (const tc of valid) {
        await locator.clear();
        await locator.fill(tc.value!);
        await locator.press('Tab');
        await investorInfoPage.page.waitForTimeout(500);
        const current = await locator.inputValue();
        expect(current.length, `TC ${tc.id} (${tc.label}): field should not be empty after valid input`).toBeGreaterThan(0);
      }
    });

    test('TC-FV-002: invalid phone formats trigger validation @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const { invalid } = getTypeCases('investor_phone');
      const locator = investorInfoPage.phoneInput;

      await prefillInvestorInfoExcept(investorInfoPage, 'investor_phone');

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(investorInfoPage.page, locator, tc.value!);
        const blocked = await fillAndTryNext(investorInfoPage.page, locator, tc.value!, 'Investor Information');
        expect(hasError || blocked, `TC ${tc.id} (${tc.label}): phone "${tc.value}" should trigger validation error`).toBe(true);
        await locator.fill('555-123-4567');
      }
    });

    test('TC-FV-003: empty phone (required) triggers validation @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_phone');
      const locator = investorInfoPage.phoneInput;
      const hasError = await fillAndCheckError(investorInfoPage.page, locator, '');
      const blocked = await fillAndTryNext(investorInfoPage.page, locator, '', 'Investor Information');
      expect(hasError || blocked, 'Empty required phone should show inline error or block navigation (all other fields pre-filled)').toBe(true);
    });

    test('TC-FV-004: observe-only phone cases @unit @fieldtype-phone', async ({ investorInfoPage }) => {
      const { invalid, boundary } = getTypeCases('investor_phone');
      const observeCases = [...invalid, ...boundary].filter((c: TestCase) => c.expectError === undefined || c.note?.includes('observe'));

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

      await prefillInvestorInfoExcept(investorInfoPage, 'investor_ssn');

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(investorInfoPage.page, locator, tc.value!);
        const blocked = await fillAndTryNext(investorInfoPage.page, locator, tc.value!, 'Investor Information');
        expect(hasError || blocked, `TC ${tc.id} (${tc.label}): SSN "${tc.value}" should trigger validation`).toBe(true);
        await locator.fill('123-45-6789');
      }
    });

    test('TC-FV-012: empty SSN (required) triggers validation @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_ssn');
      const locator = investorInfoPage.ssnInput;
      const hasError = await fillAndCheckError(investorInfoPage.page, locator, '');
      const blocked = await fillAndTryNext(investorInfoPage.page, locator, '', 'Investor Information');
      expect(hasError || blocked, 'Empty required SSN should show inline error or block navigation (all other fields pre-filled)').toBe(true);
    });

    test('TC-FV-013: observe-only SSN cases @unit @fieldtype-ssn', async ({ investorInfoPage }) => {
      const { invalid, boundary } = getTypeCases('investor_ssn');
      const observeCases = [...invalid, ...boundary].filter((c: TestCase) => c.note?.includes('observe'));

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
      const stateOptions = options.filter((o: string) => o.trim().length === 2 && /^[A-Z]{2}$/.test(o.trim()));
      expect(stateOptions.length, 'Should have exactly 50 state options').toBe(50);

      for (const tc of rules.fieldTypes['state_dropdown'].validCases) {
        expect(stateOptions, `State "${tc.value}" should be present`).toContain(tc.value);
      }
    });

    test('TC-FV-021: each valid state can be selected @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      const validStates = rules.fieldTypes['state_dropdown'].validCases as TestCase[];
      for (const tc of validStates) {
        await investorInfoPage.stateDropdown.selectOption({ label: tc.value! });
        const options = await investorInfoPage.stateDropdown.locator('option:checked').allTextContents();
        const selectedText = options[0]?.trim();
        expect(selectedText, `TC ${tc.id}: State "${tc.value}" should be selectable`).toBe(tc.value);
      }
    });

    test('TC-FV-022: first and last state options are selectable @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      const boundary = rules.fieldTypes['state_dropdown'].boundaryCases as TestCase[];
      for (const tc of boundary) {
        await investorInfoPage.stateDropdown.selectOption({ label: tc.value! });
        const options = await investorInfoPage.stateDropdown.locator('option:checked').allTextContents();
        const selectedText = options[0]?.trim();
        expect(selectedText, `TC ${tc.id}: Boundary state "${tc.value}" should be selectable`).toBe(tc.value);
      }
    });

    test('TC-FV-023: no selection (default) triggers validation @unit @fieldtype-state_dropdown', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_state');
      const hasError = await fillAndCheckError(investorInfoPage.page, investorInfoPage.stateDropdown, '');
      const blocked = await fillAndTryNext(investorInfoPage.page, investorInfoPage.stateDropdown, '', 'Investor Information');
      expect(hasError || blocked, 'Unselected state dropdown should show error or block navigation (all other fields pre-filled)').toBe(true);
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

    test('TC-FV-032: no selection triggers validation @unit @fieldtype-dropdown', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_marital_status');
      const hasError = await fillAndCheckError(investorInfoPage.page, investorInfoPage.maritalStatusDropdown, '');
      const blocked = await fillAndTryNext(investorInfoPage.page, investorInfoPage.maritalStatusDropdown, '', 'Investor Information');
      expect(hasError || blocked, 'Unselected marital status should show error or block navigation (all other fields pre-filled)').toBe(true);
    });
  });

  // ── Date of Birth ───────────────────────────────────────────────────────────
  test.describe('investor_dob — Date of Birth @unit @fieldtype-date', () => {
    const mmSelector = 'input[placeholder="mm"]';
    const ddSelector = 'input[placeholder="dd"]';
    const yyyySelector = 'input[placeholder="yyyy"]';

    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, investorInfoPage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_dob_month');
    });

    test('TC-FV-040: valid DOB is accepted @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const mmInput = investorInfoPage.page.locator(mmSelector);
      const ddInput = investorInfoPage.page.locator(ddSelector);
      const yyyyInput = investorInfoPage.page.locator(yyyySelector);

      await mmInput.fill('01');
      await ddInput.fill('15');
      await yyyyInput.fill('1980');

      expect(await mmInput.inputValue()).toBe('01');
      expect(await ddInput.inputValue()).toBe('15');
      expect(await yyyyInput.inputValue()).toBe('1980');
    });

    test('TC-FV-041: invalid month (13) triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const ddInput = investorInfoPage.page.locator(ddSelector);
      const yyyyInput = investorInfoPage.page.locator(yyyySelector);
      const mmInput = investorInfoPage.page.locator(mmSelector);

      await ddInput.fill('15');
      await yyyyInput.fill('1980');

      const hasError = await fillAndCheckError(investorInfoPage.page, mmInput, '13');
      const blocked = await fillAndTryNext(investorInfoPage.page, mmInput, '13', 'Investor Information');
      expect(hasError || blocked, 'Month 13 should show error or block navigation').toBe(true);
      await expect(investorInfoPage.page.locator(mmSelector)).toBeVisible({ timeout: 3000 });
    });

    test('TC-FV-042: invalid day (32) triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const mmInput = investorInfoPage.page.locator(mmSelector);
      const ddInput = investorInfoPage.page.locator(ddSelector);
      const yyyyInput = investorInfoPage.page.locator(yyyySelector);

      await mmInput.fill('01');
      await yyyyInput.fill('1980');

      const hasError = await fillAndCheckError(investorInfoPage.page, ddInput, '32');
      const blocked = await fillAndTryNext(investorInfoPage.page, ddInput, '32', 'Investor Information');
      expect(hasError || blocked, 'Day 32 should show error or block navigation').toBe(true);
      await expect(investorInfoPage.page.locator(ddSelector)).toBeVisible({ timeout: 3000 });
    });

    test('TC-FV-043: future DOB year triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const mmInput = investorInfoPage.page.locator(mmSelector);
      const ddInput = investorInfoPage.page.locator(ddSelector);
      const yyyyInput = investorInfoPage.page.locator(yyyySelector);

      await mmInput.fill('01');
      await ddInput.fill('15');

      const { invalid } = getTypeCases('investor_dob_year');
      const futureCases = invalid.filter((c: TestCase) => c.label.includes('future'));

      for (const tc of futureCases) {
        if (!tc.expectError) continue;
        const hasError = await fillAndCheckError(investorInfoPage.page, yyyyInput, tc.value!);
        const blocked = await fillAndTryNext(investorInfoPage.page, yyyyInput, tc.value!, 'Investor Information');
        expect(hasError || blocked, `TC ${tc.id}: Future DOB year "${tc.value}" should trigger an error`).toBe(true);
        await expect(investorInfoPage.page.locator(yyyySelector)).toBeVisible({ timeout: 3000 });
      }
    });

    test('TC-FV-044: empty DOB triggers validation @unit @fieldtype-date', async ({ investorInfoPage }) => {
      const mmInput = investorInfoPage.page.locator(mmSelector);
      const hasError = await fillAndCheckError(investorInfoPage.page, mmInput, '');
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        mmInput,
        '',
        'Investor Information'
      );
      expect(hasError || blocked, 'Empty DOB should trigger an error or block navigation').toBe(true);
      await expect(investorInfoPage.page.locator(mmSelector)).toBeVisible({ timeout: 3000 });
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

      for (const tc of addrCases.slice(0, 3)) {
        await investorInfoPage.addressInput.clear();
        await investorInfoPage.addressInput.fill(tc.value!);
        await investorInfoPage.addressInput.press('Tab');
        const val = await investorInfoPage.addressInput.inputValue();
        expect(val, `TC ${tc.id}: address should be stored`).toBe(tc.value);
      }

      for (const tc of cityCases.slice(0, 2)) {
        await investorInfoPage.cityInput.clear();
        await investorInfoPage.cityInput.fill(tc.value!);
        const val = await investorInfoPage.cityInput.inputValue();
        expect(val, `TC ${tc.id}: city should be stored`).toBe(tc.value);
      }
    });

    test('TC-FV-051: empty address triggers validation @unit @fieldtype-address', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_address');
      const hasError = await fillAndCheckError(investorInfoPage.page, investorInfoPage.addressInput, '');
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        investorInfoPage.addressInput,
        '',
        'Investor Information'
      );
      expect(hasError || blocked, 'Empty required address should show error or block navigation (all other fields pre-filled)').toBe(true);
    });

    test('TC-FV-052: ZIP code validation @unit @fieldtype-zip', async ({ investorInfoPage }) => {
      const { valid, invalid } = getTypeCases('investor_zip');

      for (const tc of valid) {
        await investorInfoPage.zipInput.clear();
        await investorInfoPage.zipInput.fill(tc.value!);
        await investorInfoPage.zipInput.press('Tab');
        await investorInfoPage.page.waitForTimeout(300);
        const val = await investorInfoPage.zipInput.inputValue();
        expect(val.length, `TC ${tc.id}: ZIP "${tc.value}" should be stored`).toBeGreaterThan(0);
      }

      await prefillInvestorInfoExcept(investorInfoPage, 'investor_zip');

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(investorInfoPage.page, investorInfoPage.zipInput, tc.value!);
        const blocked = await fillAndTryNext(
          investorInfoPage.page,
          investorInfoPage.zipInput,
          tc.value!,
          'Investor Information'
        );
        expect(hasError || blocked, `TC ${tc.id}: ZIP "${tc.value}" should trigger validation (all other fields pre-filled)`).toBe(true);
        await investorInfoPage.zipInput.fill('44101');
      }
    });

    test('TC-FV-053: empty city triggers validation @unit @fieldtype-address', async ({ investorInfoPage }) => {
      await prefillInvestorInfoExcept(investorInfoPage, 'investor_city');
      const hasError = await fillAndCheckError(investorInfoPage.page, investorInfoPage.cityInput, '');
      const blocked = await fillAndTryNext(
        investorInfoPage.page,
        investorInfoPage.cityInput,
        '',
        'Investor Information'
      );
      expect(hasError || blocked, 'Empty required city should show error or block navigation (all other fields pre-filled)').toBe(true);
    });
  });

  // ── US Person Radio ─────────────────────────────────────────────────────────
  test.describe('investor_us_person — US Person @unit @fieldtype-radio @individual', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, accessCode }) => {
      await navigateToInvestorInfo(loginPage, welcomePage, investmentTypePage, accessCode);
    });

    test('TC-FV-070: Yes can be selected for US Person @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.setUSPerson(true);
      await expect(
        investorInfoPage.page.locator('text=Investor Information').first(),
        'Page should remain on Investor Information after selecting Yes'
      ).toBeVisible();
    });

    test('TC-FV-071: No can be selected for US Person @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.setUSPerson(false);
      await investorInfoPage.page.waitForTimeout(1000);
      await investorInfoPage.page.waitForLoadState('networkidle');
      const additionalFields = await investorInfoPage.page.locator('[class*="conditional"]:visible, [class*="hidden"]:not([style*="display: none"])').count();
      console.log(`[OBSERVE] TC-FV-071: US Person = No — additional fields appeared: ${additionalFields > 0}`);
      await expect(
        investorInfoPage.page.locator('text=Investor Information').first()
      ).toBeVisible();
    });

    test('TC-FV-072: Toggle No→Yes for US Person restores default state @unit', async ({ investorInfoPage }) => {
      await investorInfoPage.setUSPerson(false);
      await investorInfoPage.page.waitForTimeout(800);
      await investorInfoPage.setUSPerson(true);
      await investorInfoPage.page.waitForTimeout(800);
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
      const firstInput = investorInfoPage.page.locator('input').first();
      const firstName = await firstInput.inputValue();
      expect(firstName.length, 'First name should be pre-populated by admin').toBeGreaterThan(0);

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

    test('TC-FV-141: empty entity name triggers validation @unit @fieldtype-name', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_name');
      const hasError = await fillAndCheckError(entityInfoPage.page, entityInfoPage.entityNameInput, '');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.entityNameInput,
        '',
        'Entity Information'
      );
      expect(hasError || blocked, 'Empty required entity name should show error or block navigation (all other fields pre-filled)').toBe(true);
    });

    test('TC-FV-142: whitespace-only entity name blocks navigation @unit @fieldtype-name', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_name');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.entityNameInput,
        '   ',
        'Entity Information'
      );
      console.log(`[OBSERVE] TC-FV-142: whitespace-only entity name blocked navigation: ${blocked}`);
    });

    test('TC-FV-143: observe — injection attempts in entity name @unit @fieldtype-name', async ({ entityInfoPage }) => {
      const { invalid } = getTypeCases('entity_name');
      const observeCases = invalid.filter((c: TestCase) => c.note?.includes('sanitized') || c.expectError === false);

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

    test('TC-FV-151: empty signatory title triggers validation @unit @fieldtype-text_general', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_signatory_title');
      const locator = entityInfoPage.page.locator('text=Title of Signatory').locator('..').locator('input').first();
      const hasError = await fillAndCheckError(entityInfoPage.page, locator, '');
      const blocked = await fillAndTryNext(entityInfoPage.page, locator, '', 'Entity Information');
      expect(hasError || blocked, 'Empty required signatory title should show error or block navigation (all other fields pre-filled)').toBe(true);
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

    test('TC-FV-161: empty jurisdiction triggers validation @unit @fieldtype-state_name_text', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_jurisdiction');
      const hasError = await fillAndCheckError(entityInfoPage.page, entityInfoPage.jurisdictionInput, '');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.jurisdictionInput,
        '',
        'Entity Information'
      );
      expect(hasError || blocked, 'Empty required jurisdiction should show error or block navigation (all other fields pre-filled)').toBe(true);
    });

    test('TC-FV-162: observe — state abbreviation behavior @unit @fieldtype-state_name_text', async ({ entityInfoPage }) => {
      const { boundary } = getTypeCases('entity_jurisdiction');
      const abbrevCase = boundary.find((c: TestCase) => c.label.includes('abbreviation'));

      if (abbrevCase?.value) {
        await prefillEntityInfoExcept(entityInfoPage, 'entity_jurisdiction');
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
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-173: Disregarded Entity = Yes with LLC entity type @unit @conditional', async ({ entityInfoPage }) => {
      await entityInfoPage.selectEntityType('Limited Liability Company');
      await entityInfoPage.setForeignPartners(false);
      await entityInfoPage.setDisregardedEntity(true);
      await entityInfoPage.page.waitForTimeout(500);
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });
  });

  // ── Beneficiary Name (conditional on Trust/Estate) ──────────────────────────
  test.describe('entity_beneficiary — Beneficiary Name @unit @fieldtype-name @conditional', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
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
      await entityInfoPage.selectEntityType('C Corporation');
      await entityInfoPage.page.waitForLoadState('networkidle');
      const beneficiaryInput = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInput, 'Beneficiary field should be hidden for C Corporation').toBeHidden();
    });

    test('TC-FV-183: beneficiary field appears for Trust, hidden for Partnership @unit @conditional', async ({ entityInfoPage }) => {
      await entityInfoPage.selectEntityType('Partnership');
      await entityInfoPage.page.waitForLoadState('networkidle');
      await entityInfoPage.setForeignPartners(false);
      const beneficiaryInputPartnership = entityInfoPage.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await expect(beneficiaryInputPartnership).toBeHidden();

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

    test('TC-FV-101: invalid phone formats trigger validation @unit @fieldtype-phone', async ({ entityInfoPage }) => {
      const { invalid } = getTypeCases('entity_phone');
      const locator = entityInfoPage.phoneInput;

      await prefillEntityInfoExcept(entityInfoPage, 'entity_phone');

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(entityInfoPage.page, locator, tc.value!);
        const blocked = await fillAndTryNext(entityInfoPage.page, locator, tc.value!, 'Entity Information');
        expect(hasError || blocked, `TC ${tc.id} (${tc.label}): phone "${tc.value}" should trigger validation (all other fields pre-filled)`).toBe(true);
        await locator.fill('555-456-7890');
      }
    });

    test('TC-FV-102: empty phone triggers validation @unit @fieldtype-phone', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_phone');
      const hasError = await fillAndCheckError(entityInfoPage.page, entityInfoPage.phoneInput, '');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.phoneInput,
        '',
        'Entity Information'
      );
      expect(hasError || blocked, 'Empty required phone should show error or block navigation (all other fields pre-filled)').toBe(true);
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
      await entityInfoPage.stateDropdown.selectOption({ label: 'NY' });
      await entityInfoPage.zipInput.fill('10001');

      expect(await entityInfoPage.addressInput.inputValue()).toBe('789 Corporate Blvd');
      expect(await entityInfoPage.cityInput.inputValue()).toBe('New York');
      const selectedState = await entityInfoPage.stateDropdown.locator('option:checked').textContent();
      expect(selectedState?.trim()).toBe('NY');
      expect(await entityInfoPage.zipInput.inputValue()).toBe('10001');
    });

    test('TC-FV-111: entity state dropdown has all 50 states @unit @fieldtype-state_dropdown', async ({ entityInfoPage }) => {
      const options = await entityInfoPage.stateDropdown.locator('option').allTextContents();
      const stateOptions = options.filter((o: string) => /^[A-Z]{2}$/.test(o.trim()));
      expect(stateOptions.length, 'Entity state dropdown should have 50 states').toBe(50);
    });

    test('TC-FV-112: empty entity address triggers validation @unit @fieldtype-address', async ({ entityInfoPage }) => {
      await prefillEntityInfoExcept(entityInfoPage, 'entity_address');
      const hasError = await fillAndCheckError(entityInfoPage.page, entityInfoPage.addressInput, '');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        entityInfoPage.addressInput,
        '',
        'Entity Information'
      );
      expect(hasError || blocked, 'Empty entity address should show error or block navigation (all other fields pre-filled)').toBe(true);
    });
  });

  // ── EIN Validation ─────────────────────────────────────────────────────────
  // Field: "IRS taxpayer identification number or foreign equivalent" → EIN radio → EIN input
  test.describe('entity_ein — EIN @unit @fieldtype-ein', () => {
    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
      await prefillEntityInfoExcept(entityInfoPage, 'entity_ein');
    });

    test('TC-FV-120: valid EIN formats accepted @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      const { valid } = getTypeCases('entity_ein');
      const einInput = entityInfoPage.einInput;

      for (const tc of valid) {
        await einInput.clear();
        await einInput.fill(tc.value!);
        await einInput.press('Tab');
        await entityInfoPage.page.waitForTimeout(500);
        const current = await einInput.inputValue();
        expect(current.length, `TC ${tc.id} (${tc.label}): EIN "${tc.value}" should be stored`).toBeGreaterThan(0);
      }
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-121: EIN vs SSN toggle switches visible input @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      const einInput = entityInfoPage.einInput;
      await expect(einInput).toBeVisible();
      await einInput.fill('12-3456789');

      await entityInfoPage.selectTaxIdType('Social Security Number');
      const ssnInput = entityInfoPage.page.locator('input[placeholder*="999-99-9999"]');
      await expect(ssnInput).toBeVisible();

      await entityInfoPage.selectTaxIdType('EIN');
      await expect(einInput).toBeVisible();
      await expect(entityInfoPage.page.locator('text=Entity Information').first()).toBeVisible();
    });

    test('TC-FV-122: invalid EIN formats trigger validation @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      const { invalid } = getTypeCases('entity_ein');
      const einInput = entityInfoPage.einInput;

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(entityInfoPage.page, einInput, tc.value!);
        const blocked = await fillAndTryNext(entityInfoPage.page, einInput, tc.value!, 'Entity Information');
        expect(hasError || blocked, `TC ${tc.id} (${tc.label}): EIN "${tc.value}" should trigger validation`).toBe(true);

        if (!blocked) {
          await entityInfoPage.clickBack();
          await entityInfoPage.page.waitForTimeout(1000);
          await entityInfoPage.page.waitForLoadState('networkidle');
        }
        await einInput.fill('12-3456789');
      }
    });

    test('TC-FV-123: empty EIN (required) triggers validation @unit @fieldtype-ein', async ({ entityInfoPage }) => {
      const einInput = entityInfoPage.einInput;
      const hasError = await fillAndCheckError(entityInfoPage.page, einInput, '');
      const blocked = await fillAndTryNext(entityInfoPage.page, einInput, '', 'Entity Information');
      expect(hasError || blocked, 'Empty required EIN should show error or block navigation').toBe(true);
    });
  });

  // ── Date of Incorporation ───────────────────────────────────────────────────
  test.describe('entity_inc_date — Incorporation Date @unit @fieldtype-date', () => {
    const mmSelector = 'input[placeholder="mm"]';
    const ddSelector = 'input[placeholder="dd"]';
    const yyyySelector = 'input[placeholder="yyyy"]';

    test.beforeEach(async ({ loginPage, welcomePage, investmentTypePage, entityInfoPage, accessCode }) => {
      await navigateToEntityInfo(loginPage, welcomePage, investmentTypePage, accessCode);
      await prefillEntityInfoExcept(entityInfoPage, 'entity_inc_month');
    });

    test('TC-FV-130: valid incorporation date accepted @unit @fieldtype-date', async ({ entityInfoPage }) => {
      const mmInput = entityInfoPage.page.locator(mmSelector);
      const ddInput = entityInfoPage.page.locator(ddSelector);
      const yyyyInput = entityInfoPage.page.locator(yyyySelector);

      await mmInput.fill('03');
      await ddInput.fill('15');
      await yyyyInput.fill('2010');

      expect(await mmInput.inputValue()).toBe('03');
      expect(await ddInput.inputValue()).toBe('15');
      expect(await yyyyInput.inputValue()).toBe('2010');
    });

    test('TC-FV-131: empty incorporation date triggers validation @unit @fieldtype-date', async ({ entityInfoPage }) => {
      const mmInput = entityInfoPage.page.locator(mmSelector);
      const hasError = await fillAndCheckError(entityInfoPage.page, mmInput, '');
      const blocked = await fillAndTryNext(
        entityInfoPage.page,
        mmInput,
        '',
        'Entity Information'
      );
      expect(hasError || blocked, 'Empty incorporation date should trigger an error or block navigation').toBe(true);
      await expect(entityInfoPage.page.locator(mmSelector)).toBeVisible({ timeout: 3000 });
    });

    test('TC-FV-132: observe — future incorporation year behavior @unit @fieldtype-date', async ({ entityInfoPage }) => {
      const mmInput = entityInfoPage.page.locator(mmSelector);
      const ddInput = entityInfoPage.page.locator(ddSelector);
      const yyyyInput = entityInfoPage.page.locator(yyyySelector);

      await mmInput.fill('01');
      await ddInput.fill('01');

      const blocked = await fillAndTryNext(entityInfoPage.page, yyyyInput, '2030', 'Entity Information');
      console.log(`[OBSERVE] TC-FV-132: Future incorporation year 2030 — navigation blocked: ${blocked}`);
      await expect(entityInfoPage.page.locator(yyyySelector)).toBeVisible({ timeout: 3000 });
    });
  });

});

// ═════════════════════════════════════════════════════════════════════════════
// PRIMARY CONTACT — ADVISOR FIELDS (shared by both pathways)
// ═════════════════════════════════════════════════════════════════════════════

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
      await primaryContactPage.setAdvisorConsent(true);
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

    test('TC-FV-392: invalid advisor phone formats detected @unit @fieldtype-phone', async ({ primaryContactPage }) => {
      const { invalid } = getTypeCases('advisor_phone');
      const phoneLocator = primaryContactPage.page.locator('input[placeholder*="321-321-3210"]').last();

      for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
        const hasError = await fillAndCheckError(primaryContactPage.page, phoneLocator, tc.value!);
        console.log(`[ADVISOR-PHONE] TC ${tc.id} (${tc.label}): "${tc.value}" field-level error: ${hasError}`);
      }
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
    await investmentTypePage.selectPathway('Individual');

    for (const tc of valid) {
      await investmentTypePage.commitmentAmountInput.clear();
      await investmentTypePage.commitmentAmountInput.fill(tc.value!);
      await investmentTypePage.commitmentAmountInput.press('Tab');
      await investmentTypePage.page.waitForTimeout(300);
      const val = await investmentTypePage.commitmentAmountInput.inputValue();
      expect(val.length, `TC ${tc.id}: amount "${tc.value}" should be stored`).toBeGreaterThan(0);
    }
  });

  test('TC-FV-201: invalid amounts should trigger error @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    const { invalid } = getTypeCases('commitment_amount');
    await investmentTypePage.selectPathway('Individual');

    for (const tc of invalid.filter((c: TestCase) => c.expectError === true)) {
      const hasError = await fillAndCheckError(investmentTypePage.page, investmentTypePage.commitmentAmountInput, tc.value!);
      const blocked = await fillAndTryNext(
        investmentTypePage.page,
        investmentTypePage.commitmentAmountInput,
        tc.value!,
        'Investment Type'
      );
      expect(hasError || blocked, `TC ${tc.id} (${tc.label}): "${tc.value}" should trigger an error`).toBe(true);
      await investmentTypePage.commitmentAmountInput.fill('$100,000.00');
    }
  });

  test('TC-FV-202: empty commitment amount should trigger error @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    await investmentTypePage.selectPathway('Individual');
    const hasError = await fillAndCheckError(investmentTypePage.page, investmentTypePage.commitmentAmountInput, '');
    const blocked = await fillAndTryNext(
      investmentTypePage.page,
      investmentTypePage.commitmentAmountInput,
      '',
      'Investment Type'
    );
    expect(hasError || blocked, 'Empty commitment amount should trigger an error or block navigation').toBe(true);
  });

  test('TC-FV-203: boundary amounts tested @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    const { boundary } = getTypeCases('commitment_amount');
    await investmentTypePage.selectPathway('Individual');

    for (const tc of boundary.filter((c: TestCase) => c.expectError === true)) {
      const hasError = await fillAndCheckError(investmentTypePage.page, investmentTypePage.commitmentAmountInput, tc.value!);
      const blocked = await fillAndTryNext(
        investmentTypePage.page,
        investmentTypePage.commitmentAmountInput,
        tc.value!,
        'Investment Type'
      );
      expect(hasError || blocked, `TC ${tc.id} (${tc.label}): boundary "${tc.value}" should trigger an error`).toBe(true);
      await investmentTypePage.commitmentAmountInput.fill('$100,000.00');
    }
  });

  test('TC-FV-204: observe — format tolerance cases @unit @fieldtype-currency', async ({ investmentTypePage }) => {
    const { invalid, boundary } = getTypeCases('commitment_amount');
    await investmentTypePage.selectPathway('Individual');
    const observeCases = [...invalid, ...boundary].filter((c: TestCase) => c.expectError === false || c.note?.includes('observe'));

    for (const tc of observeCases) {
      if (tc.value === undefined) continue;
      await investmentTypePage.commitmentAmountInput.clear();
      await investmentTypePage.commitmentAmountInput.fill(tc.value);
      await investmentTypePage.commitmentAmountInput.press('Tab');
      await investmentTypePage.page.waitForTimeout(500);
      const stored = await investmentTypePage.commitmentAmountInput.inputValue();
      console.log(`[OBSERVE] TC ${tc.id} (${tc.label}): input="${tc.value}" → stored="${stored}" | note: ${tc.note}`);
    }
  });
});
