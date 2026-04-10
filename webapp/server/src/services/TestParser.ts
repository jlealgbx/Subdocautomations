import fs from 'fs';
import path from 'path';
import { ParsedTest, TestDescribeBlock } from '../types';

const TC_ID_PATTERN = /\b(TC-(?:FV-|EL-)?\d+[a-z]?)\b/;
const TAG_PATTERN = /@[\w-]+/g;

export class TestParser {
  private testsDir: string;
  private cachedTests: ParsedTest[] | null = null;
  private cachedBlocks: TestDescribeBlock[] | null = null;
  private lastScanTime = 0;

  constructor(projectRoot: string) {
    this.testsDir = path.join(projectRoot, 'tests');
  }

  parseAll(force = false): { tests: ParsedTest[]; blocks: TestDescribeBlock[] } {
    const now = Date.now();
    if (!force && this.cachedTests && now - this.lastScanTime < 10_000) {
      return { tests: this.cachedTests, blocks: this.cachedBlocks! };
    }

    const specFiles = this.findSpecFiles(this.testsDir);
    const allTests: ParsedTest[] = [];
    const allBlocks: TestDescribeBlock[] = [];

    for (const filePath of specFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const relativePath = path.relative(path.join(this.testsDir, '..'), filePath).replace(/\\/g, '/');
      const { tests, blocks } = this.parseFile(content, filePath, relativePath);
      allTests.push(...tests);
      allBlocks.push(...blocks);
    }

    this.cachedTests = allTests;
    this.cachedBlocks = allBlocks;
    this.lastScanTime = now;

    return { tests: allTests, blocks: allBlocks };
  }

  private findSpecFiles(dir: string): string[] {
    const results: string[] = [];
    if (!fs.existsSync(dir)) return results;

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...this.findSpecFiles(fullPath));
      } else if (entry.name.endsWith('.spec.ts')) {
        results.push(fullPath);
      }
    }
    return results;
  }

  private parseFile(
    content: string,
    filePath: string,
    relativePath: string
  ): { tests: ParsedTest[]; blocks: TestDescribeBlock[] } {
    const lines = content.split('\n');
    const tests: ParsedTest[] = [];
    const blocks: TestDescribeBlock[] = [];

    let currentDescribe = '';
    let describeTags: string[] = [];
    let currentBlock: TestDescribeBlock | null = null;

    const pathway = this.inferPathway(relativePath);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      const describeMatch = trimmed.match(/test\.describe\(\s*['"`](.+?)['"`]/);
      if (describeMatch) {
        currentDescribe = describeMatch[1];
        describeTags = this.extractTags(currentDescribe);
        currentBlock = {
          name: currentDescribe.replace(TAG_PATTERN, '').trim(),
          tags: describeTags,
          tests: [],
          file: relativePath,
        };
        blocks.push(currentBlock);
        continue;
      }

      const testMatch = trimmed.match(/test\(\s*['"`](.+?)['"`]/);
      if (testMatch) {
        const testTitle = testMatch[1];
        const testTags = this.extractTags(testTitle);
        const allTags = [...new Set([...describeTags, ...testTags])];
        const tcIdMatch = testTitle.match(TC_ID_PATTERN);
        const tcId = tcIdMatch ? tcIdMatch[1] : '';

        const cleanName = testTitle
          .replace(TC_ID_PATTERN, '')
          .replace(TAG_PATTERN, '')
          .replace(/^[\s:—-]+/, '')
          .trim();

        const test: ParsedTest = {
          id: `${relativePath}::${tcId || cleanName}`,
          tcId,
          name: cleanName,
          fullTitle: testTitle,
          file: filePath,
          relativePath,
          describe: currentDescribe.replace(TAG_PATTERN, '').trim(),
          tags: allTags,
          pathway: this.refinePathway(pathway, allTags),
          line: i + 1,
        };

        tests.push(test);
        if (currentBlock) {
          currentBlock.tests.push(test);
        }
      }
    }

    return { tests, blocks };
  }

  private extractTags(text: string): string[] {
    const matches = text.match(TAG_PATTERN);
    return matches ? matches.map((t) => t.toLowerCase()) : [];
  }

  private inferPathway(relativePath: string): 'individual' | 'entity' | 'shared' {
    if (relativePath.includes('/individual/')) return 'individual';
    if (relativePath.includes('/entity/')) return 'entity';
    return 'shared';
  }

  private refinePathway(
    basePathway: 'individual' | 'entity' | 'shared',
    tags: string[]
  ): 'individual' | 'entity' | 'shared' {
    if (basePathway !== 'shared') return basePathway;
    if (tags.includes('@individual') && !tags.includes('@entity')) return 'individual';
    if (tags.includes('@entity') && !tags.includes('@individual')) return 'entity';
    return 'shared';
  }

  getTestById(id: string): ParsedTest | undefined {
    const { tests } = this.parseAll();
    return tests.find((t) => t.id === id || t.tcId === id);
  }

  getTestsByTag(tag: string): ParsedTest[] {
    const { tests } = this.parseAll();
    const normalized = tag.startsWith('@') ? tag.toLowerCase() : `@${tag.toLowerCase()}`;
    return tests.filter((t) => t.tags.includes(normalized));
  }

  getTestsByPathway(pathway: string): ParsedTest[] {
    const { tests } = this.parseAll();
    return tests.filter((t) => t.pathway === pathway);
  }

  getAllTags(): string[] {
    const { tests } = this.parseAll();
    const tagSet = new Set<string>();
    for (const t of tests) {
      for (const tag of t.tags) tagSet.add(tag);
    }
    return [...tagSet].sort();
  }

  getTestFiles(): string[] {
    const { tests } = this.parseAll();
    return [...new Set(tests.map((t) => t.relativePath))].sort();
  }

  findDuplicateTcIds(): Map<string, ParsedTest[]> {
    const { tests } = this.parseAll();
    const byTcId = new Map<string, ParsedTest[]>();
    for (const t of tests) {
      if (!t.tcId) continue;
      const existing = byTcId.get(t.tcId) || [];
      existing.push(t);
      byTcId.set(t.tcId, existing);
    }
    const duplicates = new Map<string, ParsedTest[]>();
    for (const [tcId, group] of byTcId) {
      if (group.length > 1) duplicates.set(tcId, group);
    }
    return duplicates;
  }

  getStats(): {
    total: number;
    byPathway: Record<string, number>;
    byTag: Record<string, number>;
    byFile: Record<string, number>;
    duplicateTcIds: string[];
  } {
    const { tests } = this.parseAll();
    const byPathway: Record<string, number> = {};
    const byTag: Record<string, number> = {};
    const byFile: Record<string, number> = {};

    for (const t of tests) {
      byPathway[t.pathway] = (byPathway[t.pathway] || 0) + 1;
      byFile[t.relativePath] = (byFile[t.relativePath] || 0) + 1;
      for (const tag of t.tags) {
        byTag[tag] = (byTag[tag] || 0) + 1;
      }
    }

    const duplicates = this.findDuplicateTcIds();

    return {
      total: tests.length,
      byPathway,
      byTag,
      byFile,
      duplicateTcIds: [...duplicates.keys()],
    };
  }
}
