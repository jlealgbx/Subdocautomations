import { test as base } from '@playwright/test';
import {
  LoginPage,
  WelcomePage,
  InvestmentTypePage,
  InvestorInfoPage,
  EntityInfoPage,
  EligibilityPage,
  PrimaryContactPage,
} from '../pages';
import { getAccessCode } from '../helpers/EmailCodeRetriever';

/**
 * Custom Playwright fixture that provides pre-initialized page objects
 * and handles login automatically.
 *
 * Usage in tests:
 *   test('my test', async ({ loginPage, investmentTypePage }) => {
 *     // Pages are ready to use
 *   });
 */

type FormFixtures = {
  loginPage: LoginPage;
  welcomePage: WelcomePage;
  investmentTypePage: InvestmentTypePage;
  investorInfoPage: InvestorInfoPage;
  entityInfoPage: EntityInfoPage;
  eligibilityPage: EligibilityPage;
  primaryContactPage: PrimaryContactPage;
  accessCode: string;
};

/**
 * Base test fixture - provides all page objects without auto-login.
 * Use this when you need to test the login flow itself.
 */
export const test = base.extend<FormFixtures>({
  accessCode: async ({}, use) => {
    const code = await getAccessCode();
    await use(code);
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  welcomePage: async ({ page }, use) => {
    await use(new WelcomePage(page));
  },

  investmentTypePage: async ({ page }, use) => {
    await use(new InvestmentTypePage(page));
  },

  investorInfoPage: async ({ page }, use) => {
    await use(new InvestorInfoPage(page));
  },

  entityInfoPage: async ({ page }, use) => {
    await use(new EntityInfoPage(page));
  },

  eligibilityPage: async ({ page }, use) => {
    await use(new EligibilityPage(page));
  },

  primaryContactPage: async ({ page }, use) => {
    await use(new PrimaryContactPage(page));
  },
});

export { expect } from '@playwright/test';

/**
 * Helper: Login and navigate to Investment Type page.
 * Use this as a common setup in beforeEach.
 */
export async function loginAndNavigateToInvestmentType(
  loginPage: LoginPage,
  welcomePage: WelcomePage,
  accessCode: string
): Promise<void> {
  await loginPage.goto();
  await loginPage.login(accessCode);
  await welcomePage.verifyPage();
  await welcomePage.proceedToInvestmentType();
}
