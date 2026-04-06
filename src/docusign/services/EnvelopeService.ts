/**
 * DocuSign Envelope Service
 *
 * Core data fetching layer. Wraps the DocuSign eSignature REST API
 * to retrieve envelope data, recipient info, and audit events.
 * All analytics computation happens in AnalyticsService.
 */

import { DocuSignAuth } from './DocuSignAuth';
import {
  DocuSignEnvelope,
  DocuSignAuditEvent,
  EnvelopeQueryParams,
  EnvelopeStatus,
} from '../models/types';

interface ListEnvelopesResponse {
  envelopes: DocuSignEnvelope[];
  resultSetSize: string;
  totalSetSize: string;
  startPosition: string;
  endPosition: string;
  nextUri?: string;
}

export class EnvelopeService {
  private auth: DocuSignAuth;

  constructor(auth: DocuSignAuth) {
    this.auth = auth;
  }

  /**
   * Fetch envelopes with status changes in a date range.
   * This is the primary method for pulling analytics data.
   *
   * DocuSign limits: 200 envelopes per page by default.
   * This method auto-paginates to get all results.
   */
  async listEnvelopes(params: EnvelopeQueryParams): Promise<DocuSignEnvelope[]> {
    const allEnvelopes: DocuSignEnvelope[] = [];
    let startPosition = params.startPosition || 0;
    const count = params.count || 100;
    let hasMore = true;

    while (hasMore) {
      const queryParams = new URLSearchParams();

      if (params.fromDate) queryParams.set('from_date', params.fromDate);
      if (params.toDate) queryParams.set('to_date', params.toDate);
      if (params.status) queryParams.set('status', params.status);
      if (params.searchText) queryParams.set('search_text', params.searchText);
      if (params.order) queryParams.set('order', params.order);
      if (params.orderBy) queryParams.set('order_by', params.orderBy);
      queryParams.set('count', count.toString());
      queryParams.set('start_position', startPosition.toString());
      // Include recipient info in the response
      queryParams.set('include', 'recipients,custom_fields');

      const url = `${this.auth.getBasePath()}/v2.1/accounts/${this.auth.getAccountId()}/envelopes?${queryParams}`;
      const response = await this.apiGet<ListEnvelopesResponse>(url);

      if (response.envelopes && response.envelopes.length > 0) {
        allEnvelopes.push(...response.envelopes);
        startPosition += response.envelopes.length;
        hasMore =
          response.nextUri !== undefined &&
          response.envelopes.length === count;
      } else {
        hasMore = false;
      }
    }

    return allEnvelopes;
  }

  /**
   * Get a single envelope with full details.
   */
  async getEnvelope(envelopeId: string): Promise<DocuSignEnvelope> {
    const url =
      `${this.auth.getBasePath()}/v2.1/accounts/${this.auth.getAccountId()}` +
      `/envelopes/${envelopeId}?include=recipients,custom_fields`;
    return this.apiGet<DocuSignEnvelope>(url);
  }

  /**
   * Get recipients for a specific envelope.
   */
  async getRecipients(envelopeId: string): Promise<DocuSignEnvelope['recipients']> {
    const url =
      `${this.auth.getBasePath()}/v2.1/accounts/${this.auth.getAccountId()}` +
      `/envelopes/${envelopeId}/recipients`;
    return this.apiGet(url);
  }

  /**
   * Get audit events (detailed activity log) for an envelope.
   * Useful for tracking exact timestamps of views, signs, etc.
   */
  async getAuditEvents(envelopeId: string): Promise<DocuSignAuditEvent[]> {
    const url =
      `${this.auth.getBasePath()}/v2.1/accounts/${this.auth.getAccountId()}` +
      `/envelopes/${envelopeId}/audit_events`;
    const response = await this.apiGet<{ auditEvents: DocuSignAuditEvent[] }>(url);
    return response.auditEvents || [];
  }

  /**
   * Convenience: get all envelopes from last N days.
   */
  async getEnvelopesLastNDays(days: number): Promise<DocuSignEnvelope[]> {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);

    return this.listEnvelopes({
      fromDate: fromDate.toISOString(),
      order: 'desc',
      orderBy: 'status_changed',
    });
  }

  /**
   * Convenience: get envelopes by status.
   */
  async getEnvelopesByStatus(status: EnvelopeStatus): Promise<DocuSignEnvelope[]> {
    const fromDate = new Date();
    fromDate.setFullYear(fromDate.getFullYear() - 1); // Max lookback 1 year

    return this.listEnvelopes({
      fromDate: fromDate.toISOString(),
      status,
    });
  }

  /**
   * Generic authenticated GET request to DocuSign API.
   */
  private async apiGet<T>(url: string): Promise<T> {
    const token = await this.auth.getAccessToken();

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `DocuSign API error (${response.status}) for ${url}: ${errorBody}`
      );
    }

    return response.json();
  }
}
