import { Router, Request, Response } from 'express';
import { AgentService } from '../services/AgentService';
import { LaunchAgentRequest } from '../types';

export function createAgentRoutes(agentService: AgentService): Router {
  const router = Router();

  router.get('/config', (_req: Request, res: Response) => {
    res.json({
      configured: agentService.isConfigured(),
      stats: agentService.getStats(),
    });
  });

  router.get('/', async (_req: Request, res: Response) => {
    try {
      const agents = await agentService.listAgents();
      res.json({ agents });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req: Request, res: Response) => {
    const request: LaunchAgentRequest = {
      type: req.body.type,
      runId: req.body.runId,
      testResultId: req.body.testResultId,
      fieldIds: req.body.fieldIds,
      pageObjectPath: req.body.pageObjectPath,
      customPrompt: req.body.customPrompt,
    };

    if (!request.type) {
      res.status(400).json({ error: 'Agent type is required' });
      return;
    }

    try {
      const agent = await agentService.launchAgent(request);
      res.status(201).json(agent);
    } catch (err: any) {
      const status = err.message.includes('not configured') ? 503 : 500;
      res.status(status).json({ error: err.message });
    }
  });

  router.get('/:cursorId', async (req: Request, res: Response) => {
    try {
      const agent = await agentService.getAgent(req.params.cursorId);
      if (!agent) {
        res.status(404).json({ error: 'Agent not found' });
        return;
      }
      res.json(agent);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/:cursorId/followup', async (req: Request, res: Response) => {
    const { message } = req.body;
    if (!message) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    try {
      await agentService.followUp(req.params.cursorId, message);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
