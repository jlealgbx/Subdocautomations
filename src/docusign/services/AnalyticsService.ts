/**
 * DocuSign Analytics Service
 *
 * Pure computation layer — takes raw envelope data from EnvelopeService
 * and computes every metric the dashboard needs. No API calls here.
 *
 * Metrics computed:
 * ┌─────────────────────────────────────────────────────────────┐
 * │ ENVELOPE METRICS                                           │
 * │  • Total envelopes, breakdown by status                    │
 * │  • Completion rate, decline rate, void rate                │
 * │  • Avg/median time-to-complete (sent → completed)          │
 * │  • Avg time-to-open (sent → delivered)                     │
 * │  • Avg time-to-sign (delivered → signed per recipient)     │
 * ├─────────────────────────────────────────────────────────────┤
 * │ RECIPIENT METRICS                                          │
 * │  • Total recipients, signed/pending/declined counts        │
 * │  • Avg/fastest/slowest time-to-sign                        │
 * │  • Decline reasons aggregation                             │
 * ├─────────────────────────────────────────────────────────────┤
 * │ FUNNEL                                                     │
 * │  • Sent → Delivered → Viewed → Signed → Completed          │
 * ├─────────────────────────────────────────────────────────────┤
 * │ TIME SERIES                                                │
 * │  • Daily counts of sent/completed/declined/voided          │
 * ├─────────────────────────────────────────────────────────────┤
 * │ SLA MONITORING                                             │
 * │  • Envelopes waiting > N hours for signature               │
 * ├─────────────────────────────────────────────────────────────┤
 * │ RECENT ACTIVITY                                            │
 * │  • Last N status changes across all envelopes              │
 * └─────────────────────────────────────────────────────────────┘
 */

import {
  DocuSignEnvelope,
  DocuSignRecipient,
  EnvelopeMetrics,
  RecipientMetrics,
  FunnelStage,
  TimeSeriesPoint,
  RecentActivityItem,
  SLABreach,
  DashboardSummary,
  EnvelopeStatus,
} from '../models/types';

export class AnalyticsService {
  /**
   * Compute the full dashboard summary from raw envelopes.
   * This is the main entry point for the dashboard API.
   */
  computeDashboardSummary(
    envelopes: DocuSignEnvelope[],
    slaThresholdHours: number = 48
  ): DashboardSummary {
    return {
      envelopeMetrics: this.computeEnvelopeMetrics(envelopes),
      recipientMetrics: this.computeRecipientMetrics(envelopes),
      funnel: this.computeFunnel(envelopes),
      timeSeries: this.computeTimeSeries(envelopes),
      recentActivity: this.computeRecentActivity(envelopes, 20),
      slaBreaches: this.computeSLABreaches(envelopes, slaThresholdHours),
    };
  }

  // ── Envelope Metrics ──

  computeEnvelopeMetrics(envelopes: DocuSignEnvelope[]): EnvelopeMetrics {
    const total = envelopes.length;

    // Count by status
    const byStatus = {} as Record<EnvelopeStatus, number>;
    const allStatuses: EnvelopeStatus[] = [
      'created', 'sent', 'delivered', 'completed',
      'declined', 'voided', 'deleted', 'timedOut',
      'authoritativeCopy', 'transferCompleted', 'template', 'correct',
    ];
    for (const s of allStatuses) byStatus[s] = 0;
    for (const env of envelopes) {
      byStatus[env.status] = (byStatus[env.status] || 0) + 1;
    }

    // Rates
    const completionRate = total > 0 ? byStatus.completed / total : 0;
    const declineRate = total > 0 ? byStatus.declined / total : 0;
    const voidRate = total > 0 ? byStatus.voided / total : 0;

    // Time-to-complete: sent → completed (minutes)
    const completionTimes = envelopes
      .filter((e) => e.status === 'completed' && e.sentDateTime && e.completedDateTime)
      .map((e) => this.minutesBetween(e.sentDateTime!, e.completedDateTime!))
      .filter((m) => m > 0);

    // Time-to-open: sent → delivered (minutes)
    const openTimes = envelopes
      .filter((e) => e.sentDateTime && e.deliveredDateTime)
      .map((e) => this.minutesBetween(e.sentDateTime!, e.deliveredDateTime!))
      .filter((m) => m > 0);

    // Time-to-sign: delivered → completed at envelope level
    const signTimes = envelopes
      .filter((e) => e.deliveredDateTime && e.completedDateTime)
      .map((e) => this.minutesBetween(e.deliveredDateTime!, e.completedDateTime!))
      .filter((m) => m > 0);

    return {
      total,
      byStatus,
      completionRate: Math.round(completionRate * 10000) / 100,
      declineRate: Math.round(declineRate * 10000) / 100,
      voidRate: Math.round(voidRate * 10000) / 100,
      avgTimeToComplete: this.average(completionTimes),
      avgTimeToSign: this.average(signTimes),
      avgTimeToOpen: this.average(openTimes),
      medianTimeToComplete: this.median(completionTimes),
    };
  }

  // ── Recipient Metrics ──

  computeRecipientMetrics(envelopes: DocuSignEnvelope[]): RecipientMetrics {
    const allRecipients = this.extractAllSigners(envelopes);
    const totalRecipients = allRecipients.length;

    const signedCount = allRecipients.filter(
      (r) => r.status === 'signed' || r.status === 'completed'
    ).length;
    const pendingCount = allRecipients.filter(
      (r) => r.status === 'sent' || r.status === 'delivered'
    ).length;
    const declinedCount = allRecipients.filter(
      (r) => r.status === 'declined'
    ).length;

    // Time-to-sign per recipient: delivered → signed
    const recipientSignTimes = allRecipients
      .filter((r) => r.deliveredDateTime && r.signedDateTime)
      .map((r) => this.minutesBetween(r.deliveredDateTime!, r.signedDateTime!))
      .filter((m) => m > 0);

    // Decline reasons
    const reasonMap = new Map<string, number>();
    for (const r of allRecipients) {
      if (r.status === 'declined' && r.declinedReason) {
        const reason = r.declinedReason.trim() || 'No reason given';
        reasonMap.set(reason, (reasonMap.get(reason) || 0) + 1);
      }
    }
    const declineReasons = Array.from(reasonMap.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    return {
      totalRecipients,
      signedCount,
      pendingCount,
      declinedCount,
      avgTimeToSign: this.average(recipientSignTimes),
      fastestSign: recipientSignTimes.length > 0 ? Math.min(...recipientSignTimes) : null,
      slowestSign: recipientSignTimes.length > 0 ? Math.max(...recipientSignTimes) : null,
      declineReasons,
    };
  }

  // ── Signing Funnel ──

  computeFunnel(envelopes: DocuSignEnvelope[]): FunnelStage[] {
    const total = envelopes.length;
    if (total === 0) return [];

    // Funnel stages: each stage includes envelopes that reached AT LEAST that point
    const sent = envelopes.filter(
      (e) => e.sentDateTime != null
    ).length;
    const delivered = envelopes.filter(
      (e) => e.deliveredDateTime != null
    ).length;
    const completed = envelopes.filter(
      (e) => e.status === 'completed'
    ).length;

    // "Viewed" approximation: delivered but not yet completed
    // (In production, use audit events for precise view tracking)
    const viewed = delivered; // delivered ≈ opened by recipient

    const stages = [
      { stage: 'Sent', count: sent },
      { stage: 'Delivered / Opened', count: delivered },
      { stage: 'Viewed', count: viewed },
      { stage: 'Completed', count: completed },
    ];

    return stages.map((s) => ({
      ...s,
      percentage: sent > 0 ? Math.round((s.count / sent) * 10000) / 100 : 0,
    }));
  }

  // ── Time Series (daily aggregation) ──

  computeTimeSeries(envelopes: DocuSignEnvelope[]): TimeSeriesPoint[] {
    const dateMap = new Map<
      string,
      { sent: number; completed: number; declined: number; voided: number }
    >();

    for (const env of envelopes) {
      // Use the most relevant date for each status
      const dateStr = this.toDateKey(
        env.statusChangedDateTime || env.createdDateTime
      );

      if (!dateMap.has(dateStr)) {
        dateMap.set(dateStr, { sent: 0, completed: 0, declined: 0, voided: 0 });
      }
      const entry = dateMap.get(dateStr)!;

      if (env.sentDateTime) {
        const sentDate = this.toDateKey(env.sentDateTime);
        if (!dateMap.has(sentDate)) {
          dateMap.set(sentDate, { sent: 0, completed: 0, declined: 0, voided: 0 });
        }
        dateMap.get(sentDate)!.sent++;
      }

      switch (env.status) {
        case 'completed':
          entry.completed++;
          break;
        case 'declined':
          entry.declined++;
          break;
        case 'voided':
          entry.voided++;
          break;
      }
    }

    return Array.from(dateMap.entries())
      .map(([date, counts]) => ({ date, ...counts }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  // ── Recent Activity ──

  computeRecentActivity(
    envelopes: DocuSignEnvelope[],
    limit: number = 20
  ): RecentActivityItem[] {
    const activities: RecentActivityItem[] = [];

    for (const env of envelopes) {
      // Envelope-level activity
      activities.push({
        envelopeId: env.envelopeId,
        emailSubject: env.emailSubject || 'Untitled',
        recipientName: env.sender?.userName || 'Unknown',
        recipientEmail: env.sender?.email || '',
        action: `Envelope ${env.status}`,
        timestamp: env.statusChangedDateTime || env.lastModifiedDateTime,
      });

      // Recipient-level activity
      const signers = env.recipients?.signers || [];
      for (const signer of signers) {
        if (signer.signedDateTime) {
          activities.push({
            envelopeId: env.envelopeId,
            emailSubject: env.emailSubject || 'Untitled',
            recipientName: signer.name,
            recipientEmail: signer.email,
            action: 'Signed',
            timestamp: signer.signedDateTime,
          });
        }
        if (signer.declinedDateTime) {
          activities.push({
            envelopeId: env.envelopeId,
            emailSubject: env.emailSubject || 'Untitled',
            recipientName: signer.name,
            recipientEmail: signer.email,
            action: `Declined: ${signer.declinedReason || 'No reason'}`,
            timestamp: signer.declinedDateTime,
          });
        }
      }
    }

    return activities
      .filter((a) => a.timestamp)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  // ── SLA Breach Detection ──

  computeSLABreaches(
    envelopes: DocuSignEnvelope[],
    thresholdHours: number = 48
  ): SLABreach[] {
    const breaches: SLABreach[] = [];
    const now = Date.now();

    for (const env of envelopes) {
      // Only check envelopes that are waiting for action
      if (!['sent', 'delivered'].includes(env.status)) continue;
      if (!env.sentDateTime) continue;

      const sentAt = new Date(env.sentDateTime).getTime();
      const hoursWaiting = (now - sentAt) / (1000 * 60 * 60);

      if (hoursWaiting > thresholdHours) {
        // Find the pending recipient
        const signers = env.recipients?.signers || [];
        const pendingSigner = signers.find(
          (s) => s.status === 'sent' || s.status === 'delivered'
        );

        breaches.push({
          envelopeId: env.envelopeId,
          emailSubject: env.emailSubject || 'Untitled',
          recipientName: pendingSigner?.name || 'Unknown',
          recipientEmail: pendingSigner?.email || '',
          status: env.status,
          hoursWaiting: Math.round(hoursWaiting * 10) / 10,
          sentAt: env.sentDateTime,
        });
      }
    }

    return breaches.sort((a, b) => b.hoursWaiting - a.hoursWaiting);
  }

  // ── Helpers ──

  private extractAllSigners(envelopes: DocuSignEnvelope[]): DocuSignRecipient[] {
    return envelopes.flatMap((e) => e.recipients?.signers || []);
  }

  private minutesBetween(start: string, end: string): number {
    const ms = new Date(end).getTime() - new Date(start).getTime();
    return Math.round(ms / 60000);
  }

  private average(values: number[]): number | null {
    if (values.length === 0) return null;
    const sum = values.reduce((a, b) => a + b, 0);
    return Math.round((sum / values.length) * 10) / 10;
  }

  private median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
      ? sorted[mid]
      : Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
  }

  private toDateKey(isoDateString: string): string {
    return isoDateString.substring(0, 10); // YYYY-MM-DD
  }
}
