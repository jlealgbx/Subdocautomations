import express from 'express';
import cors from 'cors';
import path from 'path';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';

import { TestParser } from './services/TestParser';
import { FieldRulesService } from './services/FieldRulesService';
import { ResultsService } from './services/ResultsService';
import { ExecutionService } from './services/ExecutionService';
import { AgentService } from './services/AgentService';

import { createTestRoutes } from './routes/tests';
import { createFieldRoutes } from './routes/fields';
import { createRunRoutes } from './routes/runs';
import { createCoverageRoutes } from './routes/coverage';
import { createAgentRoutes } from './routes/agent';

const PORT = parseInt(process.env.PORT || '3001');
const PROJECT_ROOT = path.resolve(__dirname, '../../../');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

const parser = new TestParser(PROJECT_ROOT);
const fieldService = new FieldRulesService(PROJECT_ROOT);
const resultsService = new ResultsService();
const executionService = new ExecutionService(PROJECT_ROOT, resultsService);
const agentService = new AgentService(PROJECT_ROOT, resultsService, fieldService, parser);

app.use('/api/tests', createTestRoutes(parser));
app.use('/api/fields', createFieldRoutes(fieldService));
app.use('/api/runs', createRunRoutes(resultsService, executionService));
app.use('/api/coverage', createCoverageRoutes(parser, fieldService));
app.use('/api/agents', createAgentRoutes(agentService));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    projectRoot: PROJECT_ROOT,
    timestamp: new Date().toISOString(),
  });
});

const clientDist = path.join(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

const wss = new WebSocketServer({ server, path: '/ws/execution' });

const wsClients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  wsClients.add(ws);
  ws.on('close', () => wsClients.delete(ws));

  if (executionService.isRunning()) {
    ws.send(JSON.stringify({
      type: 'status',
      running: true,
      runId: executionService.getActiveRunId(),
    }));
  }
});

function broadcast(data: any) {
  const message = JSON.stringify(data);
  for (const client of wsClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}

executionService.on('run:start', (data) => {
  broadcast({ type: 'run:start', ...data });
});

executionService.on('run:output', (data) => {
  broadcast({ type: 'run:output', ...data });
});

executionService.on('run:complete', (data) => {
  broadcast({ type: 'run:complete', ...data });
});

executionService.on('run:error', (data) => {
  broadcast({ type: 'run:error', ...data });
});

executionService.on('run:cancelled', (data) => {
  broadcast({ type: 'run:cancelled', ...data });
});

server.listen(PORT, () => {
  console.log(`Subdoc Test Manager server running on http://localhost:${PORT}`);
  console.log(`Project root: ${PROJECT_ROOT}`);

  const { tests } = parser.parseAll(true);
  console.log(`Parsed ${tests.length} test cases from spec files`);

  const fieldStats = fieldService.getStats();
  console.log(`Loaded ${fieldStats.activeFields} active fields from fieldRules.json`);
});
