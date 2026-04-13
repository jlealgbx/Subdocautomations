import { Page, Locator, expect } from '@playwright/test';

/**
 * BasePage - Shared functionality for all SmartIQ form pages.
 *
 * Handles navigation, save/back/next buttons, sidebar interactions,
 * and common wait strategies for SmartIQ's AJAX-driven form rendering.
 */
export class BasePage {
  readonly page: Page;

  // Navigation buttons
  readonly nextButton: Locator;
  readonly backButton: Locator;
  readonly saveButton: Locator;

  // Sidebar
  readonly sidebar: Locator;

  constructor(page: Page) {
    this.page = page;

    // SmartIQ renders duplicate Next/Back buttons (top and bottom).
    // We target the first visible one.
    // SmartIQ renders duplicate Next/Back/Save buttons (top and bottom).
    // Using .first() is acceptable here per testing-standards.mdc
    this.nextButton = page.getByRole('button', { name: 'Next' }).first();
    this.backButton = page.getByRole('button', { name: 'Back' }).first();
    this.saveButton = page.getByRole('button', { name: 'Save' }).first();
    this.sidebar = page.locator('nav, .wizard-sidebar, .navigation-list');
  }

  /** Click Next and wait for the page to settle after SmartIQ AJAX load */
  async clickNext(): Promise<void> {
    await this.nextButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Click Back and wait for page load */
  async clickBack(): Promise<void> {
    await this.backButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Click Save */
  async clickSave(): Promise<void> {
    await this.saveButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Navigate to a specific page via the sidebar */
  async navigateToPage(pageName: string): Promise<void> {
    const sidebarLink = this.page.getByRole('link', { name: pageName, exact: true });
    await sidebarLink.click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Verify the current page title matches expected */
  async verifyPageTitle(expectedTitle: string): Promise<void> {
    await expect(this.page.getByRole('heading', { level: 2, name: new RegExp(expectedTitle, 'i') })).toBeVisible();
  }

  /** Get all visible sidebar navigation items */
  async getSidebarItems(): Promise<string[]> {
    const links = this.page.locator('nav a, .wizard-sidebar a, .navigation-list a');
    return await links.allTextContents();
  }

  /** Check if a sidebar item has a validation warning icon */
  async hasValidationWarning(pageName: string): Promise<boolean> {
    // SmartIQ shows an (i) icon next to pages with validation errors
    const pageLink = this.page.getByRole('link', { name: pageName, exact: true });
    const parentLi = pageLink.locator('..');
    // Check for warning indicators - adjust selector based on actual SmartIQ markup
    const warningIcon = parentLi.locator('.validation-icon, .warning-icon, svg, img');
    return await warningIcon.isVisible().catch(() => false);
  }

  /** Wait for a conditional field to appear after a radio/dropdown change */
  async waitForFieldToAppear(fieldText: string, timeout = 5000): Promise<void> {
    await this.page.locator(`text=${fieldText}`).waitFor({
      state: 'visible',
      timeout,
    });
  }

  /** Wait for a conditional field to disappear */
  async waitForFieldToDisappear(fieldText: string, timeout = 5000): Promise<void> {
    await this.page.locator(`text=${fieldText}`).waitFor({
      state: 'hidden',
      timeout,
    });
  }

  /**
   * Select a radio button by its label text.
   * SmartIQ renders radios with associated label text nearby.
   */
  async selectRadio(questionText: string, value: 'Yes' | 'No' | string): Promise<void> {
    const escaped = questionText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const group = this.page.getByRole('radiogroup', { name: new RegExp(escaped, 'i') });
    await group.getByRole('radio', { name: value }).click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill a text input identified by its placeholder or label */
  async fillByPlaceholder(placeholder: string, value: string): Promise<void> {
    await this.page.getByPlaceholder(placeholder).fill(value);
  }

  /** Fill a text input identified by nearby label text */
  async fillByLabel(labelText: string, value: string): Promise<void> {
    await this.page.getByLabel(labelText).fill(value);
  }

  /** Select a dropdown option */
  async selectDropdown(labelText: string, optionText: string): Promise<void> {
    await this.page.getByLabel(labelText).selectOption({ label: optionText });
  }

  /** Get the current page URL path */
  async getCurrentPageName(): Promise<string> {
    const title = await this.page.title();
    // SmartIQ titles follow pattern: "Infiniti Produce - PageName - 2026 - Interview"
    const match = title.match(/Infiniti Produce - (.+?) - \d{4}/);
    return match ? match[1] : title;
  }

  /** Take a screenshot with a descriptive name */
  async screenshot(name: string): Promise<void> {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}.png`,
      fullPage: true,
    });
  }
}
