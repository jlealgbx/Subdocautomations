import { Router, Request, Response } from 'express';
import { ResultsService } from '../services/ResultsService';
import { ExecutionService } from '../services/ExecutionService';
import { RunConfig } from '../types';

export function createRunRoutes(
  resultsService: ResultsService,
  executionService: ExecutionService
): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    const limit = parseInt(String(req.query.limit)) || 50;
    const offset = parseInt(String(req.query.offset)) || 0;
    const runs = resultsService.getRuns(limit, offset);
    res.json({ runs, total: runs.length });
  });

  router.get('/stats', (_req: Request, res: Response) => {
    res.json(resultsService.getRunStats());
  });

  router.get('/active', (_req: Request, res: Response) => {
    res.json({
      running: executionService.isRunning(),
      runId: executionService.getActiveRunId(),
    });
  });

  router.get('/:id', (req: Request, res: Response) => {
    const run = resultsService.getRunById(parseInt(req.params.id));
    if (!run) {
      res.status(404).json({ error: 'Run not found' });
      return;
    }
    const enriched = req.query.detail === 'full';
    if (enriched) {
      const results = resultsService.getEnrichedResults(run.id);
      res.json({ run, results });
    } else {
      const results = resultsService.getResultsByRunId(run.id);
      res.json({ run, results });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    if (executionService.isRunning()) {
      res.status(409).json({ error: 'A test run is already in progress' });
      return;
    }

    const config: RunConfig = {
      tags: req.body.tags,
      files: req.body.files,
      testNames: req.body.testNames,
      browser: req.body.browser || 'chromium',
      headed: !!req.body.headed,
      slowMo: req.body.slowMo || 0,
      videoEnabled: !!req.body.videoEnabled,
      traceEnabled: !!req.body.traceEnabled,
    };

    try {
      const runId = await executionService.startRun(config);
      res.status(201).json({ runId, status: 'running' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', (req: Request, res: Response) => {
    const runId = parseInt(req.params.id);
    if (executionService.getActiveRunId() === runId) {
      executionService.cancelRun();
      res.json({ success: true, message: 'Run cancelled' });
      return;
    }
    res.status(400).json({ error: 'Run is not active' });
  });

  return router;
}
