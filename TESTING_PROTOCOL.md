# Field Validation Testing Protocol

## Purpose

This document is the instruction set Claude Code follows to discover, classify, and validate every field in the Subscription Document form. Run this protocol whenever:
- A new form version is deployed
- Fields are added, removed, or relabeled
- Validation behavior changes on any field

---

## Source of Truth

| File | Role |
|---|---|
| `fieldRules.json` | **Single source of truth.** Contains all field definitions and test cases. Update this file when the form changes — do not hardcode values in tests. |
| `src/pages/*.ts` | Page Object Models — locators for each page |
| `src/data/TestDataFactory.ts` | Valid baseline data for full form traversal |
| `tests/generated/` | Output directory for generated test specs — never edit manually |

---

## How This Works (Overview)

```
1. Load fieldRules.json
2. Navigate to the form (Individual pathway first, then Entity)
3. For each page, scan the DOM for form fields
4. Match each discovered field to a fieldRules.json entry using matchPatterns
5. For each matched field, execute the test cases from its fieldType profile
6. Record: PASS / FAIL / OBSERVE (for behavior-documentation cases)
7. Repeat for Entity pathway
8. Output a test report
```

---

## Step 1 — Load and Parse fieldRules.json

Read `fieldRules.json` at the start of every session.

- `fieldTypes` = the test case library (reusable, rarely changes)
- `fields` = the form field instances (update here when the form changes)

For each field in `fields[]`:
- If `status === "removed"` → skip entirely
- If `status === "deprecated"` → run tests but log a warning that this field may be gone
- If `status === "active"` → run full test suite

To resolve a field's test cases:
1. Look up `fieldType` in `fieldTypes`
2. If the field has an `overrides` section, **merge** it: `overrides.validCases` replaces the type's `validCases`, etc.
3. If the field is `conditional: true`, only test it after triggering the `conditionalParent` field with `conditionalValue`

---

## Step 2 — Navigate to the Form

Use the existing login flow in `src/fixtures/formFixture.ts`.

```
Login → Welcome → Investment Type → [select pathway] → proceed page by page
```

For field-level testing, navigate to each page individually using `loginAndNavigateToInvestmentType` then step through to the target page. Do not skip pages — SmartIQ may block forward navigation.

**Individual pathway page order:**
1. Login
2. Welcome
3. Investment Type (select "Individual", enter commitment amount)
4. Investor Information ← most fields here
5. Eligibility
6. Primary Contact and Advisor

**Entity pathway page order:**
1. Login
2. Welcome
3. Investment Type (select entity type, enter commitment amount)
4. Entity Information ← entity details, conditional fields
5. Primary Contact and Advisor ← advisor consent, primary contact selection
6. Entity Certifications ← 12 Yes/No questions
7. Eligibility - Accredited Investor ← 15 Yes/No questions
8. Eligibility - Qualified Purchaser ← 5 Yes/No questions
9. Summary Review
10. Acknowledgement ← initials

---

## Step 3 — Field Discovery (per page)

When you land on a page, scan the DOM to discover all interactive fields:

```typescript
// Pseudocode — adapt to actual Playwright page object
const inputs = await page.locator('input:not([type="hidden"]):not([disabled][readonly])').all();
const selects = await page.locator('select').all();
const radios = await page.locator('input[type="radio"]').all();

for (const input of inputs) {
  const label   = await getNearestLabel(input);   // check <label>, aria-label, placeholder, parent text
  const placeholder = await input.getAttribute('placeholder');
  const name    = await input.getAttribute('name');
  const type    = await input.getAttribute('type');
  // → { label, placeholder, name, type }
}
```

### Matching a discovered field to fieldRules.json

For each discovered field, check `matchPatterns` in order of confidence:

1. **`labelText`** — compare the field's visible label text (case-insensitive, partial match OK)
2. **`placeholder`** — compare the input's `placeholder` attribute
3. **`inputName`** — compare the input's `name` attribute

A field matches if **any** pattern in any of those arrays matches.

If no match is found: log `UNMATCHED FIELD — label: "{label}", placeholder: "{placeholder}"` and **do not skip it** — this is a new field that needs to be added to `fieldRules.json`.

### Detecting conditional fields

Before testing a conditional field, check `conditional: true` in its fieldRules entry:
1. Find the `conditionalParent` field on the page
2. Set it to `conditionalValue`
3. Wait for AJAX re-render (`waitForLoadState('networkidle')`)
4. Confirm the conditional field is now visible
5. Run its test cases
6. After testing, reset the parent field back to its non-triggering value

---

## Step 4 — Executing Test Cases

### For text inputs (phone, ssn, ein, name, address, city, zip, email, text_general, currency):

For each test case in `validCases`, `invalidCases`, and `boundaryCases`:

```
1. Clear the field
2. Type the test value
3. Tab out / click away to trigger validation
4. Wait for any error message to appear (up to 2 seconds)
5. Record result:
   - If expectError: true  → PASS if error shown, FAIL if no error
   - If expectError: false → PASS if no error / field accepted value
   - If expectError not set OR note contains "observe behavior" → record as OBSERVE: describe what happened
6. Clear the field and restore a valid value before moving to next test
```

### For dropdowns (`state_dropdown`, `dropdown_generic`):

```
1. Run structuralTests first: count options, verify expected options exist
2. For each validCase: selectOption(value), verify no error
3. For invalidCases: attempt empty/default selection, verify error (if required)
4. Test first and last options
```

### For radio buttons (`radio_yesno`):

```
1. Click "Yes" → verify conditionalTests[yn_c1]: expected fields appear
2. Click "No"  → verify conditionalTests[yn_c2]: conditional fields are hidden
3. Click "Yes", fill conditional fields with valid data
4. Click "No" then "Yes" again → verify conditionalTests[yn_c3]: document whether data persisted or cleared
```

### For pre-populated / read-only fields:

Do NOT run write test cases. Instead:
```
1. Verify the field is visible
2. Verify it contains a non-empty value
3. Attempt to edit it — verify it is read-only (readonly or disabled attribute, or value doesn't change)
4. Log: "Pre-populated field verified: {fieldId} = {value} [read-only: {true/false}]"
```

Pre-populated fields (skip write tests):
- `investor_first_name`, `investor_middle_name`, `investor_last_name`, `investor_email`
- `entity_signatory_name`, `entity_email`

---

## Step 5 — Handling Unmatched Fields

If a field is discovered on the page but does not match any entry in `fieldRules.json`:

1. Log: `[NEW FIELD DETECTED] label="{label}" placeholder="{placeholder}" name="{name}" page="{page}" pathway="{pathway}"`
2. Attempt to classify it using context clues (label text, placeholder format, nearby text)
3. Run the closest matching `fieldType` test cases as a best-effort test
4. At the end of the session, output a **"Needs fieldRules.json update"** section listing all unmatched fields with your classification guess

---

## Step 6 — Test Report Format

After completing both pathways, output a structured report:

```
=== FIELD VALIDATION TEST REPORT ===
Date: {date}
Form: Subscription Document (SmartIQ)
fieldRules.json version: {_meta.version}

--- INDIVIDUAL PATHWAY ---

Page: InvestorInfoPage
  investor_phone         [phone]         PASS  8/8 cases  (4 valid, 4 invalid/boundary)
  investor_address       [address]       PASS  4/4 cases
  investor_state         [state_dropdown] PASS structural: 50 states confirmed
  investor_ssn           [ssn]           FAIL  1/8 — ssn_i4 (wrong separator) was accepted without error
  investor_trust_question [radio_yesno]  PASS  conditional fields appear/hide correctly
  investor_trust_name    [name]          PASS  3/3 conditional cases
  ...

Page: PrimaryContactPage
  advisor_consent        [radio_yesno]   PASS
  advisor_email          [email]         OBSERVE — nm_i3 (SQL injection) was stored as literal text, not executed

--- ENTITY PATHWAY ---
  ...

--- UNMATCHED FIELDS (add to fieldRules.json) ---
  [NEW] label="FincenID", placeholder="FinCEN ID", page=InvestorInfoPage, pathway=individual
        Suggested type: text_general | Suggested field id: investor_fincen_id

--- SUMMARY ---
Total fields tested: 28
PASS:    24
FAIL:    2
OBSERVE: 3
NEW:     1

FAILURES (require investigation):
  - investor_ssn: ssn_i4 — wrong format "123/45/6789" was accepted without error
  - entity_zip:   zip_i4 — UK postcode "SW1A 2AA" was accepted without error

OBSERVATIONS (document, no action required unless behavior changes):
  - advisor_email: SQL injection stored as literal text ✓
  - investor_dob_year: yr_b2 (current year "2026") — form showed warning but allowed submission
```

---

## When the Form Changes

### A field label changes (e.g., "Phone Number" → "Mobile Phone")

1. Open `fieldRules.json`
2. Find the field by `id`
3. Add the new label to `matchPatterns.labelText` — **keep the old label too** for rollback safety
4. Update `label` to reflect the new display name
5. Bump `_meta.version` (patch: 1.0.0 → 1.0.1) and add a changeLog entry

### A new field is added to the form

1. Run this protocol — the new field will appear in `UNMATCHED FIELDS`
2. Add an entry to `fields[]` in `fieldRules.json`:
   - Assign a descriptive `id`
   - Set `fieldType` to the closest existing type (or create a new type in `fieldTypes`)
   - Set `status: "active"`
   - Fill in `matchPatterns` with the actual label, placeholder, and name attribute
3. Bump `_meta.version` and add a changeLog entry

### A field is removed from the form

1. Find the field in `fieldRules.json` by `id`
2. Change `status` to `"removed"` — do not delete the entry
3. Add a changeLog entry with the date removed
4. The protocol will skip it automatically on next run

### Validation rules change (e.g., phone format becomes stricter)

1. Find the relevant `fieldType` in `fieldTypes`
2. Update `validCases` / `invalidCases` to match the new rules
3. Bump `_meta.version` and document in changeLog

### A conditional trigger changes (e.g., a new entity type triggers a new field)

1. Find the triggering field's entry in `fields[]`
2. Update `triggers` to add/remove field IDs
3. Update the conditional field's `conditionalValue` or `conditionalParent` as needed

---

## Quick Reference — Field ID Cheat Sheet

| Field ID | Label | Page | Pathway |
|---|---|---|---|
| `commitment_amount` | Commitment Amount | InvestmentTypePage | both |
| `investor_phone` | Phone Number | InvestorInfoPage | individual |
| `investor_address` | Address | InvestorInfoPage | individual |
| `investor_city` | City | InvestorInfoPage | individual |
| `investor_state` | State | InvestorInfoPage | individual |
| `investor_zip` | ZIP Code | InvestorInfoPage | individual |
| `investor_dob_month` | DOB Month | InvestorInfoPage | individual |
| `investor_dob_day` | DOB Day | InvestorInfoPage | individual |
| `investor_dob_year` | DOB Year | InvestorInfoPage | individual |
| `investor_ssn` | Social Security Number | InvestorInfoPage | individual |
| `investor_marital_status` | Marital Status | InvestorInfoPage | individual |
| `investor_trust_question` | Revocable Grantor Trust? | InvestorInfoPage | individual |
| `investor_trust_name` | Trust Name | InvestorInfoPage | individual (conditional) |
| `investor_grantor_name` | Grantor Name | InvestorInfoPage | individual (conditional) |
| `investor_grantor_ssn` | Grantor SSN | InvestorInfoPage | individual (conditional) |
| `investor_us_person` | US Person | InvestorInfoPage | individual |
| `entity_name` | Entity Name | EntityInfoPage | entity |
| `entity_signatory_title` | Title of Signatory | EntityInfoPage | entity |
| `entity_phone` | Phone Number | EntityInfoPage | entity |
| `entity_address` | Address | EntityInfoPage | entity |
| `entity_city` | City | EntityInfoPage | entity |
| `entity_state` | State | EntityInfoPage | entity |
| `entity_zip` | ZIP Code | EntityInfoPage | entity |
| `entity_jurisdiction` | State of Jurisdiction | EntityInfoPage | entity |
| `entity_inc_month` | Inc. Date Month | EntityInfoPage | entity |
| `entity_inc_day` | Inc. Date Day | EntityInfoPage | entity |
| `entity_inc_year` | Inc. Date Year | EntityInfoPage | entity |
| `entity_type` | Entity Type | EntityInfoPage | entity |
| `entity_foreign_partners` | Has Foreign Partners? | EntityInfoPage | entity (conditional) |
| `entity_tax_id_type` | EIN vs SSN | EntityInfoPage | entity |
| `entity_ein` | EIN | EntityInfoPage | entity (conditional) |
| `entity_ssn_taxid` | SSN (tax ID) | EntityInfoPage | entity (conditional) |
| `entity_disregarded` | Disregarded Entity? | EntityInfoPage | entity |
| `entity_beneficiary` | Beneficiary Name | EntityInfoPage | entity (conditional) |
| `entity_signatory_name` | Name of Signatory | EntityInfoPage | entity (read-only) |
| `entity_email` | Email | EntityInfoPage | entity (read-only) |
| `entity_country` | Country | EntityInfoPage | entity |
| `entity_fincen_id` | FinCEN ID | EntityInfoPage | entity (optional) |
| `entity_other_tax_classification` | Other Tax Classification | EntityInfoPage | entity (conditional: type=Other) |
| `entity_disregarded_taxpayer_name` | Taxpayer Name | EntityInfoPage | entity (conditional: disregarded=Yes) |
| `entity_disregarded_taxpayer_id` | Taxpayer ID | EntityInfoPage | entity (conditional: disregarded=Yes) |
| `advisor_consent` | Advisor Portal Consent | PrimaryContactPage | both |
| `advisor_first_name` | Advisor First Name | PrimaryContactPage | both (conditional) |
| `advisor_middle_name` | Advisor Middle Name | PrimaryContactPage | both (conditional) |
| `advisor_last_name` | Advisor Last Name | PrimaryContactPage | both (conditional) |
| `advisor_suffix` | Advisor Suffix | PrimaryContactPage | both (conditional) |
| `advisor_company` | Advisor Company | PrimaryContactPage | both (conditional) |
| `advisor_title` | Advisor Title | PrimaryContactPage | both (conditional) |
| `advisor_email` | Advisor Email | PrimaryContactPage | both (conditional) |
| `advisor_phone` | Advisor Phone | PrimaryContactPage | both (conditional) |
| `advisor_office_phone` | Advisor Office Phone | PrimaryContactPage | both (conditional) |
| `advisor_address` | Advisor Address | PrimaryContactPage | both (conditional) |
| `advisor_city` | Advisor City | PrimaryContactPage | both (conditional) |
| `advisor_state` | Advisor State | PrimaryContactPage | both (conditional) |
| `advisor_zip` | Advisor ZIP | PrimaryContactPage | both (conditional) |
| `advisor_country` | Advisor Country | PrimaryContactPage | both (conditional) |
| `primary_contact_selection` | Primary Contact | PrimaryContactPage | both |
| `other_contact_*` | Other Contact fields (13) | PrimaryContactPage | both (conditional: Other) |
| `cert_*` | Entity Certifications (12) | EntityCertificationsPage | entity |
| `elig_entity_*` | Accredited Investor (15) | EligibilityAccreditedPage | entity |
| `elig_entity_qp_*` | Qualified Purchaser (5) | EligibilityQualifiedPage | entity |
| `acknowledgement_initials` | Initials | AcknowledgementPage | both |
