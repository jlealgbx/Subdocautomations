/**
 * DocuSign Analytics API Routes
 *
 * Express routes that power the React dashboard.
 * Mount these in your existing Express app:
 *
 *   import { createDocuSignRouter } from './src/docusign/routes/analyticsRoutes';
 *   app.use('/api/docusign', createDocuSignRouter());
 */

import { Router, Request, Response } from 'express';
import { DocuSignAuth } from '../services/DocuSignAuth';
import { EnvelopeService } from '../services/EnvelopeService';
import { AnalyticsService } from '../services/AnalyticsService';
import { WebhookService } from '../services/WebhookService';

export function createDocuSignRouter(): Router {
  const router = Router();
  const auth = new DocuSignAuth();
  const envelopeService = new EnvelopeService(auth);
  const analyticsService = new AnalyticsService();
  const webhookService = new WebhookService();

  // ── Dashboard Summary ──
  // GET /api/docusign/dashboard?days=30&slaHours=48
  // Returns the full DashboardSummary object for the React frontend.
  router.get('/dashboard', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const slaHours = parseInt(req.query.slaHours as string) || 48;

      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const summary = analyticsService.computeDashboardSummary(envelopes, slaHours);

      res.json({
        success: true,
        data: summary,
        meta: {
          envelopeCount: envelopes.length,
          dateRange: {
            from: new Date(Date.now() - days * 86400000).toISOString(),
            to: new Date().toISOString(),
          },
          generatedAt: new Date().toISOString(),
        },
      });
    } catch (error: any) {
      console.error('Dashboard error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // ── Envelope Metrics Only ──
  // GET /api/docusign/metrics/envelopes?days=30
  router.get('/metrics/envelopes', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const metrics = analyticsService.computeEnvelopeMetrics(envelopes);
      res.json({ success: true, data: metrics });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── Recipient Metrics Only ──
  // GET /api/docusign/metrics/recipients?days=30
  router.get('/metrics/recipients', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const metrics = analyticsService.computeRecipientMetrics(envelopes);
      res.json({ success: true, data: metrics });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── Signing Funnel ──
  // GET /api/docusign/funnel?days=30
  router.get('/funnel', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const funnel = analyticsService.computeFunnel(envelopes);
      res.json({ success: true, data: funnel });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── Time Series ──
  // GET /api/docusign/timeseries?days=30
  router.get('/timeseries', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const series = analyticsService.computeTimeSeries(envelopes);
      res.json({ success: true, data: series });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── SLA Breaches ──
  // GET /api/docusign/sla?days=30&thresholdHours=48
  router.get('/sla', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const thresholdHours = parseInt(req.query.thresholdHours as string) || 48;
      const envelopes = await envelopeService.getEnvelopesLastNDays(days);
      const breaches = analyticsService.computeSLABreaches(envelopes, thresholdHours);
      res.json({ success: true, data: breaches });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── Single Envelope Detail ──
  // GET /api/docusign/envelopes/:envelopeId
  router.get('/envelopes/:envelopeId', async (req: Request, res: Response) => {
    try {
      const envelope = await envelopeService.getEnvelope(req.params.envelopeId);
      const auditEvents = await envelopeService.getAuditEvents(req.params.envelopeId);
      res.json({
        success: true,
        data: { envelope, auditEvents },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── Envelope List (paginated) ──
  // GET /api/docusign/envelopes?days=30&status=completed&page=1&pageSize=25
  router.get('/envelopes', async (req: Request, res: Response) => {
    try {
      const days = parseInt(req.query.days as string) || 30;
      const status = req.query.status as string | undefined;
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 25;

      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - days);

      const envelopes = await envelopeService.listEnvelopes({
        fromDate: fromDate.toISOString(),
        status: status as any,
        count: pageSize,
        startPosition: (page - 1) * pageSize,
        order: 'desc',
        orderBy: 'status_changed',
      });

      res.json({
        success: true,
        data: envelopes,
        meta: { page, pageSize, count: envelopes.length },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // ── DocuSign Connect Webhook Receiver ──
  // POST /api/docusign/webhook
  // Configure this URL in DocuSign Admin > Settings > Connect
  router.post('/webhook', (req: Request, res: Response) => {
    try {
      const signature = req.headers['x-docusign-signature-1'] as string || '';
      const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);

      const event = webhookService.processWebhook(rawBody, signature);

      console.log(
        `[DocuSign Connect] ${event.event} for envelope ${event.envelopeId}`
      );

      // Return 200 quickly — DocuSign retries on non-2xx
      res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error.message);
      // Still return 200 to prevent DocuSign from retrying on HMAC failures
      // (log the error for investigation)
      res.status(200).json({ received: true, error: error.message });
    }
  });

  // ── Webhook Events (from in-memory store) ──
  // GET /api/docusign/webhook/events?limit=50
  router.get('/webhook/events', (_req: Request, res: Response) => {
    const limit = parseInt(_req.query.limit as string) || 50;
    const events = webhookService.getRecentEvents(limit);
    const counts = webhookService.getEventCounts();
    res.json({ success: true, data: { events, counts } });
  });

  return router;
}
