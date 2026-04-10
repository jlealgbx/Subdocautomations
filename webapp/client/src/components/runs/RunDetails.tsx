import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import { TestRun, TestResult, TestStep } from '../../types';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  FileCode,
  Zap,
  Filter,
  Copy,
  Check,
  Wand2,
} from 'lucide-react';
import { clsx } from 'clsx';

type StatusFilter = 'all' | 'passed' | 'failed' | 'skipped';

export function RunDetails() {
  const { id } = useParams<{ id: string }>();
  const runId = parseInt(id || '0');
  const navigate = useNavigate();

  const fixAgentMutation = useMutation({
    mutationFn: (testResultId: number) =>
      api.agents.launch({ type: 'fix-test', runId, testResultId }),
    onSuccess: () => navigate('/agents'),
  });

  const [launchingResultId, setLaunchingResultId] = useState<number | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['run-detail', runId],
    queryFn: () => api.runs.getDetailed(runId),
    enabled: runId > 0,
    refetchInterval: (query) => {
      const run = query.state.data?.run as TestRun | undefined;
      return run?.status === 'running' ? 3000 : false;
    },
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedResults, setExpandedResults] = useState<Set<number>>(new Set());
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const run: TestRun | undefined = data?.run;
  const results: TestResult[] = data?.results || [];

  const filteredResults = useMemo(() => {
    if (statusFilter === 'all') return results;
    return results.filter((r) => r.status === statusFilter);
  }, [results, statusFilter]);

  const failedResults = useMemo(() => results.filter((r) => r.status === 'failed'), [results]);

  const toggleExpand = (resultId: number) => {
    setExpandedResults((prev) => {
      const next = new Set(prev);
      if (next.has(resultId)) next.delete(resultId);
      else next.add(resultId);
      return next;
    });
  };

  const expandAllFailed = () => {
    setExpandedResults(new Set(failedResults.map((r) => r.id)));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-600" />
      </div>
    );
  }

  if (isError || !run) {
    return (
      <div className="text-center py-20">
        <XCircle className="mx-auto h-12 w-12 text-red-400" />
        <h2 className="mt-4 text-lg font-semibold text-gray-900">Run not found</h2>
        <Link to="/runner" className="mt-2 text-sm text-brand-600 hover:underline">
          Back to Test Runner
        </Link>
      </div>
    );
  }

  const passRate = run.total > 0 ? Math.round((run.passed / run.total) * 100) : 0;
  const durationStr = run.duration_ms ? `${(run.duration_ms / 1000).toFixed(1)}s` : '—';

  return (
    <div>
      <PageHeader
        title={`Run #${run.id}`}
        description={`${new Date(run.started_at).toLocaleString()} — ${run.browser} · ${run.headed ? 'Headed' : 'Headless'}`}
        actions={
          <Link to="/runner" className="btn-secondary text-sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Runner
          </Link>
        }
      />

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Status"
          value={run.status}
          color={run.status === 'completed' ? 'emerald' : run.status === 'failed' ? 'red' : 'blue'}
        />
        <StatCard label="Total" value={String(run.total)} color="gray" />
        <StatCard label="Passed" value={String(run.passed)} color="emerald" />
        <StatCard label="Failed" value={String(run.failed)} color="red" />
        <StatCard label="Duration" value={durationStr} color="gray" />
      </div>

      {/* Pass Rate Bar */}
      <div className="mb-6 card p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Pass Rate</span>
          <span
            className={clsx(
              'text-lg font-bold',
              passRate >= 90 ? 'text-emerald-600' : passRate >= 50 ? 'text-amber-600' : 'text-red-600'
            )}
          >
            {passRate}%
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className={clsx(
              'h-full rounded-full transition-all duration-500',
              passRate >= 90 ? 'bg-emerald-500' : passRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
            )}
            style={{ width: `${passRate}%` }}
          />
        </div>
      </div>

      {/* Failure Spotlight */}
      {failedResults.length > 0 && (
        <div className="mb-6 card border-red-200 bg-red-50 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <h2 className="text-base font-semibold text-red-900">
                Failure Spotlight — {failedResults.length} test{failedResults.length > 1 ? 's' : ''} failed
              </h2>
            </div>
            <button className="text-xs text-red-700 hover:underline" onClick={expandAllFailed}>
              Expand all failures
            </button>
          </div>
          <div className="space-y-2">
            {failedResults.map((r) => (
              <div key={r.id} className="rounded-lg bg-white border border-red-200 px-3 py-2">
                <div className="flex items-start gap-2">
                  <button
                    className="flex flex-1 items-start gap-2 text-left min-w-0"
                    onClick={() => toggleExpand(r.id)}
                  >
                    <XCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 break-words">{r.test_name}</p>
                      {r.error_message && (
                        <p className="mt-0.5 text-xs text-red-600 line-clamp-2 font-mono">
                          {r.error_message}
                        </p>
                      )}
                    </div>
                  </button>
                  <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
                    <span className="text-xs text-gray-400">
                      {r.duration_ms ? `${(r.duration_ms / 1000).toFixed(1)}s` : ''}
                    </span>
                    <button
                      title="Fix with Cursor Agent"
                      className={clsx(
                        'rounded p-1 transition-colors',
                        launchingResultId === r.id
                          ? 'text-brand-500'
                          : 'text-gray-400 hover:text-brand-600 hover:bg-brand-50'
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLaunchingResultId(r.id);
                        fixAgentMutation.mutate(r.id);
                      }}
                      disabled={fixAgentMutation.isPending}
                    >
                      <Wand2 className="h-4 w-4" />
                    </button>
                    {r.error_message && (
                      <button
                        title="Copy error output"
                        className={clsx(
                          'rounded p-1 transition-colors',
                          copiedId === r.id
                            ? 'text-emerald-500'
                            : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(r.error_message || '');
                          setCopiedId(r.id);
                          setTimeout(() => setCopiedId(null), 2000);
                        }}
                      >
                        {copiedId === r.id ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                {expandedResults.has(r.id) && (
                  <ResultDetail result={r} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Results Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-gray-900">
            All Results ({filteredResults.length})
          </h2>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            {(['all', 'passed', 'failed', 'skipped'] as StatusFilter[]).map((s) => (
              <button
                key={s}
                className={clsx(
                  'badge text-xs cursor-pointer',
                  statusFilter === s
                    ? s === 'failed'
                      ? 'bg-red-100 text-red-700 ring-1 ring-red-300'
                      : s === 'passed'
                        ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300'
                        : 'bg-brand-100 text-brand-700 ring-1 ring-brand-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
                onClick={() => setStatusFilter(s)}
              >
                {s === 'all' ? `All (${results.length})` : `${s} (${results.filter((r) => r.status === s).length})`}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredResults.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-gray-400">
              No results match the current filter.
            </p>
          )}
          {filteredResults.map((r) => (
            <div key={r.id}>
              <button
                className="flex w-full items-center gap-3 px-5 py-3 hover:bg-gray-50 text-left"
                onClick={() => toggleExpand(r.id)}
              >
                <StatusIcon status={r.status} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 break-words">{r.test_name}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-400">
                    {r.tc_id && (
                      <span className="badge bg-gray-100 text-gray-600 text-[10px]">{r.tc_id}</span>
                    )}
                    {r.file_path && (
                      <span className="flex items-center gap-1">
                        <FileCode className="h-3 w-3" />
                        {r.file_path.split('/').pop()}
                      </span>
                    )}
                    {r.steps && r.steps.length > 0 && (
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        {r.steps.length} step{r.steps.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-xs text-gray-400">
                    {r.duration_ms ? `${(r.duration_ms / 1000).toFixed(1)}s` : '—'}
                  </span>
                  {expandedResults.has(r.id) ? (
                    <ChevronDown className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </button>
              {expandedResults.has(r.id) && (
                <ResultDetail result={r} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Config Footer */}
      <div className="mt-6 card p-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Run Configuration</h3>
        <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm lg:grid-cols-4">
          <ConfigItem label="Browser" value={run.browser} />
          <ConfigItem label="Mode" value={run.headed ? 'Headed' : 'Headless'} />
          <ConfigItem label="Slow Mo" value={`${run.slow_mo}ms`} />
          <ConfigItem label="Video" value={run.video_enabled ? 'On' : 'Off'} />
          <ConfigItem label="Trace" value={run.trace_enabled ? 'On' : 'Off'} />
          {run.tags_filter && <ConfigItem label="Filter" value={run.tags_filter} />}
        </div>
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === 'passed') return <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />;
  if (status === 'failed') return <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />;
  if (status === 'skipped') return <MinusCircle className="h-5 w-5 text-gray-400 flex-shrink-0" />;
  if (status === 'flaky') return <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />;
  return <Clock className="h-5 w-5 text-blue-500 flex-shrink-0" />;
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  const colorMap: Record<string, string> = {
    emerald: 'text-emerald-600',
    red: 'text-red-600',
    blue: 'text-blue-600',
    amber: 'text-amber-600',
    gray: 'text-gray-900',
  };
  return (
    <div className="card p-4 text-center">
      <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
      <p className={clsx('mt-1 text-xl font-bold', colorMap[color] || 'text-gray-900')}>
        {value}
      </p>
    </div>
  );
}

function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}:</span>
      <span className="text-gray-700 font-medium">{value}</span>
    </div>
  );
}

function ResultDetail({ result }: { result: TestResult }) {
  const steps = result.steps || [];
  const hasSteps = steps.length > 0;

  return (
    <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 space-y-3">
      {/* Error Message */}
      {result.error_message && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3">
          <p className="text-xs font-semibold text-red-700 mb-1">Error</p>
          <pre className="text-xs text-red-800 font-mono whitespace-pre-wrap break-all max-h-60 overflow-auto">
            {result.error_message}
          </pre>
        </div>
      )}

      {/* Steps */}
      {hasSteps && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
            Test Steps ({steps.length})
          </p>
          <div className="space-y-1">
            {steps.map((step) => (
              <StepRow key={step.id} step={step} />
            ))}
          </div>
        </div>
      )}

      {/* Metadata Row */}
      <div className="flex flex-wrap gap-3 text-xs text-gray-400">
        {result.file_path && (
          <span className="flex items-center gap-1">
            <FileCode className="h-3 w-3" /> {result.file_path}
          </span>
        )}
        {result.retry_count > 0 && (
          <span>Retries: {result.retry_count}</span>
        )}
        <span>Duration: {result.duration_ms ? `${(result.duration_ms / 1000).toFixed(1)}s` : '—'}</span>
      </div>
    </div>
  );
}

function StepRow({ step }: { step: TestStep }) {
  const [expanded, setExpanded] = useState(false);
  const hasFailed = step.status === 'failed';

  return (
    <div
      className={clsx(
        'rounded border px-3 py-1.5',
        hasFailed ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white'
      )}
    >
      <button
        className="flex w-full items-center gap-2 text-left"
        onClick={() => hasFailed && setExpanded(!expanded)}
        disabled={!hasFailed}
      >
        <span className="text-xs text-gray-400 font-mono w-5 text-right flex-shrink-0">
          {step.step_index + 1}
        </span>
        {hasFailed ? (
          <XCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 flex-shrink-0" />
        )}
        <span className={clsx('text-xs flex-1 truncate', hasFailed ? 'text-red-800' : 'text-gray-700')}>
          {step.title}
        </span>
        <span className="text-[10px] text-gray-400 flex-shrink-0">
          {step.duration_ms > 0 ? `${(step.duration_ms / 1000).toFixed(1)}s` : ''}
        </span>
        {hasFailed && (
          expanded ? <ChevronDown className="h-3 w-3 text-gray-400" /> : <ChevronRight className="h-3 w-3 text-gray-400" />
        )}
      </button>
      {expanded && step.error_message && (
        <pre className="mt-1 ml-7 text-[10px] text-red-700 font-mono whitespace-pre-wrap break-all max-h-40 overflow-auto">
          {step.error_message}
        </pre>
      )}
    </div>
  );
}
