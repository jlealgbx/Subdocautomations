import { Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export type EntityType =
  | 'Individual/sole proprietor or single-member LLC'
  | 'C Corporation'
  | 'S Corporation'
  | 'Partnership'
  | 'Trust/Estate'
  | 'Limited Liability Company'
  | 'Other';

export type TaxIdType = 'EIN' | 'Social Security Number';

export interface EntityInfoData {
  entityName: string;
  titleOfSignatory: string;
  phoneNumber: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
  stateJurisdiction: string;
  incDateMonth: string;
  incDateDay: string;
  incDateYear: string;
  entityType: EntityType;
  hasForeignPartners?: boolean;
  taxIdType: TaxIdType;
  taxId: string;
  isDisregardedEntity: boolean;
  beneficiaryName?: string;
  fincenId?: string;
  otherTaxClassification?: string;
  disregardedTaxpayerName?: string;
  disregardedTaxpayerId?: string;
}

/**
 * EntityInfoPage - Entity pathway: Entity Information.
 *
 * CONDITIONAL FIELDS:
 * - Entity Type = Other: reveals Other Tax Classification field
 * - Tax ID Type toggle: switches between EIN and SSN input fields
 * - Is Disregarded Entity = Yes: reveals Taxpayer Name and Taxpayer ID
 * - Entity Type = Trust/Estate: reveals Beneficiary Name
 *
 * NON-CONDITIONAL (always visible):
 * - Has Foreign Partners? — appears for ALL entity types
 *
 * Pre-populated from admin (read-only): Name of Signatory, Email
 */
export class EntityInfoPage extends BasePage {
  // Entity-specific fields
  readonly entityNameInput: Locator;
  readonly signatoryNameInput: Locator; // Pre-populated
  readonly signatoryTitleInput: Locator;
  readonly emailInput: Locator; // Pre-populated
  readonly phoneInput: Locator;

  // Address
  readonly addressInput: Locator;
  readonly cityInput: Locator;
  readonly stateDropdown: Locator;
  readonly zipInput: Locator;

  // Formation
  readonly jurisdictionInput: Locator;

  constructor(page: any) {
    super(page);
    this.entityNameInput = page.locator('input[placeholder*="ACME LLC"]');
    this.signatoryNameInput = page.locator('input').first(); // Refine with actual selectors
    this.signatoryTitleInput = page.locator('input').nth(2);
    this.emailInput = page.locator('input[value*="@"]').first();
    this.phoneInput = page.locator('input[placeholder*="321-321-3210"]');
    this.addressInput = page.locator('input[placeholder*="1200 Main"]');
    this.cityInput = page.locator('input[placeholder*="Springfield"]');
    this.stateDropdown = page.locator('select').first();
    this.zipInput = page.locator('input[placeholder*="23400"]');
    this.jurisdictionInput = page.locator('input[placeholder*="California"]');
  }

  async verifyPage(): Promise<void> {
    await this.verifyPageTitle('Entity Information');
    await expect(this.page.locator('text=Entity Name')).toBeVisible();
    await expect(this.page.locator('text=Entity Type')).toBeVisible();
  }

  // ── Entity Type Selection & Conditional Logic ──

  /**
   * Select entity type. This may trigger conditional fields:
   * - Other -> Other Tax Classification textbox appears
   * - Trust/Estate -> Beneficiary Name appears
   * Note: Foreign Partners question appears for ALL entity types (not conditional).
   */
  async selectEntityType(entityType: EntityType): Promise<void> {
    const radio = this.page.locator(`text=${entityType}`).first();
    await radio.click();
    await this.page.waitForTimeout(1500);
    await this.page.waitForLoadState('networkidle');
  }

  /** Verify foreign partners question is visible (appears for ALL entity types) */
  async verifyForeignPartnersVisible(): Promise<void> {
    await expect(this.page.locator('text=foreign partners')).toBeVisible();
  }

  /** Answer the foreign partners question */
  async setForeignPartners(hasPartners: boolean): Promise<void> {
    const value = hasPartners ? 'Yes' : 'No';
    const question = this.page.locator('*:has-text("foreign partners")').first();
    await question.locator(`text=${value}`).first().click();
    await this.page.waitForTimeout(500);
  }

  // ── Tax ID Type Toggle ──

  /** Select EIN or SSN radio (without filling) */
  async selectTaxIdType(type: TaxIdType): Promise<void> {
    await this.page.getByText(type, { exact: true }).first().click();
    await this.page.waitForTimeout(1000);
    await this.page.waitForLoadState('networkidle');
  }

  /** Get the EIN input locator (visible only when EIN radio is selected) */
  get einInput(): Locator {
    return this.page.locator('input[placeholder*="33-3333333"]');
  }

  /** Select EIN or SSN and fill the ID number */
  async setTaxId(type: TaxIdType, value: string): Promise<void> {
    await this.selectTaxIdType(type);

    if (type === 'EIN') {
      await this.einInput.waitFor({ state: 'visible', timeout: 10000 });
      await this.einInput.fill(value);
    } else {
      const ssnInput = this.page.locator('input[placeholder*="999-99-9999"]');
      await ssnInput.waitFor({ state: 'visible', timeout: 10000 });
      await ssnInput.fill(value);
    }
  }

  /** Set disregarded entity status. Yes reveals Taxpayer Name and Taxpayer ID. */
  async setDisregardedEntity(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const question = this.page.locator('*:has-text("disregarded from its owner")').first();
    await question.locator(`text=${value}`).first().click();
    await this.page.waitForTimeout(1000);
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill Other Tax Classification (visible only when Entity Type = Other) */
  async fillOtherTaxClassification(value: string): Promise<void> {
    const input = this.page.locator('text=Tax Classification').locator('..').locator('input').first();
    await input.fill(value);
  }

  /** Fill Taxpayer Name (visible only when Is Disregarded Entity = Yes) */
  async fillDisregardedTaxpayerName(name: string): Promise<void> {
    const input = this.page.locator('text=Taxpayer Name').locator('..').locator('input').first();
    await input.fill(name);
  }

  /** Fill Taxpayer ID (visible only when Is Disregarded Entity = Yes) */
  async fillDisregardedTaxpayerId(id: string): Promise<void> {
    const input = this.page.locator('text=Taxpayer ID').locator('..').locator('input').first();
    await input.fill(id);
  }

  // ── Fill Methods ──

  async fillEntityName(name: string): Promise<void> {
    await this.entityNameInput.fill(name);
  }

  async fillSignatoryTitle(title: string): Promise<void> {
    // Find the Title of Signatory field by label
    const titleInput = this.page.locator('text=Title of Signatory').locator('..').locator('input').first();
    await titleInput.fill(title);
  }

  async fillPhoneNumber(phone: string): Promise<void> {
    await this.phoneInput.fill(phone);
  }

  async selectState(state: string): Promise<void> {
    await this.stateDropdown.selectOption({ label: state });
    await this.page.waitForLoadState('networkidle');
  }

  async fillAddress(data: { address: string; city: string; state: string; zip: string }): Promise<void> {
    await this.addressInput.fill(data.address);
    await this.cityInput.fill(data.city);
    await this.selectState(data.state);
    await this.zipInput.fill(data.zip);
  }

  async fillJurisdiction(jurisdiction: string): Promise<void> {
    await this.jurisdictionInput.fill(jurisdiction);
  }

  async fillDateIncorporated(month: string, day: string, year: string): Promise<void> {
    await this.page.locator('input[placeholder="mm"]').fill(month);
    await this.page.locator('input[placeholder="dd"]').fill(day);
    await this.page.locator('input[placeholder="yyyy"]').fill(year);
  }

  /** Fill all required fields */
  async fillAllRequired(data: EntityInfoData): Promise<void> {
    await this.fillEntityName(data.entityName);
    await this.fillSignatoryTitle(data.titleOfSignatory);
    await this.fillPhoneNumber(data.phoneNumber);
    await this.fillAddress({
      address: data.address,
      city: data.city,
      state: data.state,
      zip: data.zip,
    });
    await this.fillJurisdiction(data.stateJurisdiction);
    await this.fillDateIncorporated(data.incDateMonth, data.incDateDay, data.incDateYear);
    await this.selectEntityType(data.entityType);

    // Foreign Partners is visible for ALL entity types
    await this.setForeignPartners(data.hasForeignPartners ?? false);

    // Entity Type = Other → fill Other Tax Classification
    if (data.entityType === 'Other' && data.otherTaxClassification) {
      await this.fillOtherTaxClassification(data.otherTaxClassification);
    }

    await this.setTaxId(data.taxIdType, data.taxId);
    await this.setDisregardedEntity(data.isDisregardedEntity);

    // Disregarded Entity = Yes → fill Taxpayer Name and Taxpayer ID
    if (data.isDisregardedEntity) {
      if (data.disregardedTaxpayerName) {
        await this.fillDisregardedTaxpayerName(data.disregardedTaxpayerName);
      }
      if (data.disregardedTaxpayerId) {
        await this.fillDisregardedTaxpayerId(data.disregardedTaxpayerId);
      }
    }

    if (data.beneficiaryName) {
      const beneficiaryInput = this.page.locator('text=Beneficiary').locator('..').locator('input').first();
      await beneficiaryInput.fill(data.beneficiaryName);
    }

    if (data.fincenId) {
      const fincenInput = this.page.locator('text=FinCEN').locator('..').locator('input').first();
      await fincenInput.fill(data.fincenId);
    }
  }
}
