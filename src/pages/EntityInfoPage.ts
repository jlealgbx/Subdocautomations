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
    this.entityNameInput = page.getByPlaceholder(/ACME LLC/i);
    this.signatoryNameInput = page.getByLabel(/Name of Signatory/i);
    this.signatoryTitleInput = page.getByLabel(/Title of Signatory/i);
    this.emailInput = page.getByLabel(/Email/i);
    this.phoneInput = page.getByPlaceholder(/321-321-3210/);
    this.addressInput = page.getByPlaceholder(/1200 Main/);
    this.cityInput = page.getByPlaceholder(/Springfield/);
    this.stateDropdown = page.getByLabel(/State/i);
    this.zipInput = page.getByPlaceholder(/23400/);
    this.jurisdictionInput = page.getByPlaceholder(/California/);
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
    const radio = this.page.getByRole('radio', { name: entityType, exact: true });
    await radio.click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Verify foreign partners question is visible (appears for ALL entity types) */
  async verifyForeignPartnersVisible(): Promise<void> {
    await expect(this.page.locator('text=foreign partners')).toBeVisible();
  }

  /** Answer the foreign partners question */
  async setForeignPartners(hasPartners: boolean): Promise<void> {
    const value = hasPartners ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /foreign partners/i });
    await group.getByRole('radio', { name: value }).click();
  }

  // ── Tax ID Type Toggle ──

  /** Select EIN or SSN radio (without filling) */
  async selectTaxIdType(type: TaxIdType): Promise<void> {
    await this.page.getByRole('radio', { name: type, exact: true }).click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Get the EIN input locator (visible only when EIN radio is selected) */
  get einInput(): Locator {
    return this.page.getByPlaceholder(/33-3333333/);
  }

  /** Select EIN or SSN and fill the ID number */
  async setTaxId(type: TaxIdType, value: string): Promise<void> {
    await this.selectTaxIdType(type);

    if (type === 'EIN') {
      await expect(this.einInput).toBeVisible({ timeout: 10000 });
      await this.einInput.fill(value);
    } else {
      const ssnInput = this.page.getByPlaceholder(/999-99-9999/);
      await expect(ssnInput).toBeVisible({ timeout: 10000 });
      await ssnInput.fill(value);
    }
  }

  /** Set disregarded entity status. Yes reveals Taxpayer Name and Taxpayer ID. */
  async setDisregardedEntity(isYes: boolean): Promise<void> {
    const value = isYes ? 'Yes' : 'No';
    const group = this.page.getByRole('radiogroup', { name: /disregarded from its owner/i });
    await group.getByRole('radio', { name: value }).click();
    await this.page.waitForLoadState('networkidle');
  }

  /** Fill Other Tax Classification (visible only when Entity Type = Other) */
  async fillOtherTaxClassification(value: string): Promise<void> {
    const input = this.page.getByLabel(/Tax Classification/i);
    await input.fill(value);
  }

  /** Fill Taxpayer Name (visible only when Is Disregarded Entity = Yes) */
  async fillDisregardedTaxpayerName(name: string): Promise<void> {
    const input = this.page.getByLabel(/Taxpayer Name/i);
    await input.fill(name);
  }

  /** Fill Taxpayer ID (visible only when Is Disregarded Entity = Yes) */
  async fillDisregardedTaxpayerId(id: string): Promise<void> {
    const input = this.page.getByLabel(/Taxpayer ID/i);
    await input.fill(id);
  }

  // ── Fill Methods ──

  async fillEntityName(name: string): Promise<void> {
    await this.entityNameInput.fill(name);
  }

  async fillSignatoryTitle(title: string): Promise<void> {
    await this.signatoryTitleInput.fill(title);
  }

  async fillPhoneNumber(phone: string): Promise<void> {
    await this.phoneInput.fill(phone);
  }

  async fillAddress(data: { address: string; city: string; state: string; zip: string }): Promise<void> {
    await this.addressInput.fill(data.address);
    await this.cityInput.fill(data.city);
    await this.stateDropdown.selectOption(data.state);
    await this.zipInput.fill(data.zip);
  }

  async fillJurisdiction(jurisdiction: string): Promise<void> {
    await this.jurisdictionInput.fill(jurisdiction);
  }

  async fillDateIncorporated(month: string, day: string, year: string): Promise<void> {
    await this.page.getByPlaceholder('mm').fill(month);
    await this.page.getByPlaceholder('dd').fill(day);
    await this.page.getByPlaceholder('yyyy').fill(year);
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
      const beneficiaryInput = this.page.getByLabel(/Beneficiary/i);
      await beneficiaryInput.fill(data.beneficiaryName);
    }

    if (data.fincenId) {
      const fincenInput = this.page.getByLabel(/FinCEN/i);
      await fincenInput.fill(data.fincenId);
    }
  }
}
