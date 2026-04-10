import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import {
  ListChecks,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  Play,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export function Dashboard() {
  const navigate = useNavigate();
  const { data: testStats } = useQuery({ queryKey: ['testStats'], queryFn: api.tests.stats });
  const { data: runStats } = useQuery({ queryKey: ['runStats'], queryFn: api.runs.stats });
  const { data: fieldStats } = useQuery({ queryKey: ['fieldStats'], queryFn: api.fields.stats });

  const trendData =
    runStats?.recentRuns
      ?.filter((r: any) => r.status === 'completed' && r.total > 0)
      .reverse()
      .map((r: any, i: number) => ({
        run: i + 1,
        passRate: Math.round((r.passed / r.total) * 100),
        passed: r.passed,
        failed: r.failed,
      })) || [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Overview of your Subdoc test automation suite"
        actions={
          <button className="btn-primary" onClick={() => navigate('/runner')}>
            <Play className="h-4 w-4" />
            Run Tests
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<ListChecks className="h-6 w-6 text-brand-600" />}
          label="Total Tests"
          value={testStats?.total ?? '...'}
          detail={`${Object.keys(testStats?.byFile || {}).length} files`}
        />
        <StatCard
          icon={<CheckCircle2 className="h-6 w-6 text-emerald-600" />}
          label="Pass Rate"
          value={runStats?.avgPassRate != null ? `${runStats.avgPassRate}%` : '--'}
          detail="Last 20 runs average"
        />
        <StatCard
          icon={<Clock className="h-6 w-6 text-amber-600" />}
          label="Total Runs"
          value={runStats?.totalRuns ?? 0}
          detail={runStats?.lastRun ? `Last: ${new Date(runStats.lastRun.started_at).toLocaleDateString()}` : 'No runs yet'}
        />
        <StatCard
          icon={<AlertTriangle className="h-6 w-6 text-red-600" />}
          label="Duplicate TC IDs"
          value={testStats?.duplicateTcIds?.length ?? 0}
          detail={testStats?.duplicateTcIds?.length ? 'Needs attention' : 'All unique'}
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Pass Rate Trend</h2>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="run" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [`${value}%`, 'Pass Rate']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb' }}
                />
                <Line
                  type="monotone"
                  dataKey="passRate"
                  stroke="#4f46e5"
                  strokeWidth={2}
                  dot={{ fill: '#4f46e5', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-64 items-center justify-center text-gray-400">
              <p>No completed runs yet. Run tests to see trends.</p>
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Tests by Pathway</h2>
          <div className="space-y-4">
            {testStats?.byPathway &&
              Object.entries(testStats.byPathway).map(([pathway, count]) => (
                <div key={pathway}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="capitalize font-medium text-gray-700">{pathway}</span>
                    <span className="text-gray-500">{count as number}</span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100">
                    <div
                      className="h-2 rounded-full bg-brand-500 transition-all"
                      style={{
                        width: `${((count as number) / (testStats?.total || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-4">
            <h3 className="mb-3 text-sm font-semibold text-gray-900">Top Tags</h3>
            <div className="flex flex-wrap gap-2">
              {testStats?.byTag &&
                Object.entries(testStats.byTag)
                  .sort(([, a], [, b]) => (b as number) - (a as number))
                  .slice(0, 8)
                  .map(([tag, count]) => (
                    <span key={tag} className="badge-blue cursor-pointer" onClick={() => navigate(`/catalog?tag=${tag.replace('@', '')}`)}>
                      {tag} ({count as number})
                    </span>
                  ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Recent Runs</h2>
          {runStats?.recentRuns?.length > 0 ? (
            <div className="space-y-3">
              {runStats.recentRuns.slice(0, 5).map((run: any) => (
                <div
                  key={run.id}
                  className="flex items-center justify-between rounded-lg border border-gray-100 p-3 hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate(`/runner?run=${run.id}`)}
                >
                  <div className="flex items-center gap-3">
                    {run.status === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : run.status === 'failed' ? (
                      <XCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <Clock className="h-5 w-5 text-amber-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Run #{run.id}
                        {run.tags_filter && <span className="ml-2 text-gray-400">{run.tags_filter}</span>}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(run.started_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <span className="text-emerald-600">{run.passed}P</span>
                    {' / '}
                    <span className="text-red-600">{run.failed}F</span>
                    {' / '}
                    <span className="text-gray-400">{run.skipped}S</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No runs recorded yet.</p>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Field Rules</h2>
          {fieldStats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-2xl font-bold text-brand-600">{fieldStats.activeFields}</p>
                  <p className="text-xs text-gray-500">Active Fields</p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-2xl font-bold text-gray-600">{fieldStats.fieldTypeCount}</p>
                  <p className="text-xs text-gray-500">Field Types</p>
                </div>
              </div>
              <div>
                <h3 className="mb-2 text-sm font-semibold text-gray-700">By Page</h3>
                {Object.entries(fieldStats.byPage || {}).map(([page, count]) => (
                  <div key={page} className="flex items-center justify-between py-1 text-sm">
                    <span className="text-gray-600">{page}</span>
                    <span className="font-medium text-gray-900">{count as number}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">Loading field rules...</p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail?: string;
}) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-50">
          {icon}
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {detail && <p className="text-xs text-gray-400">{detail}</p>}
        </div>
      </div>
    </div>
  );
}
