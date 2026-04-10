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
}

export interface TestDescribeBlock {
  name: string;
  tags: string[];
  tests: ParsedTest[];
  file: string;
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

export interface FieldType {
  description: string;
  format?: string;
  validCases: TestCase[];
  invalidCases: TestCase[];
  boundaryCases?: TestCase[];
  structuralTests?: Record<string, unknown>;
  conditionalTests?: Record<string, unknown>;
}

export interface TestCase {
  id: string;
  label: string;
  value: string;
  expectError?: boolean;
  note?: string;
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
  video_path: string | null;
  trace_path: string | null;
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

export interface RunConfig {
  tags?: string[];
  files?: string[];
  testNames?: string[];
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

export type AgentTriggerType =
  | 'fix-test'
  | 'generate-tests'
  | 'harden-locators'
  | 'batch-improvement';

export interface AgentTriggerContext {
  type: AgentTriggerType;
  runId?: number;
  testResultId?: number;
  fieldIds?: string[];
  pageObjectPath?: string;
  description?: string;
}

export interface CursorAgent {
  id: string;
  name: string;
  status: 'CREATING' | 'RUNNING' | 'COMPLETED' | 'ERRORED' | 'CANCELLED';
  source: {
    repository: string;
    ref: string;
  };
  target?: {
    branchName: string;
    url: string;
    autoCreatePr: boolean;
  };
  createdAt: string;
}

export interface StoredAgent {
  cursor_id: string;
  prompt: string;
  trigger_type: AgentTriggerType;
  trigger_context: string;
  status: string;
  branch_name: string | null;
  agent_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface LaunchAgentRequest {
  type: AgentTriggerType;
  runId?: number;
  testResultId?: number;
  fieldIds?: string[];
  pageObjectPath?: string;
  customPrompt?: string;
}
