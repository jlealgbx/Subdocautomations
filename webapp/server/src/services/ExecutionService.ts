import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import fs from 'fs';
import { EventEmitter } from 'events';
import { RunConfig } from '../types';
import { ResultsService } from './ResultsService';

export class ExecutionService extends EventEmitter {
  private projectRoot: string;
  private resultsService: ResultsService;
  private activeProcess: ChildProcess | null = null;
  private activeRunId: number | null = null;

  constructor(projectRoot: string, resultsService: ResultsService) {
    super();
    this.projectRoot = projectRoot;
    this.resultsService = resultsService;
  }

  isRunning(): boolean {
    return this.activeProcess !== null;
  }

  getActiveRunId(): number | null {
    return this.activeRunId;
  }

  async startRun(config: RunConfig): Promise<number> {
    if (this.activeProcess) {
      throw new Error('A test run is already in progress');
    }

    const runId = this.resultsService.createRun({
      tags_filter: config.tags?.join(',') || config.files?.join(',') || null,
      browser: config.browser,
      headed: config.headed,
      slow_mo: config.slowMo,
      video_enabled: config.videoEnabled,
      trace_enabled: config.traceEnabled,
    });

    this.activeRunId = runId;
    const startTime = Date.now();

    const args = this.buildPlaywrightArgs(config);
    const env = this.buildEnv(config);

    this.emit('run:start', { runId, config });

    const proc = spawn('npx', ['playwright', 'test', ...args], {
      cwd: this.projectRoot,
      env: { ...process.env, ...env },
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    this.activeProcess = proc;
    let output = '';

    proc.stdout?.on('data', (data: Buffer) => {
      const text = data.toString();
      output += text;
      this.emit('run:output', { runId, data: text, stream: 'stdout' });
    });

    proc.stderr?.on('data', (data: Buffer) => {
      const text = data.toString();
      output += text;
      this.emit('run:output', { runId, data: text, stream: 'stderr' });
    });

    const jsonReportPath = path.join(this.projectRoot, `test-results/report-${runId}.json`);

    proc.on('close', (code) => {
      const duration = Date.now() - startTime;
      let stats = this.parseOutputStats(output);

      const jsonParsed = this.parseJsonReport(runId, jsonReportPath);
      if (jsonParsed) {
        stats = jsonParsed.stats;
      }

      this.resultsService.completeRun(
        runId,
        { ...stats, duration_ms: duration },
        code === 0 ? 'completed' : 'failed'
      );

      if (!jsonParsed) {
        this.parseAndStoreResults(runId, output);
      }

      this.activeProcess = null;
      this.activeRunId = null;

      this.emit('run:complete', {
        runId,
        exitCode: code,
        duration,
        stats,
      });
    });

    proc.on('error', (err) => {
      this.resultsService.completeRun(
        runId,
        { total: 0, passed: 0, failed: 0, skipped: 0, duration_ms: Date.now() - startTime },
        'failed'
      );
      this.activeProcess = null;
      this.activeRunId = null;
      this.emit('run:error', { runId, error: err.message });
    });

    return runId;
  }

  cancelRun(): boolean {
    if (!this.activeProcess || !this.activeRunId) return false;

    this.activeProcess.kill('SIGTERM');
    this.resultsService.cancelRun(this.activeRunId);
    this.emit('run:cancelled', { runId: this.activeRunId });

    this.activeProcess = null;
    this.activeRunId = null;
    return true;
  }

  private buildPlaywrightArgs(config: RunConfig): string[] {
    const args: string[] = [];

    if (config.files && config.files.length > 0) {
      args.push(...config.files);
    }

    if (config.headed) args.push('--headed');

    if (config.browser) {
      args.push('--project=' + config.browser);
    }

    if (config.tags && config.tags.length > 0) {
      let grepPattern: string;
      if (config.tags.length === 1) {
        grepPattern = config.tags[0];
      } else {
        grepPattern = config.tags.map(t => `(?=.*${t})`).join('');
      }
      args.push('--grep', `"${grepPattern}"`);
    }

    const jsonPath = path.join(this.projectRoot, `test-results/report-${this.activeRunId}.json`);
    args.push(`--reporter=list,json`);

    return args;
  }

  private buildEnv(config: RunConfig): Record<string, string> {
    const env: Record<string, string> = {};

    const jsonPath = path.join(this.projectRoot, `test-results/report-${this.activeRunId}.json`);
    env.PLAYWRIGHT_JSON_OUTPUT_FILE = jsonPath;

    if (config.headed) {
      env.HEADLESS = 'false';
    }
    if (config.slowMo > 0) {
      env.SLOW_MO = String(config.slowMo);
    }
    if (config.videoEnabled) {
      env.PLAYWRIGHT_VIDEO = 'on';
    }
    if (config.traceEnabled) {
      env.PLAYWRIGHT_TRACE = 'on';
    }

    return env;
  }

  private parseOutputStats(output: string): {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  } {
    const stats = { total: 0, passed: 0, failed: 0, skipped: 0 };

    const summaryMatch = output.match(
      /(\d+)\s+passed.*?(\d+)\s+failed|(\d+)\s+passed|(\d+)\s+failed/
    );

    const passedMatch = output.match(/(\d+)\s+passed/);
    const failedMatch = output.match(/(\d+)\s+failed/);
    const skippedMatch = output.match(/(\d+)\s+skipped/);

    if (passedMatch) stats.passed = parseInt(passedMatch[1]);
    if (failedMatch) stats.failed = parseInt(failedMatch[1]);
    if (skippedMatch) stats.skipped = parseInt(skippedMatch[1]);
    stats.total = stats.passed + stats.failed + stats.skipped;

    return stats;
  }

  private parseJsonReport(
    runId: number,
    jsonPath: string
  ): { stats: { total: number; passed: number; failed: number; skipped: number } } | null {
    try {
      if (!fs.existsSync(jsonPath)) return null;

      const raw = fs.readFileSync(jsonPath, 'utf-8');
      const report = JSON.parse(raw);

      const stats = { total: 0, passed: 0, failed: 0, skipped: 0 };

      for (const suite of report.suites || []) {
        this.walkSuite(runId, suite, '');
      }

      const allSpecs = this.flattenSpecs(report.suites || []);
      for (const spec of allSpecs) {
        for (const test of spec.tests || []) {
          stats.total++;
          const status = test.status as string;
          if (status === 'expected' || status === 'passed') stats.passed++;
          else if (status === 'unexpected' || status === 'failed') stats.failed++;
          else if (status === 'skipped') stats.skipped++;
          else if (status === 'flaky') { stats.passed++; }
        }
      }

      try { fs.unlinkSync(jsonPath); } catch {}

      return { stats };
    } catch {
      return null;
    }
  }

  private flattenSpecs(suites: any[]): any[] {
    const specs: any[] = [];
    for (const suite of suites) {
      if (suite.specs) specs.push(...suite.specs);
      if (suite.suites) specs.push(...this.flattenSpecs(suite.suites));
    }
    return specs;
  }

  private walkSuite(runId: number, suite: any, parentTitle: string): void {
    const suiteTitle = parentTitle ? `${parentTitle} > ${suite.title}` : suite.title;

    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        const lastResult = test.results?.[test.results.length - 1];
        if (!lastResult) continue;

        const testName = `${suiteTitle} > ${spec.title}`;
        const tcIdMatch = spec.title.match(/\b(TC-(?:FV-|EL-)?\d+[a-z]?)\b/);

        let errorMessage: string | null = null;
        let errorSnippet: string | null = null;
        let errorLocation: string | null = null;

        if (lastResult.errors?.length > 0) {
          const err = lastResult.errors[0];
          errorMessage = err.message || null;
          errorSnippet = err.snippet || null;
          errorLocation = err.location ? `${err.location.file}:${err.location.line}:${err.location.column}` : null;
        }

        let status: 'passed' | 'failed' | 'skipped' | 'flaky' = 'passed';
        if (test.status === 'unexpected' || test.status === 'failed') status = 'failed';
        else if (test.status === 'skipped') status = 'skipped';
        else if (test.status === 'flaky') status = 'flaky';

        const resultId = this.resultsService.addTestResult({
          run_id: runId,
          test_name: testName,
          tc_id: tcIdMatch ? tcIdMatch[1] : null,
          file_path: spec.file || null,
          status,
          duration_ms: lastResult.duration || 0,
          error_message: errorMessage,
          retry_count: (test.results?.length || 1) - 1,
          video_path: null,
          trace_path: null,
        });

        if (lastResult.steps && lastResult.steps.length > 0) {
          for (let i = 0; i < lastResult.steps.length; i++) {
            const step = lastResult.steps[i];
            let stepError: string | null = null;
            if (step.error) {
              stepError = step.error.message || String(step.error);
            }
            this.resultsService.addTestStep({
              test_result_id: resultId,
              step_index: i,
              title: step.title || `Step ${i + 1}`,
              status: step.error ? 'failed' : 'passed',
              duration_ms: step.duration || 0,
              error_message: stepError,
              error_snippet: null,
              error_location: null,
            });
          }
        }
      }
    }

    for (const childSuite of suite.suites || []) {
      this.walkSuite(runId, childSuite, suiteTitle);
    }
  }

  private parseAndStoreResults(runId: number, output: string): void {
    const lines = output.split('\n');

    for (const line of lines) {
      const passMatch = line.match(/✓.*?\]\s+(.+?)(?:\s+\([\d.]+[ms]+\))?$/);
      const failMatch = line.match(/✘.*?\]\s+(.+?)(?:\s+\([\d.]+[ms]+\))?$/);
      const skipMatch = line.match(/-.*?\]\s+(.+?)(?:\s+\([\d.]+[ms]+\))?$/);

      let testName = '';
      let status: 'passed' | 'failed' | 'skipped' = 'passed';

      if (passMatch) {
        testName = passMatch[1].trim();
        status = 'passed';
      } else if (failMatch) {
        testName = failMatch[1].trim();
        status = 'failed';
      } else if (skipMatch) {
        testName = skipMatch[1].trim();
        status = 'skipped';
      } else {
        continue;
      }

      const tcIdMatch = testName.match(/\b(TC-(?:FV-|EL-)?\d+[a-z]?)\b/);
      const durationMatch = line.match(/\(([\d.]+)(ms|s)\)/);
      let durationMs = 0;
      if (durationMatch) {
        durationMs =
          durationMatch[2] === 's'
            ? parseFloat(durationMatch[1]) * 1000
            : parseFloat(durationMatch[1]);
      }

      this.resultsService.addTestResult({
        run_id: runId,
        test_name: testName,
        tc_id: tcIdMatch ? tcIdMatch[1] : null,
        file_path: null,
        status,
        duration_ms: durationMs,
        error_message: null,
        retry_count: 0,
        video_path: null,
        trace_path: null,
      });
    }
  }
}
