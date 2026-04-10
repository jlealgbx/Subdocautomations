export interface ParsedTest {
  id: string;
  tcId: string;
  name: string;
  fullTitle: string;
  file: string;
  relativePath: string;
  describe: string;
  tags: string[];
  pathway: 'individual' | 'entity' | 'shared';
  line: number;
  source?: string;
}

export interface TestDescribeBlock {
  name: string;
  tags: string[];
  tests: ParsedTest[];
  file: string;
}

export interface TestStats {
  total: number;
  byPathway: Record<string, number>;
  byTag: Record<string, number>;
  byFile: Record<string, number>;
  duplicateTcIds: string[];
}

export interface TestRun {
  id: number;
  started_at: string;
  completed_at: string | null;
  duration_ms: number | null;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  tags_filter: string | null;
  browser: string;
  headed: boolean;
  slow_mo: number;
  video_enabled: boolean;
  trace_enabled: boolean;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
}

export interface TestResult {
  id: number;
  run_id: number;
  test_name: string;
  tc_id: string | null;
  file_path: string;
  status: 'passed' | 'failed' | 'skipped' | 'flaky';
  duration_ms: number;
  error_message: string | null;
  retry_count: number;
  steps?: TestStep[];
  screenshots?: Screenshot[];
}

export interface TestStep {
  id: number;
  test_result_id: number;
  step_index: number;
  title: string;
  status: 'passed' | 'failed' | 'skipped';
  duration_ms: number;
  error_message: string | null;
  error_snippet: string | null;
  error_location: string | null;
}

export interface Screenshot {
  id: number;
  test_result_id: number;
  file_path: string;
  captured_at: string;
}

export interface RunConfig {
  tags?: string[];
  files?: string[];
  browser: string;
  headed: boolean;
  slowMo: number;
  videoEnabled: boolean;
  traceEnabled: boolean;
}

export interface CoverageItem {
  page: string;
  pathway: string;
  totalFields: number;
  testedFields: number;
  testCount: number;
  e2eCount: number;
  unitCount: number;
}

export interface RunStats {
  totalRuns: number;
  lastRun: TestRun | null;
  avgPassRate: number;
  recentRuns: TestRun[];
}

export interface FieldRule {
  id: string;
  label: string;
  fieldType: string;
  page: string;
  pathway: string;
  status: 'active' | 'deprecated' | 'removed';
  conditional: boolean;
  conditionalParent?: string;
  conditionalValue?: string;
  matchPatterns: {
    labelText?: string[];
    placeholder?: string[];
    inputName?: string[];
  };
  overrides?: Record<string, unknown>;
}

export type WsMessage =
  | { type: 'run:start'; runId: number }
  | { type: 'run:output'; runId: number; data: string; stream: string }
  | { type: 'run:complete'; runId: number; exitCode: number; duration: number; stats: any }
  | { type: 'run:error'; runId: number; error: string }
  | { type: 'run:cancelled'; runId: number }
  | { type: 'status'; running: boolean; runId: number | null };

export type AgentTriggerType =
  | 'fix-test'
  | 'generate-tests'
  | 'harden-locators'
  | 'batch-improvement';

export interface StoredAgent {
  cursor_id: string;
  prompt: string;
  trigger_type: AgentTriggerType;
  trigger_context: string;
  status: 'CREATING' | 'RUNNING' | 'COMPLETED' | 'ERRORED' | 'CANCELLED';
  branch_name: string | null;
  agent_url: string | null;
  created_at: string;
  updated_at: string;
  conversation?: AgentMessage[];
}

export interface AgentMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface LaunchAgentRequest {
  type: AgentTriggerType;
  runId?: number;
  testResultId?: number;
  fieldIds?: string[];
  pageObjectPath?: string;
  customPrompt?: string;
}

export interface AgentConfig {
  configured: boolean;
  stats: {
    total: number;
    active: number;
    completed: number;
    errored: number;
  };
}
