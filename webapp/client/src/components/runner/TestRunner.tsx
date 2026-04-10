import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import { useWebSocket } from '../../hooks/useWebSocket';
import { PageHeader } from '../layout/PageHeader';
import { RunConfig, TestRun } from '../../types';
import {
  Play,
  Square,
  Monitor,
  MonitorOff,
  Gauge,
  Video,
  FileSearch,
  ChevronDown,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { clsx } from 'clsx';

export function TestRunner() {
  const queryClient = useQueryClient();
  const { output, isRunning, activeRunId, clearOutput } = useWebSocket();
  const outputRef = useRef<HTMLDivElement>(null);

  const [config, setConfig] = useState<RunConfig>({
    tags: [],
    browser: 'chromium',
    headed: false,
    slowMo: 0,
    videoEnabled: false,
    traceEnabled: false,
  });

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const { data: tags } = useQuery({ queryKey: ['tags'], queryFn: api.tests.tags });
  const { data: files } = useQuery({ queryKey: ['files'], queryFn: api.tests.files });
  const { data: runsData, refetch: refetchRuns } = useQuery({
    queryKey: ['runs'],
    queryFn: () => api.runs.list(20),
  });

  const startMutation = useMutation({
    mutationFn: (cfg: RunConfig) => api.runs.start(cfg),
    onSuccess: () => {
      clearOutput();
      refetchRuns();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => api.runs.cancel(id),
    onSuccess: () => refetchRuns(),
  });

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  useEffect(() => {
    if (!isRunning && activeRunId === null) {
      refetchRuns();
    }
  }, [isRunning, activeRunId, refetchRuns]);

  const handleStart = () => {
    const runConfig: RunConfig = {
      ...config,
      tags: selectedTags.length > 0 ? selectedTags : undefined,
      files: selectedFiles.length > 0 ? selectedFiles : undefined,
    };
    startMutation.mutate(runConfig);
  };

  const handleCancel = () => {
    if (activeRunId) cancelMutation.mutate(activeRunId);
  };

  return (
    <div>
      <PageHeader
        title="Test Runner"
        description="Configure and execute Playwright test runs"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Run Configuration */}
          <div className="card p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Run Configuration</h2>

            <div className="space-y-5">
              {/* Visual Mode Toggle */}
              <div className="rounded-xl border-2 border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {config.headed ? (
                      <Monitor className="h-6 w-6 text-brand-600" />
                    ) : (
                      <MonitorOff className="h-6 w-6 text-gray-400" />
                    )}
                    <div>
                      <p className="font-semibold text-gray-900">
                        {config.headed ? 'Headed Mode' : 'Headless Mode'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {config.headed
                          ? 'Opens a visible browser window — watch tests in real time'
                          : 'Fast execution with no browser window'}
                      </p>
                    </div>
                  </div>
                  <button
                    className={clsx(
                      'relative inline-flex h-7 w-14 items-center rounded-full transition-colors',
                      config.headed ? 'bg-brand-600' : 'bg-gray-300'
                    )}
                    onClick={() => setConfig((c) => ({ ...c, headed: !c.headed }))}
                  >
                    <span
                      className={clsx(
                        'inline-block h-5 w-5 rounded-full bg-white transition-transform shadow-sm',
                        config.headed ? 'translate-x-8' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>

                {config.headed && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-3">
                      <Gauge className="h-4 w-4 text-gray-500" />
                      <label className="text-sm font-medium text-gray-700 w-24">
                        Slow-Mo: {config.slowMo}ms
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="2000"
                        step="100"
                        value={config.slowMo}
                        onChange={(e) =>
                          setConfig((c) => ({ ...c, slowMo: parseInt(e.target.value) }))
                        }
                        className="flex-1 accent-brand-600"
                      />
                    </div>
                    <p className="mt-1 text-xs text-gray-400 ml-7">
                      Slows down each action so you can see what the test is doing
                    </p>
                  </div>
                )}
              </div>

              {/* Browser + Recording */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Browser</label>
                  <select
                    className="select"
                    value={config.browser}
                    onChange={(e) => setConfig((c) => ({ ...c, browser: e.target.value }))}
                  >
                    <option value="chromium">Chromium</option>
                    <option value="firefox">Firefox</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={config.videoEnabled}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, videoEnabled: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-gray-300 text-brand-600"
                    />
                    <Video className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-700">Video</span>
                  </label>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={config.traceEnabled}
                      onChange={(e) =>
                        setConfig((c) => ({ ...c, traceEnabled: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-gray-300 text-brand-600"
                    />
                    <FileSearch className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-700">Trace</span>
                  </label>
                </div>
              </div>

              {/* Tag Selection */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Filter by Tags
                </label>
                <div className="flex flex-wrap gap-2">
                  {(tags || []).map((tag: string) => (
                    <button
                      key={tag}
                      className={clsx(
                        'badge cursor-pointer transition-colors',
                        selectedTags.includes(tag)
                          ? 'bg-brand-100 text-brand-800 ring-1 ring-brand-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tag)
                            ? prev.filter((t) => t !== tag)
                            : [...prev, tag]
                        )
                      }
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* File Selection */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Filter by Files
                </label>
                <div className="flex flex-wrap gap-2">
                  {(files || []).map((file: string) => (
                    <button
                      key={file}
                      className={clsx(
                        'badge cursor-pointer transition-colors font-mono',
                        selectedFiles.includes(file)
                          ? 'bg-brand-100 text-brand-800 ring-1 ring-brand-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                      onClick={() =>
                        setSelectedFiles((prev) =>
                          prev.includes(file)
                            ? prev.filter((f) => f !== file)
                            : [...prev, file]
                        )
                      }
                    >
                      {file.replace('tests/', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                {isRunning ? (
                  <button className="btn-danger" onClick={handleCancel}>
                    <Square className="h-4 w-4" />
                    Stop Run
                  </button>
                ) : (
                  <button
                    className="btn-primary"
                    onClick={handleStart}
                    disabled={startMutation.isPending}
                  >
                    <Play className="h-4 w-4" />
                    {startMutation.isPending ? 'Starting...' : 'Start Run'}
                  </button>
                )}
                <button className="btn-secondary" onClick={clearOutput}>
                  <RotateCcw className="h-4 w-4" />
                  Clear Output
                </button>
              </div>
            </div>
          </div>

          {/* Live Output */}
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
              <h2 className="text-sm font-semibold text-gray-900">
                Live Output
                {isRunning && (
                  <span className="ml-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                )}
              </h2>
              {activeRunId && (
                <span className="badge-blue">Run #{activeRunId}</span>
              )}
            </div>
            <div ref={outputRef} className="terminal max-h-[500px] min-h-[200px]">
              {output || (
                <span className="text-gray-600">
                  Waiting for test run output...
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Run History */}
        <div>
          <div className="card p-5">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">Run History</h2>
            <div className="space-y-3">
              {(runsData?.runs || []).map((run: TestRun) => (
                <RunCard key={run.id} run={run} />
              ))}
              {(!runsData?.runs || runsData.runs.length === 0) && (
                <p className="text-sm text-gray-400">No previous runs.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RunCard({ run }: { run: TestRun }) {
  const [expanded, setExpanded] = useState(false);

  const statusIcon =
    run.status === 'completed' ? (
      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
    ) : run.status === 'failed' ? (
      <XCircle className="h-5 w-5 text-red-500" />
    ) : run.status === 'running' ? (
      <Clock className="h-5 w-5 text-blue-500 animate-spin" />
    ) : (
      <Square className="h-5 w-5 text-gray-400" />
    );

  const passRate = run.total > 0 ? Math.round((run.passed / run.total) * 100) : 0;

  return (
    <div className="rounded-lg border border-gray-100 overflow-hidden">
      <button
        className="flex w-full items-center justify-between px-3 py-2.5 hover:bg-gray-50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          {statusIcon}
          <div className="text-left">
            <p className="text-sm font-medium text-gray-900">Run #{run.id}</p>
            <p className="text-xs text-gray-400">
              {new Date(run.started_at).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="text-right text-xs">
          {run.total > 0 && (
            <span
              className={clsx(
                'font-bold',
                passRate >= 90 ? 'text-emerald-600' : passRate >= 50 ? 'text-amber-600' : 'text-red-600'
              )}
            >
              {passRate}%
            </span>
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 px-3 py-2 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-500">Results:</span>
            <span>
              <span className="text-emerald-600">{run.passed}P</span> /{' '}
              <span className="text-red-600">{run.failed}F</span> /{' '}
              <span className="text-gray-400">{run.skipped}S</span>
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Browser:</span>
            <span className="text-gray-700">{run.browser}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Mode:</span>
            <span className="text-gray-700">{run.headed ? 'Headed' : 'Headless'}</span>
          </div>
          {run.slow_mo > 0 && (
            <div className="flex justify-between">
              <span className="text-gray-500">Slow-Mo:</span>
              <span className="text-gray-700">{run.slow_mo}ms</span>
            </div>
          )}
          {run.duration_ms && (
            <div className="flex justify-between">
              <span className="text-gray-500">Duration:</span>
              <span className="text-gray-700">
                {(run.duration_ms / 1000).toFixed(1)}s
              </span>
            </div>
          )}
          {run.tags_filter && (
            <div className="flex justify-between">
              <span className="text-gray-500">Filter:</span>
              <span className="text-gray-700 truncate ml-2">{run.tags_filter}</span>
            </div>
          )}
          {run.status !== 'running' && (
            <Link
              to={`/runs/${run.id}`}
              className="mt-2 flex items-center justify-center gap-1 rounded-md bg-brand-50 px-2 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 transition-colors"
            >
              <ExternalLink className="h-3 w-3" />
              View Full Details
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
