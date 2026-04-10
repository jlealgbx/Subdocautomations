import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { PageHeader } from '../layout/PageHeader';
import { StoredAgent, AgentTriggerType } from '../../types';
import {
  Bot,
  Send,
  ExternalLink,
  GitBranch,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Wand2,
  RefreshCw,
  MessageSquare,
} from 'lucide-react';
import { clsx } from 'clsx';

const TRIGGER_LABELS: Record<AgentTriggerType, string> = {
  'fix-test': 'Fix Test',
  'generate-tests': 'Generate Tests',
  'harden-locators': 'Harden Locators',
  'batch-improvement': 'Batch Improvement',
};

const PROMPT_TEMPLATES: { type: AgentTriggerType; label: string; description: string }[] = [
  {
    type: 'batch-improvement',
    label: 'Replace Fragile Patterns',
    description: 'Scan all page objects and replace nth()/first()/waitForTimeout with robust alternatives',
  },
  {
    type: 'harden-locators',
    label: 'Harden Page Object Locators',
    description: 'Rewrite a specific page object to use semantic locators',
  },
];

const PAGE_OBJECTS = [
  { path: 'src/pages/InvestorInfoPage.ts', label: 'InvestorInfoPage' },
  { path: 'src/pages/EntityInfoPage.ts', label: 'EntityInfoPage' },
  { path: 'src/pages/EligibilityPage.ts', label: 'EligibilityPage' },
  { path: 'src/pages/PrimaryContactPage.ts', label: 'PrimaryContactPage' },
  { path: 'src/pages/InvestmentTypePage.ts', label: 'InvestmentTypePage' },
  { path: 'src/pages/BasePage.ts', label: 'BasePage' },
  { path: 'src/pages/LoginPage.ts', label: 'LoginPage' },
];

export function AgentPanel() {
  const queryClient = useQueryClient();
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const [showLauncher, setShowLauncher] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<AgentTriggerType | 'custom'>('batch-improvement');
  const [selectedPageObject, setSelectedPageObject] = useState(PAGE_OBJECTS[0].path);
  const [customPrompt, setCustomPrompt] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [followUpTarget, setFollowUpTarget] = useState<string | null>(null);

  const { data: configData } = useQuery({
    queryKey: ['agent-config'],
    queryFn: () => api.agents.config(),
  });

  const { data: agentsData, isLoading } = useQuery({
    queryKey: ['agents'],
    queryFn: () => api.agents.list(),
    refetchInterval: (query) => {
      const agents = query.state.data?.agents || [];
      const hasActive = agents.some(
        (a: StoredAgent) => a.status === 'CREATING' || a.status === 'RUNNING'
      );
      return hasActive ? 5000 : false;
    },
  });

  const launchMutation = useMutation({
    mutationFn: (data: any) => api.agents.launch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agents'] });
      queryClient.invalidateQueries({ queryKey: ['agent-config'] });
      setShowLauncher(false);
      setCustomPrompt('');
    },
  });

  const followUpMutation = useMutation({
    mutationFn: ({ cursorId, message }: { cursorId: string; message: string }) =>
      api.agents.followUp(cursorId, message),
    onSuccess: () => {
      setFollowUpText('');
      setFollowUpTarget(null);
      queryClient.invalidateQueries({ queryKey: ['agents'] });
    },
  });

  const configured = configData?.configured ?? false;
  const stats = configData?.stats ?? { total: 0, active: 0, completed: 0, errored: 0 };
  const agents: StoredAgent[] = agentsData?.agents || [];

  const handleLaunch = () => {
    if (selectedTemplate === 'custom') {
      if (!customPrompt.trim()) return;
      launchMutation.mutate({ type: 'batch-improvement', customPrompt: customPrompt.trim() });
    } else if (selectedTemplate === 'harden-locators') {
      launchMutation.mutate({ type: 'harden-locators', pageObjectPath: selectedPageObject });
    } else {
      launchMutation.mutate({ type: selectedTemplate });
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Agents"
        description="Launch Cursor Cloud Agents to fix tests, harden locators, and improve test quality"
        actions={
          <button
            className="btn-primary text-sm"
            onClick={() => setShowLauncher(!showLauncher)}
            disabled={!configured}
          >
            <Wand2 className="h-4 w-4" />
            New Agent
          </button>
        }
      />

      {!configured && (
        <div className="mb-6 card border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-amber-900">Cursor API Not Configured</h3>
              <p className="mt-1 text-sm text-amber-700">
                Set <code className="bg-amber-100 px-1 rounded text-xs">CURSOR_API_KEY</code> and{' '}
                <code className="bg-amber-100 px-1 rounded text-xs">CURSOR_GITHUB_REPO</code> in your
                server <code className="bg-amber-100 px-1 rounded text-xs">.env</code> file to enable agent dispatch.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Agents" value={String(stats.total)} icon={Bot} color="gray" />
        <StatCard label="Active" value={String(stats.active)} icon={Loader2} color="blue" />
        <StatCard label="Completed" value={String(stats.completed)} icon={CheckCircle2} color="emerald" />
        <StatCard label="Errored" value={String(stats.errored)} icon={XCircle} color="red" />
      </div>

      {/* Launch Panel */}
      {showLauncher && configured && (
        <div className="mb-6 card p-5 border-brand-200 bg-brand-50/30">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Launch New Agent</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Agent Task</label>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {PROMPT_TEMPLATES.map((t) => (
                  <button
                    key={t.type}
                    className={clsx(
                      'rounded-lg border p-3 text-left transition-colors',
                      selectedTemplate === t.type
                        ? 'border-brand-300 bg-white ring-1 ring-brand-200'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    )}
                    onClick={() => setSelectedTemplate(t.type)}
                  >
                    <p className="text-sm font-medium text-gray-900">{t.label}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{t.description}</p>
                  </button>
                ))}
                <button
                  className={clsx(
                    'rounded-lg border p-3 text-left transition-colors',
                    selectedTemplate === 'custom'
                      ? 'border-brand-300 bg-white ring-1 ring-brand-200'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  )}
                  onClick={() => setSelectedTemplate('custom')}
                >
                  <p className="text-sm font-medium text-gray-900">Custom Prompt</p>
                  <p className="mt-0.5 text-xs text-gray-500">Write your own instructions for the agent</p>
                </button>
              </div>
            </div>

            {selectedTemplate === 'harden-locators' && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Page Object</label>
                <select
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  value={selectedPageObject}
                  onChange={(e) => setSelectedPageObject(e.target.value)}
                >
                  {PAGE_OBJECTS.map((po) => (
                    <option key={po.path} value={po.path}>{po.label}</option>
                  ))}
                </select>
              </div>
            )}

            {selectedTemplate === 'custom' && (
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Prompt</label>
                <textarea
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm min-h-[100px] resize-y"
                  placeholder="Describe what you want the agent to do..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                className="btn-primary text-sm"
                onClick={handleLaunch}
                disabled={launchMutation.isPending || (selectedTemplate === 'custom' && !customPrompt.trim())}
              >
                {launchMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Launch Agent
              </button>
              <button
                className="btn-secondary text-sm"
                onClick={() => setShowLauncher(false)}
              >
                Cancel
              </button>
              {launchMutation.isError && (
                <span className="text-xs text-red-600">
                  {(launchMutation.error as Error).message}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Agent List */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <h2 className="text-sm font-semibold text-gray-900">
            Agents ({agents.length})
          </h2>
          <button
            className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['agents'] })}
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
          </div>
        )}

        {!isLoading && agents.length === 0 && (
          <div className="py-12 text-center">
            <Bot className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm text-gray-500">No agents launched yet</p>
            <p className="mt-1 text-xs text-gray-400">
              Launch an agent from here or click "Fix with Agent" on a failing test
            </p>
          </div>
        )}

        <div className="divide-y divide-gray-100">
          {agents.map((agent) => (
            <AgentRow
              key={agent.cursor_id}
              agent={agent}
              expanded={expandedAgent === agent.cursor_id}
              onToggle={() =>
                setExpandedAgent(expandedAgent === agent.cursor_id ? null : agent.cursor_id)
              }
              followUpText={followUpTarget === agent.cursor_id ? followUpText : ''}
              onFollowUpChange={(text) => {
                setFollowUpTarget(agent.cursor_id);
                setFollowUpText(text);
              }}
              onFollowUpSend={() => {
                if (followUpText.trim()) {
                  followUpMutation.mutate({
                    cursorId: agent.cursor_id,
                    message: followUpText.trim(),
                  });
                }
              }}
              followUpPending={followUpMutation.isPending && followUpTarget === agent.cursor_id}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function AgentRow({
  agent,
  expanded,
  onToggle,
  followUpText,
  onFollowUpChange,
  onFollowUpSend,
  followUpPending,
}: {
  agent: StoredAgent;
  expanded: boolean;
  onToggle: () => void;
  followUpText: string;
  onFollowUpChange: (text: string) => void;
  onFollowUpSend: () => void;
  followUpPending: boolean;
}) {
  const triggerContext = agent.trigger_context ? JSON.parse(agent.trigger_context) : {};

  return (
    <div>
      <button
        className="flex w-full items-center gap-3 px-5 py-3 hover:bg-gray-50 text-left"
        onClick={onToggle}
      >
        <AgentStatusIcon status={agent.status} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="badge bg-gray-100 text-gray-600 text-[10px]">
              {TRIGGER_LABELS[agent.trigger_type] || agent.trigger_type}
            </span>
            <AgentStatusBadge status={agent.status} />
          </div>
          <p className="mt-1 text-sm text-gray-700 truncate">
            {agent.cursor_id}
          </p>
          <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {new Date(agent.created_at).toLocaleString()}
            </span>
            {triggerContext.runId && (
              <span>Run #{triggerContext.runId}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {agent.branch_name && (
            <span className="flex items-center gap-1 text-xs text-gray-500">
              <GitBranch className="h-3 w-3" />
              {agent.branch_name}
            </span>
          )}
          {agent.agent_url && (
            <a
              href={agent.agent_url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded p-1 text-gray-400 hover:text-brand-600"
              onClick={(e) => e.stopPropagation()}
              title="View on Cursor"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-gray-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-gray-400" />
          )}
        </div>
      </button>

      {expanded && (
        <AgentDetail
          agent={agent}
          followUpText={followUpText}
          onFollowUpChange={onFollowUpChange}
          onFollowUpSend={onFollowUpSend}
          followUpPending={followUpPending}
        />
      )}
    </div>
  );
}

function AgentDetail({
  agent,
  followUpText,
  onFollowUpChange,
  onFollowUpSend,
  followUpPending,
}: {
  agent: StoredAgent;
  followUpText: string;
  onFollowUpChange: (text: string) => void;
  onFollowUpSend: () => void;
  followUpPending: boolean;
}) {
  const { data: detailData } = useQuery({
    queryKey: ['agent-detail', agent.cursor_id],
    queryFn: () => api.agents.get(agent.cursor_id),
    refetchInterval: agent.status === 'CREATING' || agent.status === 'RUNNING' ? 5000 : false,
  });

  const conversation = detailData?.conversation || [];
  const isActive = agent.status === 'CREATING' || agent.status === 'RUNNING';

  return (
    <div className="border-t border-gray-100 bg-gray-50 px-5 py-4 space-y-4">
      {/* Prompt */}
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Prompt Sent</p>
        <pre className="text-xs text-gray-700 bg-white border border-gray-200 rounded-lg p-3 max-h-48 overflow-auto whitespace-pre-wrap">
          {agent.prompt.substring(0, 2000)}
          {agent.prompt.length > 2000 && '\n\n... (truncated)'}
        </pre>
      </div>

      {/* Branch / Links */}
      {(agent.branch_name || agent.agent_url) && (
        <div className="flex flex-wrap gap-3">
          {agent.branch_name && (
            <span className="flex items-center gap-1.5 text-sm text-gray-700">
              <GitBranch className="h-4 w-4 text-gray-400" />
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">{agent.branch_name}</code>
            </span>
          )}
          {agent.agent_url && (
            <a
              href={agent.agent_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-sm text-brand-600 hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              View on Cursor
            </a>
          )}
        </div>
      )}

      {/* Conversation */}
      {conversation.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
            Conversation ({conversation.length} messages)
          </p>
          <div className="space-y-2 max-h-64 overflow-auto">
            {conversation.map((msg: any, i: number) => (
              <div
                key={i}
                className={clsx(
                  'rounded-lg p-3 text-xs',
                  msg.role === 'user'
                    ? 'bg-brand-50 border border-brand-100'
                    : 'bg-white border border-gray-200'
                )}
              >
                <p className="font-semibold text-gray-600 mb-1">
                  {msg.role === 'user' ? 'You' : 'Agent'}
                </p>
                <pre className="whitespace-pre-wrap text-gray-700">{msg.content}</pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Follow-up */}
      {isActive && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1.5">Send Follow-up</p>
          <div className="flex gap-2">
            <input
              type="text"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="Add instructions for the running agent..."
              value={followUpText}
              onChange={(e) => onFollowUpChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onFollowUpSend();
                }
              }}
            />
            <button
              className="btn-primary text-sm px-3"
              onClick={onFollowUpSend}
              disabled={followUpPending || !followUpText.trim()}
            >
              {followUpPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MessageSquare className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Metadata */}
      <div className="flex flex-wrap gap-3 text-xs text-gray-400 pt-2 border-t border-gray-200">
        <span>Created: {new Date(agent.created_at).toLocaleString()}</span>
        <span>Updated: {new Date(agent.updated_at).toLocaleString()}</span>
        <span>Type: {agent.trigger_type}</span>
      </div>
    </div>
  );
}

function AgentStatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'COMPLETED':
      return <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />;
    case 'ERRORED':
      return <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />;
    case 'CANCELLED':
      return <XCircle className="h-5 w-5 text-gray-400 flex-shrink-0" />;
    case 'RUNNING':
      return <Loader2 className="h-5 w-5 text-blue-500 flex-shrink-0 animate-spin" />;
    case 'CREATING':
      return <Loader2 className="h-5 w-5 text-amber-500 flex-shrink-0 animate-spin" />;
    default:
      return <Bot className="h-5 w-5 text-gray-400 flex-shrink-0" />;
  }
}

function AgentStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    CREATING: 'bg-amber-100 text-amber-700',
    RUNNING: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-emerald-100 text-emerald-700',
    ERRORED: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-gray-100 text-gray-500',
  };

  return (
    <span className={clsx('badge text-[10px]', styles[status] || 'bg-gray-100 text-gray-600')}>
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: any;
  color: string;
}) {
  const colorMap: Record<string, { text: string; icon: string }> = {
    emerald: { text: 'text-emerald-600', icon: 'text-emerald-500' },
    red: { text: 'text-red-600', icon: 'text-red-500' },
    blue: { text: 'text-blue-600', icon: 'text-blue-500' },
    gray: { text: 'text-gray-900', icon: 'text-gray-400' },
  };
  const c = colorMap[color] || colorMap.gray;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase">{label}</p>
        <Icon className={clsx('h-4 w-4', c.icon)} />
      </div>
      <p className={clsx('mt-1 text-xl font-bold', c.text)}>{value}</p>
    </div>
  );
}
