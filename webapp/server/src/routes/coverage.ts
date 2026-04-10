import { Router, Request, Response } from 'express';
import { TestParser } from '../services/TestParser';
import { FieldRulesService } from '../services/FieldRulesService';
import { CoverageItem } from '../types';

export function createCoverageRoutes(
  parser: TestParser,
  fieldService: FieldRulesService
): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const { tests } = parser.parseAll();
    const fields = fieldService.getFields();

    const pages = [
      { page: 'LoginPage', pathway: 'shared' },
      { page: 'WelcomePage', pathway: 'shared' },
      { page: 'InvestmentTypePage', pathway: 'shared' },
      { page: 'InvestorInfoPage', pathway: 'individual' },
      { page: 'EntityInfoPage', pathway: 'entity' },
      { page: 'PrimaryContactPage', pathway: 'shared' },
      { page: 'EligibilityPage', pathway: 'shared' },
    ];

    const pageKeywords: Record<string, string[]> = {
      LoginPage: ['login', 'access'],
      WelcomePage: ['welcome'],
      InvestmentTypePage: ['investment-type', 'investment type', 'pathway', 'commitment'],
      InvestorInfoPage: ['investor-info', 'investor info', 'investor information', 'individual'],
      EntityInfoPage: ['entity-info', 'entity info', 'entity information'],
      PrimaryContactPage: ['primary-contact', 'primary contact', 'advisor'],
      EligibilityPage: ['eligibility', 'certifications', 'accredited', 'qualified'],
    };

    const coverage: CoverageItem[] = pages.map(({ page, pathway }) => {
      const pageFields = fields.filter(
        (f: any) => f.page === page && f.status !== 'removed'
      );

      const keywords = pageKeywords[page] || [page.replace('Page', '').toLowerCase()];
      const relatedTests = tests.filter((t) => {
        const path = t.relativePath.toLowerCase();
        const desc = t.describe.toLowerCase();
        const title = t.fullTitle.toLowerCase();
        return keywords.some(
          (kw) => path.includes(kw) || desc.includes(kw) || title.includes(kw)
        );
      });

      const e2eTests = relatedTests.filter((t) => t.tags.includes('@e2e'));
      const unitTests = relatedTests.filter((t) => t.tags.includes('@unit'));

      const testedFieldIds = new Set<string>();
      for (const f of pageFields) {
        const fieldName = (f.label || f.id).toLowerCase();
        const hasTest = relatedTests.some(
          (t) =>
            t.name.toLowerCase().includes(fieldName) ||
            t.fullTitle.toLowerCase().includes(f.id)
        );
        if (hasTest) testedFieldIds.add(f.id);
      }

      return {
        page,
        pathway,
        totalFields: pageFields.length,
        testedFields: testedFieldIds.size,
        testCount: relatedTests.length,
        e2eCount: e2eTests.length,
        unitCount: unitTests.length,
      };
    });

    res.json(coverage);
  });

  return router;
}
