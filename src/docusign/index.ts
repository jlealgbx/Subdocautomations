/**
 * DocuSign Analytics Module - Public API
 *
 * Usage in your existing Express app:
 *
 *   import { createDocuSignRouter } from './src/docusign';
 *   app.use('/api/docusign', createDocuSignRouter());
 *
 * Or use individual services directly:
 *
 *   import { DocuSignAuth, EnvelopeService, AnalyticsService } from './src/docusign';
 *   const auth = new DocuSignAuth();
 *   const envelopes = new EnvelopeService(auth);
 *   const analytics = new AnalyticsService();
 *
 *   const data = await envelopes.getEnvelopesLastNDays(30);
 *   const summary = analytics.computeDashboardSummary(data);
 */

export { DocuSignAuth } from './services/DocuSignAuth';
export { EnvelopeService } from './services/EnvelopeService';
export { AnalyticsService } from './services/AnalyticsService';
export { WebhookService } from './services/WebhookService';
export { createDocuSignRouter } from './routes/analyticsRoutes';
export * from './models/types';
