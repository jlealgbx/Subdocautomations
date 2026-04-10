import { Router, Request, Response } from 'express';
import { TestParser } from '../services/TestParser';
import fs from 'fs';

export function createTestRoutes(parser: TestParser): Router {
  const router = Router();

  router.get('/', (_req: Request, res: Response) => {
    const { tests } = parser.parseAll();
    const { tag, pathway, file, search } = _req.query;

    let filtered = tests;

    if (tag) {
      const normalized = String(tag).startsWith('@') ? String(tag).toLowerCase() : `@${String(tag).toLowerCase()}`;
      filtered = filtered.filter((t) => t.tags.includes(normalized));
    }

    if (pathway) {
      filtered = filtered.filter((t) => t.pathway === String(pathway));
    }

    if (file) {
      filtered = filtered.filter((t) => t.relativePath === String(file));
    }

    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.tcId.toLowerCase().includes(q) ||
          t.fullTitle.toLowerCase().includes(q)
      );
    }

    res.json({ tests: filtered, total: filtered.length });
  });

  router.get('/stats', (_req: Request, res: Response) => {
    res.json(parser.getStats());
  });

  router.get('/tags', (_req: Request, res: Response) => {
    res.json(parser.getAllTags());
  });

  router.get('/files', (_req: Request, res: Response) => {
    res.json(parser.getTestFiles());
  });

  router.get('/blocks', (_req: Request, res: Response) => {
    const { blocks } = parser.parseAll();
    res.json(blocks);
  });

  router.get('/duplicates', (_req: Request, res: Response) => {
    const dupes = parser.findDuplicateTcIds();
    const result: Record<string, any[]> = {};
    for (const [tcId, tests] of dupes) {
      result[tcId] = tests.map((t) => ({
        file: t.relativePath,
        describe: t.describe,
        name: t.name,
        line: t.line,
      }));
    }
    res.json(result);
  });

  router.get('/:id', (req: Request, res: Response) => {
    const test = parser.getTestById(req.params.id);
    if (!test) {
      res.status(404).json({ error: 'Test not found' });
      return;
    }

    let source = '';
    try {
      source = fs.readFileSync(test.file, 'utf-8');
    } catch {
      // file not readable
    }

    res.json({ ...test, source });
  });

  return router;
}
