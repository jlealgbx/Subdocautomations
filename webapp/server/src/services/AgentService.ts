import fs from 'fs';
import path from 'path';
import { getDb } from '../db/database';
import { ResultsService } from './ResultsService';
import { FieldRulesService } from './FieldRulesService';
import { TestParser } from './TestParser';
import {
  LaunchAgentRequest,
  AgentTriggerType,
  CursorAgent,
  StoredAgent,
} from '../types';

const CURSOR_API_BASE = 'https://api.cursor.com/v0';

interface CursorApiResponse {
  id: string;
  name: string;
  status: string;
  source: { repository: string; ref: string };
  target?: { branchName: string; url: string; autoCreatePr: boolean };
  createdAt: string;
}

export class AgentService {
  private apiKey: string;
  private repoUrl: string;
  private defaultRef: string;
  private projectRoot: string;
  private resultsService: ResultsService;
  private fieldService: FieldRulesService;
  private parser: TestParser;

  constructor(
    projectRoot: string,
    resultsService: ResultsService,
    fieldService: FieldRulesService,
    parser: TestParser
  ) {
    this.projectRoot = projectRoot;
    this.resultsService = resultsService;
    this.fieldService = fieldService;
    this.parser = parser;

    this.apiKey = process.env.CURSOR_API_KEY || '';
    this.repoUrl = process.env.CURSOR_GITHUB_REPO || '';
    this.defaultRef = process.env.CURSOR_DEFAULT_REF || 'main';
  }

  isConfigured(): boolean {
    return !!(this.apiKey && this.repoUrl);
  }

  async launchAgent(request: LaunchAgentRequest): Promise<StoredAgent> {
    if (!this.isConfigured()) {
      throw new Error('Cursor API not configured. Set CURSOR_API_KEY and CURSOR_GITHUB_REPO in .env');
    }

    const prompt = await this.buildPrompt(request);

    const response = await fetch(`${CURSOR_API_BASE}/agents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: { text: prompt },
        source: {
          repository: this.repoUrl,
          ref: this.defaultRef,
        },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Cursor API error (${response.status}): ${err}`);
    }

    const data: CursorApiResponse = await response.json();

    const stored = this.storeAgent({
      cursorId: data.id,
      prompt,
      triggerType: request.type,
      triggerContext: JSON.stringify({
        type: request.type,
        runId: request.runId,
        testResultId: request.testResultId,
        fieldIds: request.fieldIds,
        pageObjectPath: request.pageObjectPath,
      }),
      status: data.status,
      branchName: data.target?.branchName || null,
      agentUrl: data.target?.url || null,
    });

    return stored;
  }

  async listAgents(): Promise<StoredAgent[]> {
    const db = getDb();
    const rows = db.prepare(
      'SELECT * FROM agents ORDER BY created_at DESC LIMIT 50'
    ).all() as StoredAgent[];

    if (this.isConfigured()) {
      await this.syncActiveAgentStatuses(rows);
    }

    return db.prepare(
      'SELECT * FROM agents ORDER BY created_at DESC LIMIT 50'
    ).all() as StoredAgent[];
  }

  async getAgent(cursorId: string): Promise<(StoredAgent & { conversation?: any[] }) | null> {
    const db = getDb();
    const row = db.prepare('SELECT * FROM agents WHERE cursor_id = ?').get(cursorId) as StoredAgent | undefined;
    if (!row) return null;

    if (this.isConfigured() && (row.status === 'CREATING' || row.status === 'RUNNING')) {
      const updated = await this.fetchAgentStatus(cursorId);
      if (updated) {
        this.updateAgentStatus(cursorId, updated.status, updated.target?.branchName, updated.target?.url);
        Object.assign(row, {
          status: updated.status,
          branch_name: updated.target?.branchName || row.branch_name,
          agent_url: updated.target?.url || row.agent_url,
        });
      }
    }

    let conversation: any[] = [];
    if (this.isConfigured()) {
      try {
        conversation = await this.fetchConversation(cursorId);
      } catch {
        // conversation fetch is optional
      }
    }

    return { ...row, conversation };
  }

  async followUp(cursorId: string, message: string): Promise<void> {
    if (!this.isConfigured()) {
      throw new Error('Cursor API not configured');
    }

    const response = await fetch(`${CURSOR_API_BASE}/agents/${cursorId}/followup`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: { text: message } }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Cursor API followup error (${response.status}): ${err}`);
    }
  }

  getStats(): { total: number; active: number; completed: number; errored: number } {
    const db = getDb();
    const total = (db.prepare('SELECT COUNT(*) as c FROM agents').get() as any)?.c || 0;
    const active = (db.prepare("SELECT COUNT(*) as c FROM agents WHERE status IN ('CREATING', 'RUNNING')").get() as any)?.c || 0;
    const completed = (db.prepare("SELECT COUNT(*) as c FROM agents WHERE status = 'COMPLETED'").get() as any)?.c || 0;
    const errored = (db.prepare("SELECT COUNT(*) as c FROM agents WHERE status = 'ERRORED'").get() as any)?.c || 0;
    return { total, active, completed, errored };
  }

  private async buildPrompt(request: LaunchAgentRequest): Promise<string> {
    if (request.customPrompt) {
      return request.customPrompt;
    }

    switch (request.type) {
      case 'fix-test':
        return this.buildFixTestPrompt(request.runId!, request.testResultId!);
      case 'generate-tests':
        return this.buildGenerateTestsPrompt(request.fieldIds || []);
      case 'harden-locators':
        return this.buildHardenLocatorsPrompt(request.pageObjectPath || '');
      case 'batch-improvement':
        return this.buildBatchImprovementPrompt();
      default:
        throw new Error(`Unknown agent type: ${request.type}`);
    }
  }

  private buildFixTestPrompt(runId: number, testResultId: number): string {
    const result = this.getTestResult(testResultId);
    if (!result) throw new Error(`Test result ${testResultId} not found`);

    const sections: string[] = [
      `# Fix Failing Playwright Test`,
      '',
      `## Failure Details`,
      `- **Test Name:** ${result.test_name}`,
      `- **TC ID:** ${result.tc_id || 'N/A'}`,
      `- **File:** ${result.file_path || 'unknown'}`,
      `- **Status:** ${result.status}`,
      `- **Run ID:** ${runId}`,
    ];

    if (result.error_message) {
      sections.push('', '## Error Message', '```', result.error_message, '```');
    }

    const steps = this.resultsService.getStepsByResultId(testResultId);
    const failedSteps = steps.filter(s => s.status === 'failed');
    if (failedSteps.length > 0) {
      sections.push('', '## Failed Steps');
      for (const step of failedSteps) {
        sections.push(`- Step ${step.step_index + 1}: ${step.title}`);
        if (step.error_message) sections.push(`  Error: ${step.error_message}`);
        if (step.error_snippet) sections.push(`  Snippet: ${step.error_snippet}`);
        if (step.error_location) sections.push(`  Location: ${step.error_location}`);
      }
    }

    if (result.file_path) {
      const source = this.readFileContent(result.file_path);
      if (source) {
        sections.push('', '## Test Source File', `File: ${result.file_path}`, '```typescript', source, '```');
      }

      const pageObjectPath = this.inferPageObject(source || '', result.test_name);
      if (pageObjectPath) {
        const poSource = this.readFileContent(pageObjectPath);
        if (poSource) {
          sections.push('', '## Related Page Object', `File: ${pageObjectPath}`, '```typescript', poSource, '```');
        }
      }
    }

    if (result.tc_id) {
      const fieldContext = this.getFieldContextByTcId(result.tc_id);
      if (fieldContext) {
        sections.push('', '## Field Rule (from fieldRules.json)', '```json', JSON.stringify(fieldContext, null, 2), '```');
      }
    }

    sections.push(
      '',
      '## Instructions',
      '- Analyze the error and determine the root cause',
      '- Fix the failing test by updating locators, waits, or assertions as needed',
      '- Follow the project\'s locator strategy defined in .cursor/rules/testing-standards.mdc',
      '- Follow SmartIQ-specific patterns in .cursor/rules/smartiq-patterns.mdc',
      '- Update both the page object AND the test file if both need changes',
      '- Prefer getByRole/getByLabel/getByPlaceholder over nth() or CSS selectors',
      '- Replace any waitForTimeout() with proper Playwright assertions',
      '- Make sure every test has at least one expect() assertion',
    );

    return sections.join('\n');
  }

  private buildGenerateTestsPrompt(fieldIds: string[]): string {
    const sections: string[] = [
      '# Generate Playwright Field Validation Tests',
      '',
      '## Fields to Test',
    ];

    for (const fieldId of fieldIds) {
      const field = this.fieldService.getFieldById(fieldId);
      if (!field) continue;

      const fieldType = this.fieldService.getFieldTypeById(field.fieldType);
      sections.push(
        '',
        `### Field: ${fieldId}`,
        '```json',
        JSON.stringify({ field, fieldType }, null, 2),
        '```'
      );
    }

    const existingTestSource = this.readFileContent(
      path.join(this.projectRoot, 'tests/generated/field-validation.spec.ts')
    );
    if (existingTestSource) {
      const truncated = existingTestSource.substring(0, 3000);
      sections.push(
        '',
        '## Existing Test Pattern (first ~100 lines for reference)',
        '```typescript',
        truncated,
        '```'
      );
    }

    sections.push(
      '',
      '## Instructions',
      '- Generate Playwright test cases for each field listed above',
      '- Follow the existing pattern in tests/generated/field-validation.spec.ts',
      '- Include valid, invalid, and boundary cases from the field type definition',
      '- Apply any overrides from the field definition',
      '- Use page objects from src/pages/ for navigation and interaction',
      '- Follow .cursor/rules/testing-standards.mdc for locator and assertion patterns',
      '- Scope error assertions to the specific field, not the whole page',
    );

    return sections.join('\n');
  }

  private buildHardenLocatorsPrompt(pageObjectPath: string): string {
    const resolvedPath = pageObjectPath.startsWith('/')
      ? pageObjectPath
      : path.join(this.projectRoot, pageObjectPath);

    const source = this.readFileContent(resolvedPath);
    if (!source) throw new Error(`Cannot read page object at ${pageObjectPath}`);

    const testFiles = this.findTestsUsing(pageObjectPath);
    const testSources: string[] = [];
    for (const tf of testFiles.slice(0, 3)) {
      const content = this.readFileContent(tf);
      if (content) {
        testSources.push(`\n### ${tf}\n\`\`\`typescript\n${content}\n\`\`\``);
      }
    }

    return [
      '# Harden Fragile Locators in Page Object',
      '',
      `## Page Object: ${pageObjectPath}`,
      '```typescript',
      source,
      '```',
      '',
      '## Tests Using This Page Object',
      ...testSources,
      '',
      '## Instructions',
      '- Replace all .nth(), .first(), .last() locators on form inputs with semantic alternatives',
      '- Use getByRole, getByLabel, getByPlaceholder in preference order',
      '- Keep .first() ONLY for duplicate navigation buttons (Next/Back/Save)',
      '- Update any test files that directly reference changed locator patterns',
      '- Replace any waitForTimeout() with assertion-based waits',
      '- Follow .cursor/rules/testing-standards.mdc and .cursor/rules/smartiq-patterns.mdc',
    ].join('\n');
  }

  private buildBatchImprovementPrompt(): string {
    const pageObjectDir = path.join(this.projectRoot, 'src/pages');
    const poFiles = this.listTsFiles(pageObjectDir);
    const poSummaries: string[] = [];

    for (const file of poFiles) {
      const content = this.readFileContent(file);
      if (!content) continue;
      const relPath = path.relative(this.projectRoot, file);
      const nthCount = (content.match(/\.nth\(/g) || []).length;
      const firstCount = (content.match(/\.first\(\)/g) || []).length;
      const timeoutCount = (content.match(/waitForTimeout/g) || []).length;
      if (nthCount + firstCount + timeoutCount > 0) {
        poSummaries.push(`- **${relPath}**: ${nthCount} nth(), ${firstCount} first(), ${timeoutCount} waitForTimeout()`);
      }
    }

    return [
      '# Batch Improvement: Replace Fragile Patterns Across All Page Objects',
      '',
      '## Files with Fragile Patterns',
      ...poSummaries,
      '',
      '## Instructions',
      '- In each file listed above, replace fragile locator patterns with semantic alternatives',
      '- Replace waitForTimeout() with assertion-based waits (expect().toBeVisible(), expect(page).toHaveURL())',
      '- Keep .first() ONLY on duplicate Next/Back/Save buttons',
      '- Follow .cursor/rules/testing-standards.mdc and .cursor/rules/smartiq-patterns.mdc',
      '- Update any test files that reference changed locator names',
      '- Make one cohesive set of changes across all affected files',
    ].join('\n');
  }

  // --- Helpers ---

  private getTestResult(id: number): any {
    const db = getDb();
    return db.prepare('SELECT * FROM test_results WHERE id = ?').get(id);
  }

  private readFileContent(filePath: string): string | null {
    try {
      const resolved = path.isAbsolute(filePath)
        ? filePath
        : path.join(this.projectRoot, filePath);
      return fs.readFileSync(resolved, 'utf-8');
    } catch {
      return null;
    }
  }

  private inferPageObject(testSource: string, testName: string): string | null {
    const importMatch = testSource.match(/from\s+['"](.+?pages.+?)['"]/);
    if (importMatch) {
      const importPath = importMatch[1];
      const resolved = path.join(this.projectRoot, 'src/pages', path.basename(importPath));
      if (!resolved.endsWith('.ts')) return resolved + '.ts';
      return resolved;
    }

    const nameLower = testName.toLowerCase();
    const pageMap: Record<string, string> = {
      'investor': 'src/pages/InvestorInfoPage.ts',
      'entity': 'src/pages/EntityInfoPage.ts',
      'eligibility': 'src/pages/EligibilityPage.ts',
      'primary contact': 'src/pages/PrimaryContactPage.ts',
      'advisor': 'src/pages/PrimaryContactPage.ts',
      'investment type': 'src/pages/InvestmentTypePage.ts',
      'login': 'src/pages/LoginPage.ts',
    };

    for (const [keyword, poPath] of Object.entries(pageMap)) {
      if (nameLower.includes(keyword)) {
        return path.join(this.projectRoot, poPath);
      }
    }

    return null;
  }

  private getFieldContextByTcId(tcId: string): any | null {
    const fields = this.fieldService.getFields();
    const fieldTypes = this.fieldService.getFieldTypes();

    const fieldIdMatch = tcId.match(/TC-FV-(\d+)/);
    if (!fieldIdMatch) return null;

    for (const field of fields) {
      const ft = fieldTypes[field.fieldType];
      const allCases = [
        ...(field.overrides?.validCases || ft?.validCases || []),
        ...(field.overrides?.invalidCases || ft?.invalidCases || []),
        ...(field.overrides?.boundaryCases || ft?.boundaryCases || []),
      ];
      const matchingCase = allCases.find((c: any) => c.id === tcId);
      if (matchingCase) {
        return { field, fieldType: ft, matchingCase };
      }
    }

    return null;
  }

  private findTestsUsing(pageObjectPath: string): string[] {
    const basename = path.basename(pageObjectPath, '.ts');
    const testsDir = path.join(this.projectRoot, 'tests');
    const results: string[] = [];

    const scanDir = (dir: string) => {
      try {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            scanDir(full);
          } else if (entry.name.endsWith('.spec.ts')) {
            const content = fs.readFileSync(full, 'utf-8');
            if (content.includes(basename)) {
              results.push(full);
            }
          }
        }
      } catch {
        // directory not readable
      }
    };

    scanDir(testsDir);
    return results;
  }

  private listTsFiles(dir: string): string[] {
    try {
      return fs.readdirSync(dir)
        .filter(f => f.endsWith('.ts'))
        .map(f => path.join(dir, f));
    } catch {
      return [];
    }
  }

  private storeAgent(data: {
    cursorId: string;
    prompt: string;
    triggerType: AgentTriggerType;
    triggerContext: string;
    status: string;
    branchName: string | null;
    agentUrl: string | null;
  }): StoredAgent {
    const db = getDb();
    db.prepare(`
      INSERT INTO agents (cursor_id, prompt, trigger_type, trigger_context, status, branch_name, agent_url)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.cursorId,
      data.prompt,
      data.triggerType,
      data.triggerContext,
      data.status,
      data.branchName,
      data.agentUrl
    );

    return db.prepare('SELECT * FROM agents WHERE cursor_id = ?').get(data.cursorId) as StoredAgent;
  }

  private updateAgentStatus(
    cursorId: string,
    status: string,
    branchName?: string | null,
    agentUrl?: string | null
  ): void {
    const db = getDb();
    db.prepare(`
      UPDATE agents SET status = ?, branch_name = COALESCE(?, branch_name), agent_url = COALESCE(?, agent_url), updated_at = datetime('now')
      WHERE cursor_id = ?
    `).run(status, branchName || null, agentUrl || null, cursorId);
  }

  private async fetchAgentStatus(cursorId: string): Promise<CursorApiResponse | null> {
    try {
      const response = await fetch(`${CURSOR_API_BASE}/agents/${cursorId}`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
      });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  }

  private async fetchConversation(cursorId: string): Promise<any[]> {
    const response = await fetch(`${CURSOR_API_BASE}/agents/${cursorId}/conversation`, {
      headers: { 'Authorization': `Bearer ${this.apiKey}` },
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.messages || data.conversation || [];
  }

  private async syncActiveAgentStatuses(agents: StoredAgent[]): Promise<void> {
    const active = agents.filter(a => a.status === 'CREATING' || a.status === 'RUNNING');
    for (const agent of active) {
      const updated = await this.fetchAgentStatus(agent.cursor_id);
      if (updated && updated.status !== agent.status) {
        this.updateAgentStatus(
          agent.cursor_id,
          updated.status,
          updated.target?.branchName,
          updated.target?.url
        );
      }
    }
  }
}
