import { getDb } from '../db/database';
import { TestRun, TestResult, TestStep } from '../types';

export class ResultsService {
  createRun(config: {
    tags_filter?: string;
    browser: string;
    headed: boolean;
    slow_mo: number;
    video_enabled: boolean;
    trace_enabled: boolean;
  }): number {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO runs (tags_filter, browser, headed, slow_mo, video_enabled, trace_enabled, status)
      VALUES (?, ?, ?, ?, ?, ?, 'running')
    `);
    const result = stmt.run(
      config.tags_filter || null,
      config.browser,
      config.headed ? 1 : 0,
      config.slow_mo,
      config.video_enabled ? 1 : 0,
      config.trace_enabled ? 1 : 0
    );
    return result.lastInsertRowid as number;
  }

  completeRun(
    runId: number,
    stats: { total: number; passed: number; failed: number; skipped: number; duration_ms: number },
    status: 'completed' | 'failed' | 'cancelled' = 'completed'
  ): void {
    const db = getDb();
    db.prepare(`
      UPDATE runs
      SET completed_at = datetime('now'),
          duration_ms = ?,
          total = ?,
          passed = ?,
          failed = ?,
          skipped = ?,
          status = ?
      WHERE id = ?
    `).run(stats.duration_ms, stats.total, stats.passed, stats.failed, stats.skipped, status, runId);
  }

  addTestResult(result: Omit<TestResult, 'id'>): number {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO test_results (run_id, test_name, tc_id, file_path, status, duration_ms, error_message, retry_count, video_path, trace_path)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      result.run_id,
      result.test_name,
      result.tc_id,
      result.file_path,
      result.status,
      result.duration_ms,
      result.error_message,
      result.retry_count,
      result.video_path,
      result.trace_path
    );
    return res.lastInsertRowid as number;
  }

  getRuns(limit = 50, offset = 0): TestRun[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT * FROM runs ORDER BY started_at DESC LIMIT ? OFFSET ?
    `).all(limit, offset) as any[];

    return rows.map(this.mapRun);
  }

  getRunById(id: number): TestRun | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM runs WHERE id = ?').get(id) as any;
    return row ? this.mapRun(row) : null;
  }

  getResultsByRunId(runId: number): TestResult[] {
    const db = getDb();
    return db.prepare('SELECT * FROM test_results WHERE run_id = ? ORDER BY id').all(runId) as TestResult[];
  }

  addTestStep(step: Omit<TestStep, 'id'>): number {
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO test_steps (test_result_id, step_index, title, status, duration_ms, error_message, error_snippet, error_location)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(
      step.test_result_id,
      step.step_index,
      step.title,
      step.status,
      step.duration_ms,
      step.error_message,
      step.error_snippet,
      step.error_location
    );
    return res.lastInsertRowid as number;
  }

  getStepsByResultId(resultId: number): TestStep[] {
    const db = getDb();
    return db.prepare('SELECT * FROM test_steps WHERE test_result_id = ? ORDER BY step_index').all(resultId) as TestStep[];
  }

  getScreenshotsByResultId(resultId: number): any[] {
    const db = getDb();
    return db.prepare('SELECT * FROM screenshots WHERE test_result_id = ?').all(resultId) as any[];
  }

  getEnrichedResults(runId: number): Array<TestResult & { steps: TestStep[]; screenshots: any[] }> {
    const results = this.getResultsByRunId(runId);
    return results.map((r) => ({
      ...r,
      steps: this.getStepsByResultId(r.id),
      screenshots: this.getScreenshotsByResultId(r.id),
    }));
  }

  getRunStats(): {
    totalRuns: number;
    lastRun: TestRun | null;
    avgPassRate: number;
    recentRuns: TestRun[];
  } {
    const db = getDb();
    const totalRuns = (db.prepare('SELECT COUNT(*) as c FROM runs').get() as any).c;
    const recentRuns = this.getRuns(20);
    const lastRun = recentRuns[0] || null;

    let avgPassRate = 0;
    const completedRuns = recentRuns.filter((r) => r.status === 'completed' && r.total > 0);
    if (completedRuns.length > 0) {
      const totalPassRate = completedRuns.reduce((sum, r) => sum + r.passed / r.total, 0);
      avgPassRate = Math.round((totalPassRate / completedRuns.length) * 100);
    }

    return { totalRuns, lastRun, avgPassRate, recentRuns };
  }

  cancelRun(runId: number): boolean {
    const db = getDb();
    const result = db.prepare(`
      UPDATE runs SET status = 'cancelled', completed_at = datetime('now')
      WHERE id = ? AND status = 'running'
    `).run(runId);
    return result.changes > 0;
  }

  private mapRun(row: any): TestRun {
    return {
      ...row,
      headed: !!row.headed,
      video_enabled: !!row.video_enabled,
      trace_enabled: !!row.trace_enabled,
    };
  }
}
