/**
 * DocuSign Analytics Dashboard - React Component
 *
 * Drop this into your existing React app. It fetches from
 * the /api/docusign/dashboard endpoint and renders:
 *
 * 1. KPI Cards (completion rate, avg time-to-sign, pending, declined)
 * 2. Envelope Volume chart (daily sent vs completed)
 * 3. Signing Funnel (Sent → Delivered → Completed)
 * 4. SLA Breach alerts
 * 5. Recent Activity feed
 * 6. Status Breakdown donut
 *
 * Dependencies: recharts (npm install recharts)
 * Styling: Tailwind utility classes
 */

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';

const API_BASE = '/api/docusign';

const STATUS_COLORS = {
  completed: '#10B981',
  sent: '#3B82F6',
  delivered: '#8B5CF6',
  declined: '#EF4444',
  voided: '#6B7280',
  created: '#F59E0B',
};

const PIE_COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#EF4444', '#6B7280', '#F59E0B'];

function formatMinutes(mins) {
  if (mins === null || mins === undefined) return '—';
  if (mins < 60) return `${Math.round(mins)}m`;
  if (mins < 1440) return `${(mins / 60).toFixed(1)}h`;
  return `${(mins / 1440).toFixed(1)}d`;
}

function formatPercent(val) {
  if (val === null || val === undefined) return '—';
  return `${val}%`;
}

// ── KPI Card ──
function KPICard({ title, value, subtitle, color = 'blue', icon }) {
  const colorMap = {
    green: 'border-green-500 bg-green-50',
    red: 'border-red-500 bg-red-50',
    blue: 'border-blue-500 bg-blue-50',
    yellow: 'border-yellow-500 bg-yellow-50',
    purple: 'border-purple-500 bg-purple-50',
    gray: 'border-gray-400 bg-gray-50',
  };

  return (
    <div className={`rounded-lg border-l-4 p-4 shadow-sm ${colorMap[color] || colorMap.blue}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        {icon && <div className="text-3xl opacity-40">{icon}</div>}
      </div>
    </div>
  );
}

// ── Signing Funnel ──
function SigningFunnel({ funnel }) {
  if (!funnel || funnel.length === 0) return null;
  const maxCount = Math.max(...funnel.map(s => s.count));

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Signing Funnel</h3>
      <div className="space-y-3">
        {funnel.map((stage, i) => (
          <div key={stage.stage}>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-gray-700">{stage.stage}</span>
              <span className="text-gray-500">{stage.count} ({stage.percentage}%)</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-500 rounded-full h-3 transition-all duration-500"
                style={{
                  width: `${maxCount > 0 ? (stage.count / maxCount) * 100 : 0}%`,
                  opacity: 1 - i * 0.15,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── SLA Breaches Table ──
function SLABreaches({ breaches }) {
  if (!breaches || breaches.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">SLA Monitoring</h3>
        <p className="text-green-600 text-sm">All envelopes within SLA threshold.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-red-700 mb-4">
        SLA Breaches ({breaches.length})
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b">
              <th className="pb-2">Subject</th>
              <th className="pb-2">Recipient</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Waiting</th>
            </tr>
          </thead>
          <tbody>
            {breaches.slice(0, 10).map((b) => (
              <tr key={b.envelopeId} className="border-b border-gray-100">
                <td className="py-2 max-w-xs truncate">{b.emailSubject}</td>
                <td className="py-2">{b.recipientName}</td>
                <td className="py-2">
                  <span className="px-2 py-0.5 rounded text-xs bg-yellow-100 text-yellow-800">
                    {b.status}
                  </span>
                </td>
                <td className="py-2 text-red-600 font-medium">
                  {b.hoursWaiting.toFixed(1)}h
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Recent Activity Feed ──
function RecentActivity({ activities }) {
  if (!activities || activities.length === 0) return null;

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Activity</h3>
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {activities.map((a, i) => (
          <div key={`${a.envelopeId}-${i}`} className="flex items-start gap-3 text-sm">
            <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
              a.action.includes('completed') ? 'bg-green-500' :
              a.action.includes('Signed') ? 'bg-green-400' :
              a.action.includes('Declined') ? 'bg-red-500' :
              a.action.includes('sent') ? 'bg-blue-500' :
              'bg-gray-400'
            }`} />
            <div className="flex-1 min-w-0">
              <p className="text-gray-800 truncate">
                <span className="font-medium">{a.recipientName}</span>
                {' — '}
                {a.action}
              </p>
              <p className="text-gray-400 text-xs">
                {a.emailSubject} &middot;{' '}
                {new Date(a.timestamp).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main Dashboard ──
export default function DocuSignDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/dashboard?days=${days}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      setData(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchDashboard();
    // Auto-refresh every 5 minutes
    const interval = setInterval(fetchDashboard, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading DocuSign analytics...</div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-700">Failed to load DocuSign analytics: {error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-2 text-sm text-red-600 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { envelopeMetrics: em, recipientMetrics: rm, funnel, timeSeries, recentActivity, slaBreaches } = data;

  // Prepare pie chart data from status breakdown
  const statusData = Object.entries(em.byStatus)
    .filter(([_, count]) => count > 0)
    .map(([status, count]) => ({ name: status, value: count }));

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">DocuSign Analytics</h2>
          <p className="text-sm text-gray-500">
            {em.total} envelopes in the last {days} days
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="border rounded-md px-3 py-1.5 text-sm"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button
            onClick={fetchDashboard}
            className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Completion Rate"
          value={formatPercent(em.completionRate)}
          subtitle={`${em.byStatus.completed} of ${em.total} envelopes`}
          color="green"
        />
        <KPICard
          title="Avg Time to Sign"
          value={formatMinutes(em.avgTimeToSign)}
          subtitle={`Median: ${formatMinutes(em.medianTimeToComplete)}`}
          color="blue"
        />
        <KPICard
          title="Pending Signatures"
          value={rm.pendingCount}
          subtitle={`${slaBreaches.length} SLA breaches`}
          color={slaBreaches.length > 0 ? 'yellow' : 'purple'}
        />
        <KPICard
          title="Declined"
          value={rm.declinedCount}
          subtitle={`${formatPercent(em.declineRate)} decline rate`}
          color={rm.declinedCount > 0 ? 'red' : 'gray'}
        />
      </div>

      {/* Second KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Envelopes"
          value={em.total}
          color="blue"
        />
        <KPICard
          title="Avg Time to Open"
          value={formatMinutes(em.avgTimeToOpen)}
          subtitle="Sent → Delivered"
          color="purple"
        />
        <KPICard
          title="Fastest Signature"
          value={formatMinutes(rm.fastestSign)}
          color="green"
        />
        <KPICard
          title="Slowest Signature"
          value={formatMinutes(rm.slowestSign)}
          color="yellow"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Volume Chart */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Envelope Volume</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
                tickFormatter={(d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="sent" stackId="1" stroke="#3B82F6" fill="#93C5FD" name="Sent" />
              <Area type="monotone" dataKey="completed" stackId="2" stroke="#10B981" fill="#6EE7B7" name="Completed" />
              <Area type="monotone" dataKey="declined" stackId="3" stroke="#EF4444" fill="#FCA5A5" name="Declined" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Status Donut */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Status Breakdown</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}`}
              >
                {statusData.map((entry, i) => (
                  <Cell
                    key={entry.name}
                    fill={STATUS_COLORS[entry.name] || PIE_COLORS[i % PIE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Funnel + SLA Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SigningFunnel funnel={funnel} />
        <SLABreaches breaches={slaBreaches} />
      </div>

      {/* Decline Reasons + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Decline Reasons */}
        {rm.declineReasons && rm.declineReasons.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Decline Reasons</h3>
            <div className="space-y-2">
              {rm.declineReasons.map((r) => (
                <div key={r.reason} className="flex justify-between items-center">
                  <span className="text-sm text-gray-700 truncate max-w-xs">{r.reason}</span>
                  <span className="text-sm font-medium text-red-600 ml-4">{r.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <RecentActivity activities={recentActivity} />
      </div>
    </div>
  );
}
