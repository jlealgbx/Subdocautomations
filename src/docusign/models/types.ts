/**
 * DocuSign Analytics - Type Definitions
 *
 * Core types for envelope lifecycle tracking, recipient behavior,
 * and dashboard metrics computation.
 */

// ── Envelope Status (DocuSign lifecycle) ──
export type EnvelopeStatus =
  | 'created'
  | 'sent'
  | 'delivered'
  | 'completed'
  | 'declined'
  | 'voided'
  | 'deleted'
  | 'timedOut'
  | 'authoritativeCopy'
  | 'transferCompleted'
  | 'template'
  | 'correct';

export type RecipientStatus =
  | 'created'
  | 'sent'
  | 'delivered'
  | 'signed'
  | 'completed'
  | 'declined'
  | 'autoresponded';

// ── Raw DocuSign API shapes ──
export interface DocuSignEnvelope {
  envelopeId: string;
  status: EnvelopeStatus;
  emailSubject: string;
  sentDateTime?: string;
  deliveredDateTime?: string;
  completedDateTime?: string;
  declinedDateTime?: string;
  voidedDateTime?: string;
  createdDateTime: string;
  lastModifiedDateTime: string;
  statusChangedDateTime: string;
  emailBlurb?: string;
  sender: {
    userName: string;
    email: string;
  };
  recipients?: {
    signers?: DocuSignRecipient[];
    carbonCopies?: DocuSignRecipient[];
  };
  customFields?: {
    textCustomFields?: Array<{
      name: string;
      value: string;
      fieldId: string;
    }>;
  };
}

export interface DocuSignRecipient {
  recipientId: string;
  recipientIdGuid: string;
  name: string;
  email: string;
  status: RecipientStatus;
  signedDateTime?: string;
  deliveredDateTime?: string;
  sentDateTime?: string;
  declinedDateTime?: string;
  declinedReason?: string;
  routingOrder: string;
  roleName?: string;
}

export interface DocuSignAuditEvent {
  eventFields: Array<{
    name: string;
    value: string;
  }>;
}

// ── Computed Analytics Models ──
export interface EnvelopeMetrics {
  total: number;
  byStatus: Record<EnvelopeStatus, number>;
  completionRate: number;
  declineRate: number;
  voidRate: number;
  avgTimeToComplete: number | null;  // minutes
  avgTimeToSign: number | null;      // minutes from delivered to signed
  avgTimeToOpen: number | null;      // minutes from sent to delivered
  medianTimeToComplete: number | null;
}

export interface TimeSeriesPoint {
  date: string;  // ISO date string YYYY-MM-DD
  sent: number;
  completed: number;
  declined: number;
  voided: number;
}

export interface RecipientMetrics {
  totalRecipients: number;
  signedCount: number;
  pendingCount: number;
  declinedCount: number;
  avgTimeToSign: number | null;   // minutes
  fastestSign: number | null;
  slowestSign: number | null;
  declineReasons: Array<{ reason: string; count: number }>;
}

export interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
}

export interface DashboardSummary {
  envelopeMetrics: EnvelopeMetrics;
  recipientMetrics: RecipientMetrics;
  funnel: FunnelStage[];
  timeSeries: TimeSeriesPoint[];
  recentActivity: RecentActivityItem[];
  slaBreaches: SLABreach[];
}

export interface RecentActivityItem {
  envelopeId: string;
  emailSubject: string;
  recipientName: string;
  recipientEmail: string;
  action: string;
  timestamp: string;
}

export interface SLABreach {
  envelopeId: string;
  emailSubject: string;
  recipientName: string;
  recipientEmail: string;
  status: string;
  hoursWaiting: number;
  sentAt: string;
}

// ── Connect Webhook Payload ──
export interface DocuSignConnectPayload {
  event: string;
  apiVersion: string;
  uri: string;
  retryCount: number;
  configurationId: number;
  generatedDateTime: string;
  data: {
    accountId: string;
    userId: string;
    envelopeId: string;
    envelopeSummary: DocuSignEnvelope;
  };
}

// ── Query Parameters ──
export interface EnvelopeQueryParams {
  fromDate?: string;
  toDate?: string;
  status?: EnvelopeStatus;
  searchText?: string;
  count?: number;
  startPosition?: number;
  order?: 'asc' | 'desc';
  orderBy?: 'created' | 'sent' | 'completed' | 'status_changed' | 'last_modified';
}

export interface AnalyticsDateRange {
  from: Date;
  to: Date;
  label?: string; // "Last 7 days", "Last 30 days", etc.
}
