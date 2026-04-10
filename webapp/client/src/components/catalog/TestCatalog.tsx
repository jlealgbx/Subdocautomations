import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import { ParsedTest } from '../../types';
import {
  Search,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  FileText,
  FlaskConical,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
} from 'lucide-react';
import { clsx } from 'clsx';

const PATHWAY_COLORS: Record<string, string> = {
  individual: 'badge-blue',
  entity: 'badge-purple',
  shared: 'badge-gray',
};

const TAG_COLORS: Record<string, string> = {
  '@smoke': 'bg-emerald-100 text-emerald-800',
  '@e2e': 'bg-blue-100 text-blue-800',
  '@regression': 'bg-amber-100 text-amber-800',
  '@unit': 'bg-gray-100 text-gray-700',
  '@conditional': 'bg-violet-100 text-violet-800',
};

const CATEGORY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  valid: { label: 'Valid', color: 'text-emerald-700', bg: 'bg-emerald-100' },
  invalid: { label: 'Invalid', color: 'text-red-700', bg: 'bg-red-100' },
  boundary: { label: 'Boundary', color: 'text-amber-700', bg: 'bg-amber-100' },
};

type TabId = 'spec' | 'field-rules';

export function TestCatalog() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(
    (searchParams.get('tab') as TabId) || 'spec'
  );

  const { data: specData } = useQuery({
    queryKey: ['tests', {}],
    queryFn: () => api.tests.list(),
  });

  const { data: fieldCasesData } = useQuery({
    queryKey: ['fieldTestCases', {}],
    queryFn: () => api.fields.testCases(),
  });

  const specCount = specData?.total ?? 0;
  const fieldCasesCount = fieldCasesData?.totalUnfiltered ?? 0;

  return (
    <div>
      <PageHeader
        title="Test Catalog"
        description={`${specCount + fieldCasesCount} total test cases — ${specCount} spec tests, ${fieldCasesCount} field validation cases`}
      />

      <div className="mb-6 flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 p-1">
        <TabButton
          active={activeTab === 'spec'}
          onClick={() => setActiveTab('spec')}
          icon={<FlaskConical className="h-4 w-4" />}
          label="Spec Tests"
          count={specCount}
        />
        <TabButton
          active={activeTab === 'field-rules'}
          onClick={() => setActiveTab('field-rules')}
          icon={<ShieldCheck className="h-4 w-4" />}
          label="Field Validation Cases"
          count={fieldCasesCount}
        />
      </div>

      {activeTab === 'spec' ? <SpecTestsTab /> : <FieldValidationTab />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count: number;
}) {
  return (
    <button
      className={clsx(
        'flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors',
        active
          ? 'bg-white text-gray-900 shadow-sm'
          : 'text-gray-500 hover:text-gray-700'
      )}
      onClick={onClick}
    >
      {icon}
      {label}
      <span
        className={clsx(
          'rounded-full px-2 py-0.5 text-xs font-bold',
          active ? 'bg-brand-100 text-brand-700' : 'bg-gray-200 text-gray-500'
        )}
      >
        {count}
      </span>
    </button>
  );
}

/* ── Spec Tests Tab (original behavior) ── */

function SpecTestsTab() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') || '');
  const [selectedPathway, setSelectedPathway] = useState(searchParams.get('pathway') || '');
  const [selectedFile, setSelectedFile] = useState('');
  const [expandedTest, setExpandedTest] = useState<string | null>(null);

  const params: Record<string, string> = {};
  if (search) params.search = search;
  if (selectedTag) params.tag = selectedTag;
  if (selectedPathway) params.pathway = selectedPathway;
  if (selectedFile) params.file = selectedFile;

  const { data, isLoading } = useQuery({
    queryKey: ['tests', params],
    queryFn: () => api.tests.list(params),
  });

  const { data: tags } = useQuery({ queryKey: ['tags'], queryFn: api.tests.tags });
  const { data: files } = useQuery({ queryKey: ['files'], queryFn: api.tests.files });
  const { data: duplicates } = useQuery({ queryKey: ['duplicates'], queryFn: api.tests.duplicates });

  const tests = data?.tests || [];
  const duplicateIds = new Set(Object.keys(duplicates || {}));

  const grouped = tests.reduce((acc: Record<string, ParsedTest[]>, test: ParsedTest) => {
    const key = test.describe || 'Ungrouped';
    if (!acc[key]) acc[key] = [];
    acc[key].push(test);
    return acc;
  }, {});

  return (
    <>
      <div className="card mb-6 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search spec tests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>

          <select
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="select w-44"
          >
            <option value="">All Tags</option>
            {tags?.map((tag: string) => (
              <option key={tag} value={tag.replace('@', '')}>
                {tag}
              </option>
            ))}
          </select>

          <select
            value={selectedPathway}
            onChange={(e) => setSelectedPathway(e.target.value)}
            className="select w-36"
          >
            <option value="">All Pathways</option>
            <option value="individual">Individual</option>
            <option value="entity">Entity</option>
            <option value="shared">Shared</option>
          </select>

          <select
            value={selectedFile}
            onChange={(e) => setSelectedFile(e.target.value)}
            className="select w-64"
          >
            <option value="">All Files</option>
            {files?.map((f: string) => (
              <option key={f} value={f}>
                {f.replace('tests/', '')}
              </option>
            ))}
          </select>

          {(search || selectedTag || selectedPathway || selectedFile) && (
            <button
              className="btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setSelectedTag('');
                setSelectedPathway('');
                setSelectedFile('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {duplicateIds.size > 0 && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <p className="text-sm font-medium text-amber-800">
              Duplicate TC IDs detected: {[...duplicateIds].join(', ')}
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="card p-12 text-center text-gray-400">Loading tests...</div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([describe, groupTests]) => (
            <DescribeGroup
              key={describe}
              name={describe}
              tests={groupTests}
              duplicateIds={duplicateIds}
              expandedTest={expandedTest}
              onToggleTest={setExpandedTest}
            />
          ))}

          {tests.length === 0 && (
            <div className="card p-12 text-center text-gray-400">
              No tests found matching your filters.
            </div>
          )}
        </div>
      )}
    </>
  );
}

/* ── Field Validation Cases Tab ── */

interface FieldCase {
  id: string;
  label: string;
  value?: string;
  expectError?: boolean;
  note?: string;
  category: 'valid' | 'invalid' | 'boundary';
  fieldType: string;
  fieldTypeDescription: string;
  usedByFields: Array<{ id: string; label: string; page: string; pathway: string[] }>;
}

function FieldValidationTab() {
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  const params: Record<string, string> = {};
  if (selectedType) params.fieldType = selectedType;
  if (selectedCategory) params.category = selectedCategory;
  if (search) params.search = search;

  const { data, isLoading } = useQuery({
    queryKey: ['fieldTestCases', params],
    queryFn: () => api.fields.testCases(params),
  });

  const { data: unfilteredData } = useQuery({
    queryKey: ['fieldTestCases', {}],
    queryFn: () => api.fields.testCases(),
  });

  const cases: FieldCase[] = data?.cases || [];
  const byType = unfilteredData?.byType || {};
  const byCategory = unfilteredData?.byCategory || {};

  const grouped = cases.reduce((acc: Record<string, FieldCase[]>, c: FieldCase) => {
    if (!acc[c.fieldType]) acc[c.fieldType] = [];
    acc[c.fieldType].push(c);
    return acc;
  }, {});

  const typeNames = Object.keys(byType).sort();

  return (
    <>
      <div className="card mb-6 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search field validation cases..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="select w-48"
          >
            <option value="">All Field Types</option>
            {typeNames.map((t) => (
              <option key={t} value={t}>
                {t} ({byType[t]})
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="select w-40"
          >
            <option value="">All Categories</option>
            <option value="valid">Valid ({byCategory.valid || 0})</option>
            <option value="invalid">Invalid ({byCategory.invalid || 0})</option>
            <option value="boundary">Boundary ({byCategory.boundary || 0})</option>
          </select>

          {(search || selectedType || selectedCategory) && (
            <button
              className="btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setSelectedType('');
                setSelectedCategory('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        {(['valid', 'invalid', 'boundary'] as const).map((cat) => {
          const cfg = CATEGORY_CONFIG[cat];
          return (
            <div key={cat} className="card p-4 text-center">
              <p className={clsx('text-2xl font-bold', cfg.color)}>
                {byCategory[cat] || 0}
              </p>
              <p className="text-xs text-gray-500">{cfg.label} Cases</p>
            </div>
          );
        })}
      </div>

      {isLoading ? (
        <div className="card p-12 text-center text-gray-400">Loading field validation cases...</div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([typeName, typeCases]) => (
            <FieldTypeGroup key={typeName} typeName={typeName} cases={typeCases} />
          ))}

          {cases.length === 0 && (
            <div className="card p-12 text-center text-gray-400">
              No field validation cases found matching your filters.
            </div>
          )}
        </div>
      )}
    </>
  );
}

function FieldTypeGroup({ typeName, cases }: { typeName: string; cases: FieldCase[] }) {
  const [collapsed, setCollapsed] = useState(false);
  const desc = cases[0]?.fieldTypeDescription || '';
  const validCount = cases.filter((c) => c.category === 'valid').length;
  const invalidCount = cases.filter((c) => c.category === 'invalid').length;
  const boundaryCount = cases.filter((c) => c.category === 'boundary').length;

  return (
    <div className="card overflow-hidden">
      <button
        className="flex w-full items-center justify-between px-5 py-3 hover:bg-gray-50"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          {collapsed ? (
            <ChevronRight className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          )}
          <h3 className="text-sm font-semibold text-gray-900 font-mono">{typeName}</h3>
          <span className="text-xs text-gray-500">{desc}</span>
        </div>
        <div className="flex items-center gap-2">
          {validCount > 0 && (
            <span className="badge bg-emerald-100 text-emerald-700 text-xs">{validCount} valid</span>
          )}
          {invalidCount > 0 && (
            <span className="badge bg-red-100 text-red-700 text-xs">{invalidCount} invalid</span>
          )}
          {boundaryCount > 0 && (
            <span className="badge bg-amber-100 text-amber-700 text-xs">{boundaryCount} boundary</span>
          )}
        </div>
      </button>

      {!collapsed && (
        <div className="border-t border-gray-100">
          {cases.map((c) => (
            <FieldCaseRow key={c.id} testCase={c} />
          ))}
        </div>
      )}
    </div>
  );
}

function FieldCaseRow({ testCase }: { testCase: FieldCase }) {
  const [expanded, setExpanded] = useState(false);
  const cfg = CATEGORY_CONFIG[testCase.category];

  return (
    <div className="border-b border-gray-50 last:border-0">
      <button
        className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-gray-50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-brand-600">{testCase.id}</span>
            <span className="text-sm text-gray-800">{testCase.label}</span>
          </div>
          {testCase.value !== undefined && (
            <code className="mt-0.5 block truncate rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-600">
              {testCase.value === '' ? '(empty string)' : testCase.value}
            </code>
          )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={clsx('badge text-xs', cfg.bg, cfg.color)}>{cfg.label}</span>
          {testCase.expectError === true && (
            <span className="flex items-center gap-1 badge bg-red-50 text-red-600 text-xs">
              <XCircle className="h-3 w-3" /> expect error
            </span>
          )}
          {testCase.expectError === false && (
            <span className="flex items-center gap-1 badge bg-emerald-50 text-emerald-600 text-xs">
              <CheckCircle2 className="h-3 w-3" /> expect pass
            </span>
          )}
          {testCase.expectError === undefined && (
            <span className="flex items-center gap-1 badge bg-gray-50 text-gray-500 text-xs">
              <HelpCircle className="h-3 w-3" /> observe
            </span>
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Field Type:</span>{' '}
              <span className="font-mono text-xs text-gray-700">{testCase.fieldType}</span>
            </div>
            <div>
              <span className="text-gray-500">Category:</span>{' '}
              <span className={clsx('text-xs font-medium', cfg.color)}>{cfg.label}</span>
            </div>
            {testCase.value !== undefined && (
              <div className="col-span-2">
                <span className="text-gray-500">Test Value:</span>{' '}
                <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-700">
                  {testCase.value === '' ? '(empty string)' : testCase.value}
                </code>
              </div>
            )}
            {testCase.note && (
              <div className="col-span-2">
                <span className="text-gray-500">Note:</span>{' '}
                <span className="text-xs italic text-gray-600">{testCase.note}</span>
              </div>
            )}
            {testCase.usedByFields.length > 0 && (
              <div className="col-span-2">
                <span className="text-gray-500">Used by Fields:</span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {testCase.usedByFields.map((f) => (
                    <span
                      key={f.id}
                      className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
                    >
                      <span className="font-mono font-bold">{f.id}</span>
                      <span className="text-gray-400">({f.page})</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Spec Tests sub-components ── */

function DescribeGroup({
  name,
  tests,
  duplicateIds,
  expandedTest,
  onToggleTest,
}: {
  name: string;
  tests: ParsedTest[];
  duplicateIds: Set<string>;
  expandedTest: string | null;
  onToggleTest: (id: string | null) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const file = tests[0]?.relativePath?.replace('tests/', '') || '';

  return (
    <div className="card overflow-hidden">
      <button
        className="flex w-full items-center justify-between px-5 py-3 hover:bg-gray-50"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-3">
          {collapsed ? (
            <ChevronRight className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          )}
          <h3 className="text-sm font-semibold text-gray-900">{name}</h3>
          <span className="badge-gray">{tests.length} tests</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <FileText className="h-3.5 w-3.5" />
          {file}
        </div>
      </button>

      {!collapsed && (
        <div className="border-t border-gray-100">
          {tests.map((test) => (
            <TestRow
              key={test.id}
              test={test}
              isDuplicate={duplicateIds.has(test.tcId)}
              isExpanded={expandedTest === test.id}
              onToggle={() =>
                onToggleTest(expandedTest === test.id ? null : test.id)
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TestRow({
  test,
  isDuplicate,
  isExpanded,
  onToggle,
}: {
  test: ParsedTest;
  isDuplicate: boolean;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-b border-gray-50 last:border-0">
      <button
        className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-gray-50"
        onClick={onToggle}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {test.tcId && (
              <span
                className={clsx(
                  'font-mono text-xs font-bold',
                  isDuplicate ? 'text-amber-600' : 'text-brand-600'
                )}
              >
                {test.tcId}
              </span>
            )}
            {isDuplicate && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
            <span className="text-sm text-gray-800 truncate">{test.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={PATHWAY_COLORS[test.pathway] || 'badge-gray'}>
            {test.pathway}
          </span>
          {test.tags.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className={clsx(
                'badge',
                TAG_COLORS[tag] || 'bg-gray-100 text-gray-600'
              )}
            >
              {tag}
            </span>
          ))}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-5 py-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">File:</span>{' '}
              <span className="font-mono text-xs text-gray-700">{test.relativePath}</span>
            </div>
            <div>
              <span className="text-gray-500">Line:</span>{' '}
              <span className="font-mono text-xs text-gray-700">{test.line}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">Full Title:</span>{' '}
              <span className="text-gray-700">{test.fullTitle}</span>
            </div>
            <div className="col-span-2">
              <span className="text-gray-500">Tags:</span>{' '}
              <span className="text-gray-700">{test.tags.join(', ')}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
