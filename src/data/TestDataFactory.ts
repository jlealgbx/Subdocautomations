import type { InvestorInfoData } from '../pages/InvestorInfoPage';
import type { EntityInfoData, EntityType } from '../pages/EntityInfoPage';
import type { AdvisorData } from '../pages/PrimaryContactPage';

/**
 * TestDataFactory - Generates consistent test data for all form scenarios.
 *
 * IMPORTANT: Some fields are pre-populated from the admin Send page:
 * - Individual: First Name, Middle Name, Last Name, Suffix, Title, Email
 * - Entity: Name of Signatory, Email
 *
 * The data below represents what the INVESTOR fills in (not admin-set data).
 * Pre-populated values will vary per form instance.
 */
export class TestDataFactory {
  // ── Individual Pathway Data ──

  /** Standard individual investor - No trust, US person, married */
  static individualStandard(): InvestorInfoData {
    return {
      isRevocableGrantorTrust: false,
      phoneNumber: '555-123-4567',
      address: '123 Test Street',
      city: 'Cleveland',
      state: 'OH',
      zip: '44101',
      dobMonth: '01',
      dobDay: '15',
      dobYear: '1980',
      ssn: '123-45-6789',
      maritalStatus: 'Married',
      isUSPerson: true,
    };
  }

  /** Individual with Revocable Grantor Trust (triggers conditional fields) */
  static individualWithTrust(): InvestorInfoData {
    return {
      isRevocableGrantorTrust: true,
      trustName: 'QA Test Family Trust',
      grantorName: 'John Q. Testgrantor',
      grantorSSN: '987-65-4321',
      phoneNumber: '555-987-6543',
      address: '456 Trust Avenue',
      city: 'Columbus',
      state: 'OH',
      zip: '43215',
      dobMonth: '06',
      dobDay: '20',
      dobYear: '1975',
      ssn: '111-22-3333',
      maritalStatus: 'Single',
      isUSPerson: true,
    };
  }

  /** Individual - Non-US person */
  static individualNonUS(): InvestorInfoData {
    return {
      isRevocableGrantorTrust: false,
      phoneNumber: '+44-20-7946-0958',
      address: '10 Downing Street',
      city: 'London',
      state: 'OH', // Form may still require US state - this tests that scenario
      zip: 'SW1A 2AA',
      dobMonth: '03',
      dobDay: '10',
      dobYear: '1985',
      ssn: '000-00-0000', // Foreign equivalent
      maritalStatus: 'Divorced',
      isUSPerson: false,
    };
  }

  // ── Entity Pathway Data ──

  /** Standard C Corporation entity */
  static entityCCorp(): EntityInfoData {
    return {
      entityName: 'QA Test Corp Inc.',
      titleOfSignatory: 'Chief Executive Officer',
      phoneNumber: '555-456-7890',
      address: '789 Corporate Blvd',
      city: 'New York',
      state: 'NY',
      zip: '10001',
      stateJurisdiction: 'Delaware',
      incDateMonth: '03',
      incDateDay: '15',
      incDateYear: '2010',
      entityType: 'C Corporation',
      taxIdType: 'EIN',
      taxId: '12-3456789',
      isDisregardedEntity: false,
    };
  }

  /** Partnership entity (triggers foreign partners conditional) */
  static entityPartnership(): EntityInfoData {
    return {
      entityName: 'QA Test Partners LP',
      titleOfSignatory: 'Managing Partner',
      phoneNumber: '555-111-2222',
      address: '100 Partner Way',
      city: 'Chicago',
      state: 'IL',
      zip: '60601',
      stateJurisdiction: 'Illinois',
      incDateMonth: '07',
      incDateDay: '01',
      incDateYear: '2015',
      entityType: 'Partnership',
      hasForeignPartners: false,
      taxIdType: 'EIN',
      taxId: '98-7654321',
      isDisregardedEntity: false,
    };
  }

  /** LLC entity (triggers foreign partners conditional) */
  static entityLLC(): EntityInfoData {
    return {
      entityName: 'QA Test Holdings LLC',
      titleOfSignatory: 'Managing Member',
      phoneNumber: '555-333-4444',
      address: '200 LLC Drive',
      city: 'Miami',
      state: 'FL',
      zip: '33101',
      stateJurisdiction: 'Florida',
      incDateMonth: '11',
      incDateDay: '30',
      incDateYear: '2020',
      entityType: 'Limited Liability Company',
      hasForeignPartners: true, // Has foreign partners
      taxIdType: 'EIN',
      taxId: '55-1234567',
      isDisregardedEntity: true, // Single-member LLC
    };
  }

  /** Trust/Estate entity */
  static entityTrust(): EntityInfoData {
    return {
      entityName: 'QA Family Estate Trust',
      titleOfSignatory: 'Trustee',
      phoneNumber: '555-555-6666',
      address: '300 Trust Lane',
      city: 'San Francisco',
      state: 'CA',
      zip: '94102',
      stateJurisdiction: 'California',
      incDateMonth: '01',
      incDateDay: '01',
      incDateYear: '2000',
      entityType: 'Trust/Estate',
      hasForeignPartners: false,
      taxIdType: 'EIN',
      taxId: '33-9876543',
      isDisregardedEntity: false,
      beneficiaryName: 'Jane Q. Beneficiary',
    };
  }

  /** Entity using SSN instead of EIN (sole proprietor) */
  static entitySoleProprietor(): EntityInfoData {
    return {
      entityName: 'QA Sole Prop Business',
      titleOfSignatory: 'Owner',
      phoneNumber: '555-777-8888',
      address: '400 Solo Street',
      city: 'Austin',
      state: 'TX',
      zip: '73301',
      stateJurisdiction: 'Texas',
      incDateMonth: '05',
      incDateDay: '15',
      incDateYear: '2018',
      entityType: 'Individual/sole proprietor or single-member LLC',
      taxIdType: 'Social Security Number',
      taxId: '444-55-6666',
      isDisregardedEntity: false,
    };
  }

  // ── Advisor Data ──

  static advisorWithConsent(): AdvisorData {
    return {
      consentToPortalAccess: true,
      firstName: 'Jane',
      lastName: 'Advisor',
      company: 'QA Advisory Group',
      titleOrRelationship: 'Financial Advisor',
      email: 'jane.advisor@qatest.com',
      phone: '555-999-0000',
    };
  }

  static advisorNoConsent(): AdvisorData {
    return {
      consentToPortalAccess: false,
    };
  }

  // ── Commitment Amounts ──

  static commitmentAmounts = {
    standard: '$100,000.00',
    minimum: '$25,000.00',
    large: '$1,000,000.00',
    maximum: '$50,000,000.00',
    invalid: {
      zero: '$0.00',
      negative: '-$100,000.00',
      text: 'one hundred thousand',
      empty: '',
    },
  };

  // ── Eligibility Answers ──

  /** All accredited investor criteria met (Individual) */
  static individualEligibilityAllYes() {
    return {
      incomeOver200k: true,
      netWorthOver1M: true,
      isDirector: true,
      isEmployee: true,
      hasFINRA: true,
      investments5M: true,
      trustGrantor5M: true,
    };
  }

  /** No accredited investor criteria met (Individual) */
  static individualEligibilityAllNo() {
    return {
      incomeOver200k: false,
      netWorthOver1M: false,
      isDirector: false,
      isEmployee: false,
      hasFINRA: false,
      investments5M: false,
      trustGrantor5M: false,
    };
  }

  /** Typical accredited investor (high income + net worth only) */
  static individualEligibilityTypical() {
    return {
      incomeOver200k: true,
      netWorthOver1M: true,
      isDirector: false,
      isEmployee: false,
      hasFINRA: false,
      investments5M: true,
      trustGrantor5M: false,
    };
  }
}
