// Page Object barrel export
export { BasePage } from './BasePage';
export { LoginPage } from './LoginPage';
export { WelcomePage } from './WelcomePage';
export { InvestmentTypePage } from './InvestmentTypePage';
export { InvestorInfoPage } from './InvestorInfoPage';
export { EntityInfoPage } from './EntityInfoPage';
export { EligibilityPage } from './EligibilityPage';
export { PrimaryContactPage } from './PrimaryContactPage';

// Re-export types
export type { InvestorInfoData } from './InvestorInfoPage';
export type { EntityInfoData, EntityType, TaxIdType } from './EntityInfoPage';
export type { InvestorPathway } from './InvestmentTypePage';
export type { AdvisorData } from './PrimaryContactPage';
