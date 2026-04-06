# Project Subdoc - QA Automation

Automated QA test suite for the GBX Investor Relations SmartIQ Subscription Document form.

## Quick Start

```bash
# Install dependencies
npm install

# Install Playwright browsers
npx playwright install --with-deps

# Copy environment config
cp .env.example .env
# Edit .env with your access code and settings

# Run smoke tests
npm run test:smoke

# Run with visible browser (for debugging)
npm run test:headed

# Run specific pathway
npm run test:individual
npm run test:entity
```

## Project Structure

```
project-subdoc-automation/
  src/
    pages/           # Page Object Models (one per form page)
      BasePage.ts    # Shared navigation, waits, radio/dropdown helpers
      LoginPage.ts   # Access code login
      WelcomePage.ts
      InvestmentTypePage.ts   # BRANCH: Individual vs Entity
      InvestorInfoPage.ts     # Individual: trust conditional logic
      EntityInfoPage.ts       # Entity: entity type conditionals
      EligibilityPage.ts      # Handles all Yes/No eligibility pages
      PrimaryContactPage.ts   # Advisor info (shared by both paths)
    helpers/
      EmailCodeRetriever.ts   # IMAP-based access code retrieval
    fixtures/
      formFixture.ts          # Playwright custom fixtures
    data/
      TestDataFactory.ts      # Test data for all scenarios
  tests/
    shared/          # Tests for both pathways (login, nav, switching)
    individual/      # Individual pathway tests
    entity/          # Entity pathway tests
  config/
  .github/workflows/ # CI/CD pipeline
```

## Key Concepts

### Access Code Management

Forms expire after 30 days. Access codes are delivered via email only.

**For local development:** Set `ACCESS_CODE` in your `.env` file.

**For CI/CD:** Either:
1. Configure email credentials so tests auto-fetch codes from inbox
2. Use admin-side automation to generate fresh codes (Phase 2)
3. Manually rotate codes in GitHub Secrets before they expire

### Conditional Field Testing

The form has dynamic fields that appear/disappear based on selections:

| Trigger | Shows/Hides |
|---------|------------|
| Individual/Entity radio | Changes entire sidebar navigation |
| Revocable Grantor Trust = Yes | Trust Name, Grantor Name, Grantor SSN |
| Entity Type = Partnership/Trust/LLC | Foreign Partners question |
| Tax ID Type = EIN/SSN | Corresponding ID input field |

### Test Tags

- `@smoke` - Critical path tests, run on every PR
- `@regression` - Full regression suite, run nightly
- `@conditional` - Tests for dynamic/conditional field behavior
- `@e2e` - End-to-end happy path tests
- `@individual` - Individual pathway only
- `@entity` - Entity pathway only

## Running Tests

```bash
# By tag
npx playwright test --grep @smoke
npx playwright test --grep @conditional

# By pathway
npm run test:individual
npm run test:entity

# Debug mode (step through)
npm run test:debug

# Generate HTML report
npm run report
```

## Adding New Tests

1. If testing a new page, create a Page Object in `src/pages/`
2. Add test data to `TestDataFactory.ts`
3. Write tests in the appropriate `tests/` subfolder
4. Tag appropriately: `test.describe('My Tests @smoke @conditional', ...)`

## Phase 2: Admin-Side Automation (TODO)

When admin portal access is available, add:
1. `src/pages/admin/SendPage.ts` - Automate form creation
2. `src/helpers/FormProvisioner.ts` - Generate fresh codes per test run
3. Update `formFixture.ts` to auto-provision before tests
