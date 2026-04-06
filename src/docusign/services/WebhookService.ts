/**
 * DocuSign Connect Webhook Service
 *
 * Handles real-time event notifications from DocuSign Connect.
 * Instead of polling the API, Connect pushes events to your server
 * as they happen (envelope sent, delivered, signed, completed, etc.).
 *
 * Setup in DocuSign Admin:
 * 1. Go to Settings > Connect
 * 2. Add a new configuration pointing to your webhook URL
 * 3. Select envelope events: Sent, Delivered, Completed, Declined, Voided
 * 4. Enable HMAC signature verification
 * 5. Save the HMAC key in your env as DOCUSIGN_CONNECT_HMAC_KEY
 */

import * as crypto from 'crypto';
import { DocuSignConnectPayload, DocuSignEnvelope } from '../models/types';

// In-memory event store. In production, replace with your database.
interface StoredEvent {
  envelopeId: string;
  event: string;
  receivedAt: Date;
  envelope: DocuSignEnvelope;
}

export class WebhookService {
  private hmacKey: string;
  private eventStore: StoredEvent[] = [];
  private eventHandlers: Map<string, Array<(payload: DocuSignConnectPayload) => void>> = new Map();

  constructor(hmacKey?: string) {
    this.hmacKey = hmacKey || process.env.DOCUSIGN_CONNECT_HMAC_KEY || '';
  }

  /**
   * Verify the HMAC signature on an incoming webhook request.
   * DocuSign signs the payload body with your shared HMAC key.
   *
   * @param body - Raw request body string
   * @param signature - Value of the X-DocuSign-Signature-1 header
   * @returns true if valid
   */
  verifySignature(body: string, signature: string): boolean {
    if (!this.hmacKey) {
      console.warn(
        'DOCUSIGN_CONNECT_HMAC_KEY not set. Skipping HMAC verification. ' +
        'This is insecure in production.'
      );
      return true;
    }

    const computedHash = crypto
      .createHmac('sha256', this.hmacKey)
      .update(body, 'utf8')
      .digest('base64');

    return crypto.timingSafeEqual(
      Buffer.from(computedHash),
      Buffer.from(signature)
    );
  }

  /**
   * Process an incoming Connect webhook payload.
   * Call this from your Express/Fastify route handler.
   *
   * @param rawBody - The raw request body string
   * @param signature - The X-DocuSign-Signature-1 header value
   * @returns The parsed event, or throws if invalid
   */
  processWebhook(rawBody: string, signature: string): StoredEvent {
    // Verify HMAC
    if (!this.verifySignature(rawBody, signature)) {
      throw new Error('Invalid DocuSign Connect HMAC signature');
    }

    // Parse payload
    const payload: DocuSignConnectPayload = JSON.parse(rawBody);
    const { envelopeId, envelopeSummary } = payload.data;

    const event: StoredEvent = {
      envelopeId,
      event: payload.event,
      receivedAt: new Date(),
      envelope: envelopeSummary,
    };

    // Store event
    this.eventStore.push(event);

    // Keep only last 10,000 events in memory
    if (this.eventStore.length > 10000) {
      this.eventStore = this.eventStore.slice(-10000);
    }

    // Notify registered handlers
    const handlers = this.eventHandlers.get(payload.event) || [];
    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (err) {
        console.error(`Webhook handler error for ${payload.event}:`, err);
      }
    }

    // Also notify catch-all handlers
    const catchAll = this.eventHandlers.get('*') || [];
    for (const handler of catchAll) {
      try {
        handler(payload);
      } catch (err) {
        console.error('Webhook catch-all handler error:', err);
      }
    }

    return event;
  }

  /**
   * Register a handler for a specific event type.
   *
   * Event types from DocuSign Connect:
   * - envelope-sent
   * - envelope-delivered
   * - envelope-completed
   * - envelope-declined
   * - envelope-voided
   * - recipient-sent
   * - recipient-delivered
   * - recipient-completed
   * - recipient-declined
   * - * (catch-all)
   */
  on(event: string, handler: (payload: DocuSignConnectPayload) => void): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, []);
    }
    this.eventHandlers.get(event)!.push(handler);
  }

  /**
   * Get recent webhook events. Useful for the "Recent Activity" widget.
   */
  getRecentEvents(limit: number = 50): StoredEvent[] {
    return this.eventStore.slice(-limit).reverse();
  }

  /**
   * Get events for a specific envelope.
   */
  getEventsForEnvelope(envelopeId: string): StoredEvent[] {
    return this.eventStore.filter((e) => e.envelopeId === envelopeId);
  }

  /**
   * Get event counts by type (for a quick "what's happening" view).
   */
  getEventCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const event of this.eventStore) {
      counts[event.event] = (counts[event.event] || 0) + 1;
    }
    return counts;
  }

  /**
   * Clear the in-memory event store.
   */
  clearEvents(): void {
    this.eventStore = [];
  }
}
