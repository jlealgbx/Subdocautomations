CREATE TABLE IF NOT EXISTS runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  duration_ms INTEGER,
  total INTEGER DEFAULT 0,
  passed INTEGER DEFAULT 0,
  failed INTEGER DEFAULT 0,
  skipped INTEGER DEFAULT 0,
  tags_filter TEXT,
  browser TEXT DEFAULT 'chromium',
  headed INTEGER DEFAULT 0,
  slow_mo INTEGER DEFAULT 0,
  video_enabled INTEGER DEFAULT 0,
  trace_enabled INTEGER DEFAULT 0,
  status TEXT DEFAULT 'running' CHECK(status IN ('running', 'completed', 'failed', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS test_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  test_name TEXT NOT NULL,
  tc_id TEXT,
  file_path TEXT,
  status TEXT NOT NULL CHECK(status IN ('passed', 'failed', 'skipped', 'flaky')),
  duration_ms INTEGER DEFAULT 0,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  video_path TEXT,
  trace_path TEXT
);

CREATE TABLE IF NOT EXISTS screenshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_result_id INTEGER NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  captured_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS test_steps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  test_result_id INTEGER NOT NULL REFERENCES test_results(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('passed', 'failed', 'skipped')),
  duration_ms INTEGER DEFAULT 0,
  error_message TEXT,
  error_snippet TEXT,
  error_location TEXT
);

CREATE INDEX IF NOT EXISTS idx_test_results_run_id ON test_results(run_id);
CREATE INDEX IF NOT EXISTS idx_test_results_tc_id ON test_results(tc_id);
CREATE INDEX IF NOT EXISTS idx_screenshots_test_result_id ON screenshots(test_result_id);
CREATE INDEX IF NOT EXISTS idx_test_steps_result_id ON test_steps(test_result_id);

CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cursor_id TEXT NOT NULL UNIQUE,
  prompt TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  trigger_context TEXT,
  status TEXT NOT NULL DEFAULT 'CREATING',
  branch_name TEXT,
  agent_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_agents_cursor_id ON agents(cursor_id);
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
