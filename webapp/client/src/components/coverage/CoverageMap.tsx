import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import { CoverageItem } from '../../types';
import { clsx } from 'clsx';
import { Shield, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

const WIZARD_STEPS = [
  { page: 'LoginPage', label: 'Login', pathway: 'shared' },
  { page: 'WelcomePage', label: 'Welcome', pathway: 'shared' },
  { page: 'InvestmentTypePage', label: 'Investment Type', pathway: 'shared' },
];

const INDIVIDUAL_STEPS = [
  { page: 'InvestorInfoPage', label: 'Investor Info', pathway: 'individual' },
  { page: 'PrimaryContactPage', label: 'Primary Contact', pathway: 'shared' },
  { page: 'EligibilityPage', label: 'Eligibility', pathway: 'shared' },
];

const ENTITY_STEPS = [
  { page: 'EntityInfoPage', label: 'Entity Info', pathway: 'entity' },
  { page: 'PrimaryContactPage', label: 'Primary Contact', pathway: 'shared' },
  { page: 'EligibilityPage', label: 'Eligibility', pathway: 'shared' },
];

export function CoverageMap() {
  const { data: coverage, isLoading } = useQuery({
    queryKey: ['coverage'],
    queryFn: api.coverage.get,
  });

  const { data: testStats } = useQuery({ queryKey: ['testStats'], queryFn: api.tests.stats });

  const coverageMap = new Map<string, CoverageItem>();
  (coverage || []).forEach((c: CoverageItem) => coverageMap.set(c.page, c));

  const getCoverage = (page: string): CoverageItem => {
    return (
      coverageMap.get(page) || {
        page,
        pathway: 'shared',
        totalFields: 0,
        testedFields: 0,
        testCount: 0,
        e2eCount: 0,
        unitCount: 0,
      }
    );
  };

  const getCoverageLevel = (c: CoverageItem): 'high' | 'medium' | 'low' | 'none' => {
    if (c.testCount === 0) return 'none';
    if (c.e2eCount > 0 && c.unitCount > 0) return 'high';
    if (c.e2eCount > 0 || c.testCount >= 3) return 'medium';
    return 'low';
  };

  return (
    <div>
      <PageHeader
        title="Coverage Map"
        description="Test coverage across the subscription document wizard flow"
      />

      {/* Summary Stats */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{testStats?.total || 0}</p>
          <p className="text-xs text-gray-500">Total Tests</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">
            {testStats?.byTag?.['@e2e'] || 0}
          </p>
          <p className="text-xs text-gray-500">E2E Tests</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">
            {testStats?.byTag?.['@unit'] || 0}
          </p>
          <p className="text-xs text-gray-500">Unit Tests</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">
            {testStats?.byTag?.['@smoke'] || 0}
          </p>
          <p className="text-xs text-gray-500">Smoke Tests</p>
        </div>
      </div>

      {isLoading ? (
        <div className="card p-12 text-center text-gray-400">Loading coverage data...</div>
      ) : (
        <div className="space-y-8">
          {/* Shared Entry Steps */}
          <div>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Shared Entry Flow</h2>
            <div className="flex items-center gap-2">
              {WIZARD_STEPS.map((step, i) => (
                <div key={step.page} className="flex items-center gap-2">
                  <StepCard step={step} coverage={getCoverage(step.page)} level={getCoverageLevel(getCoverage(step.page))} />
                  {i < WIZARD_STEPS.length - 1 && (
                    <ArrowRight className="h-5 w-5 text-gray-300 flex-shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Branching Pathways */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 text-lg font-semibold text-brand-600">Individual Pathway</h2>
              <div className="space-y-3">
                {INDIVIDUAL_STEPS.map((step) => (
                  <StepCard
                    key={`ind-${step.page}`}
                    step={step}
                    coverage={getCoverage(step.page)}
                    level={getCoverageLevel(getCoverage(step.page))}
                    wide
                  />
                ))}
                <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-gray-200 p-4 text-sm text-gray-400">
                  Summary Review / Acknowledgement
                </div>
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-lg font-semibold text-purple-600">Entity Pathway</h2>
              <div className="space-y-3">
                {ENTITY_STEPS.map((step) => (
                  <StepCard
                    key={`ent-${step.page}`}
                    step={step}
                    coverage={getCoverage(step.page)}
                    level={getCoverageLevel(getCoverage(step.page))}
                    wide
                  />
                ))}
                <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-gray-200 p-4 text-sm text-gray-400">
                  Summary Review / Acknowledgement
                </div>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="card p-4">
            <h3 className="mb-3 text-sm font-semibold text-gray-900">Coverage Legend</h3>
            <div className="flex flex-wrap gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-gray-600">High — E2E + Unit tests</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-amber-500" />
                <span className="text-gray-600">Medium — E2E or 3+ tests</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500" />
                <span className="text-gray-600">Low — Few tests</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-gray-300" />
                <span className="text-gray-600">None — No tests</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepCard({
  step,
  coverage,
  level,
  wide,
}: {
  step: { page: string; label: string; pathway: string };
  coverage: CoverageItem;
  level: 'high' | 'medium' | 'low' | 'none';
  wide?: boolean;
}) {
  const colors = {
    high: 'border-emerald-300 bg-emerald-50',
    medium: 'border-amber-300 bg-amber-50',
    low: 'border-red-300 bg-red-50',
    none: 'border-gray-200 bg-gray-50',
  };

  const iconColors = {
    high: 'text-emerald-600',
    medium: 'text-amber-600',
    low: 'text-red-600',
    none: 'text-gray-400',
  };

  return (
    <div
      className={clsx(
        'rounded-lg border-2 p-4 transition-colors',
        colors[level],
        wide ? 'w-full' : 'min-w-[180px]'
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {level === 'high' ? (
            <CheckCircle2 className={clsx('h-5 w-5', iconColors[level])} />
          ) : level === 'none' ? (
            <Shield className={clsx('h-5 w-5', iconColors[level])} />
          ) : (
            <AlertTriangle className={clsx('h-5 w-5', iconColors[level])} />
          )}
          <h3 className="font-semibold text-gray-900 text-sm">{step.label}</h3>
        </div>
        <span className="badge-gray text-xs">{coverage.testCount} tests</span>
      </div>

      {coverage.totalFields > 0 && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
            <span>Field Coverage</span>
            <span>
              {coverage.testedFields}/{coverage.totalFields}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-gray-200">
            <div
              className={clsx('h-1.5 rounded-full', {
                'bg-emerald-500': level === 'high',
                'bg-amber-500': level === 'medium',
                'bg-red-500': level === 'low',
                'bg-gray-300': level === 'none',
              })}
              style={{
                width: `${coverage.totalFields > 0 ? (coverage.testedFields / coverage.totalFields) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {wide && (
        <div className="mt-2 flex gap-4 text-xs text-gray-500">
          <span>E2E: {coverage.e2eCount}</span>
          <span>Unit: {coverage.unitCount}</span>
        </div>
      )}
    </div>
  );
}
