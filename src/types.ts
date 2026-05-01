/**
 * uptime-types.ts
 * 
 * Types are separated out into the sections of the UptimeRobot API (https://uptimerobot.com/api/v3/#overview)
 * that they address. From there, helper types (types/interfaces only used by other types in
 * the file, but are exported for the sake of typedoc to include in documentation) and main types (types/interfaces
 * actively used in other parts of the app) are defined and separated.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Types
 */

/**
 * Shorthand type for identifying UptimeRobot ID fields that can be strings or numbers.
 * @internal
 */
export type idField = string | number;

/**
 * UTC calendar windows for UptimeRobot v3 `GET /monitors/{id}/stats/uptime` (`from` / `to` in ISO 8601).
 *
 * Used with `service.tools.buildUtcCalendarDayRanges` and `Monitors.getUptimeStatistics`.
 *
 * @see https://uptimerobot.com/api/v3/#get-/monitors/-id-/stats/uptime
 */
export type UtcDayRange = {
  /** `YYYY-MM-DD` (UTC) */
  date: string;
  from: string;
  to: string;
};

/** 
 * Config object for initializing the UptimeRobot service client. Contains credentials and connection
 * details used to authenticate requests against the UptimeRobot API. This is the primary input required
 * to create a service instance.
 * 
 * @property apiKey - API key used to authenticate with UptimeRobot API.
 * 
 * @see {@link https://uptimerobot.com/api/v3/#auth} Official API Documentation
*/
export type ConfigLogger = (message: string, level: 'warn' | 'error') => void;

export interface Config {
  apiKey: string;
  /**
   * Optional diagnostic logging (e.g. failed API calls). If omitted, the client does not log.
   */
  logger?: ConfigLogger;
}

/**
 * Defines the full response from UptimeRobot.
 * 
 * @param T - UptimeRobot response object type (e.g. {@link Monitor}, {@link PSP}, {@link MaintenanceWindow})
 * 
 * @property nextLink - Cursor value for the next page of results.
 * @property data - Array of objects carried by the response.
*/
export interface URFullResponse<T> {
  nextLink: string;
  data: T[];
}

//////////////////////////////////////////////////////
//                   MONITOR TYPES                  //
//////////////////////////////////////////////////////

// HELPER TYPES
/** @internal */
export type LogType = 'DOWNTIME' | 'SLOW_RESPONSE';
/** @internal */
export interface UptimeStatisticLog {
  type: LogType;
  datetime: string | number;
  duration?: number;
}

// MAIN TYPES
export interface Monitor {
  id: number | string;
  friendlyName: string;
  url?: string;
  status?: any;
  interval?: number;
  type?: any;
  tags?: UserTag[];
}

export interface AggUptimeStats {
  overallUptime: number;
  totalIncidents: number;
  totalTimeWithoutIncidents: number;
  affectedMonitors: number;
  logs?: UptimeStatisticLog[];
}

export interface MonitorUptimeStats {
  uptime: number;
  total_downtime_seconds: number;
  incident_count: number;
  from: string;
  to: string;
}

export interface MonitorResponseStats {
  summary: {
    min?: number;
    max?: number;
    avg?: number;
  }
  data_points: number;
  from: string;         // ISO 8601
  to: string;           // ISO 8601
  time_series?: Array<{
    timestamp: string;  // ISO 8601
    value: number;
  }>;
}

/**
 * Response from GET /monitors/{id}/stats/response-time/all — response time stats per region plus an `all` aggregate.
 *
 * @see https://uptimerobot.com/api/v3/#get-/monitors/-id-/stats/response-time/all
 */
export interface MonitorResponseStatsByRegion {
  na: MonitorResponseStats | null;
  eu: MonitorResponseStats | null;
  as: MonitorResponseStats | null;
  oc: MonitorResponseStats | null;
  all: MonitorResponseStats | null;
  from: string;
  to: string;
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/monitors

// HELPER TYPES
/** @internal */
export type MonitorType = 'HTTP' | 'KEYWORD' | 'PING' | 'PORT' | 'HEARTBEAT' | 'DNS' | 'API';
/** @internal */
export type KeywordType = 'ALERT_EXISTS' | 'ALERT_NOT_EXISTS';
/** @internal */
export type HTTPMethod = 'HEAD' | 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS';
/** @internal */
export type AuthType = 'NONE' | 'HTTP_BASIC' | 'DIGEST' | 'BEARER';
/** @internal */
export type PostValueType = 'KEY_VALUE' | 'RAW_JSON';
/** @internal */
export type RegionalData = 'na' | 'eu' | 'as' | 'oc';
/** `region` query on GET /monitors/{id}/stats/response-time (values: na, eu, as, oc, all). */
export type ResponseTimeRegionFilter = RegionalData | 'all';

/**
 * Regional probe configuration for bulk monitor updates (API JSON keys `REGION`, `THRESHOLD`, `MANUAL_SELECTED`).
 *
 * @see https://uptimerobot.com/api/v3/#post-/monitors/bulk/update
 */
export interface BulkRegionalDataConfig {
  REGION: RegionalData[];
  THRESHOLD?: Partial<Record<RegionalData, number>>;
  MANUAL_SELECTED?: boolean;
}

/** Body for POST /monitors/bulk/update. */
export interface BulkMonitorUpdatePayload {
  groupId: idField;
  interval?: number;
  timeout?: number;
  gracePeriod?: number;
  checkSSLErrors?: boolean;
  domainExpirationReminder?: boolean;
  sslExpirationReminder?: boolean;
  responseTimeThreshold?: number;
  regionalData?: BulkRegionalDataConfig;
  customFields?: Record<string, string>;
}

export interface BulkMonitorOperationResult {
  monitorId: number;
  monitorName?: string;
  status: 'success' | 'error';
  error?: string;
  code?: string;
}

/** Response from bulk pause / start / update (HTTP 201). */
export interface BulkOperationResponse {
  results: BulkMonitorOperationResult[];
  totalSuccess: number;
  totalError: number;
}

/** @internal */
export type DNSRecord = 'CNAME' | 'MX' | 'NS' | 'A' | 'AAAA' | 'TXT' | 'SRV' | 'PTR' | 'SOA' | 'SPF' | 'DNSKEY' | 'DS' | 'NSEC' | 'NSEC3';

// MAIN TYPES
export interface DnsMonitorConfig {
  dnsRecords: Array<{
    type: DNSRecord;
    value: string;
  }>;
}

export interface ApiMonitorConfig {
  apiAssertions: Array<{
    source: 'STATUS_CODE' | 'JSON_BODY' | 'RESPONSE_TIME' | 'HEADER';
    comparison: 'EQUALS' | 'NOT_EQUALS' | 'CONTAINS' | 'NOT_CONTAINS' | 'GREATER_THAN' | 'LESS_THAN';
    target?: string;
    value: string;
  }>;
}

export interface MonitorPayload {
  friendlyName?: string;    // REQUIRED ON CREATE, Max 250
  url?: string;             // Max 10000, required for all but HEARTBEAT
  type?: MonitorType;       // REQUIRED ON CREATE
  port?: number;            // Max 65535, required for PORT

  keywordType?: KeywordType;  // Required for KEYWORD
  keywordCaseType?: 0 | 1;    // Required for KEYWORD
  keywordValue?: string;      // Max 500, required for KEYWORD

  interval?: number;        // REQUIRED ON CREATE, Min 30
  timeout?: number;         // Min 0, max 60 (HTTP, KEYWORD, PORT only)
  gracePeriod?: number;     // Min 0, max 86400 (HEARTBEAT only)

  httpUsername?: string;        // Max 255
  httpPassword?: string;        // Max 255
  httpMethodType?: HTTPMethod;  // Required for HTTP and KEYWORD
  authType?: AuthType;          // HTTP and KEYWORD only

  postValueData?: string;   // N/A for HTTP
  postValueType?: PostValueType;

  assignedAlertContacts?: Array<{
    alertContactId: number;
    threshold: number;
    recurrence: number;
  }>;

  customHttpHeaders?: Record<string, string>;
  successHttpResponseCodes?: string[];
  checkSSLErrors?: boolean;
  tagNames?: string[];
  maintenanceWindowsIds?: number[];

  domainExpirationReminder?: boolean;
  sslExpirationReminder?: boolean;
  followRedirections?: boolean;
  responseTimeThreshold?: number; // Min 0, max 60000

  regionalData?: RegionalData;
  config?: DnsMonitorConfig | ApiMonitorConfig;
  groupId?: number; // Min 0
}


//////////////////////////////////////////////////////
//                     PSP TYPES                    //
//////////////////////////////////////////////////////

export interface PSP {
  id: number | string;
  friendlyName: string;
  monitorIds?: number[];
  status?: any;
  urlKey?: string;
  customDomain?: string;
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/psps

// HELPER TYPES
/** @internal */
export type SortType = 'FriendlyNameAsc' | 'FriendlyNameDesc' | 'StatusUpDownPaused' | 'StatusDownUpPaused';

/** @internal */
export interface PSPCustomSettings {
  font?: {
    family?: string;
  };
  page?: {
    layout?: string;
    theme?: 'light' | 'dark';
    density?: 'normal' | 'compact';
  };
  colors?: {
    main?: string;
    text?: string;
    link?: string;
  };
  features?: {
    showBars?: boolean;
    showUptimePercentage?: boolean;
    enableFloatingStatus?: boolean;
    showOverallUptime?: boolean;
    showOutageUpdates?: boolean;
    showOutageDetails?: boolean;
    enableDetailsPage?: boolean;
    showMonitorURL?: boolean;
    hidePausedMonitors?: boolean;
  };
}

// MAIN TYPES
export interface PSPPayload {
  monitorIds?: number[];
  autoAddMonitors?: boolean;
  friendlyName?: string;        // REQUIRED ON CREATE

  logo?: string;                // JPG, JPEG, PNG path; 150 KB max; 20-400px W x 10-200px H
  icon?: string;                // JPG, JPEG, PNG path; 150 KB max; 20-400px W x 10-200px H

  password?: string;            // Max 255
  customDomain?: string;        // Max 255

  hideUrlLinks?: boolean;
  noIndex?: boolean;

  gaCode?: string;              // Pattern: /G-[A-Z0-9]{10}/. Only applicable for customDomain

  sort?: SortType;
  status?: 'ENABLED' | 'PAUSED';
  subscription?: boolean;
  shareAnalyticsConsent?: boolean;
  homepageLink?: string;        // Max 255
  
  showCookieBar?: boolean;
  useSmallCookieConsentModal?: boolean;
  tagIds?: number[];

  customSettings?: PSPCustomSettings;
}


//////////////////////////////////////////////////////
//             MAINTENANCE WINDOW TYPES             //
//////////////////////////////////////////////////////

// HELPER TYPES
/** @internal */
export type MaintenanceInterval = 'once' | 'daily' | 'weekly' | 'monthly';
/** @internal */
export type MaintenanceStatus = 'active' | 'paused';

// MAIN TYPES
export interface MaintenanceWindow {
  id: number;
  userId: number;
  name: string;
  interval: MaintenanceInterval;
  date: string | null;
  time: string;
  duration: number;
  autoAddMonitors: boolean;
  days: number[];
  status: MaintenanceStatus;
  created: string | number;
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/maintenance-windows
export interface MaintenanceWindowPayload {
  name?: string;                   // Max 255
  autoAddMonitors?: boolean;
  interval?: MaintenanceInterval;
  date?: string;                   // Format: YYYY-MM-DD
  time?: string;                   // Pattern: /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/
  duration?: number;               // Min 1
  days?: number[];                 // ONLY NEEDED FOR WEEKLY/MONTHLY; 0-6 (0 is Sunday), or list day of month (1-31), -1 for last day of month
  monitorIds?: number[];
}


//////////////////////////////////////////////////////
//                     USER TYPES                   //
//////////////////////////////////////////////////////

export interface User {
  id?: number | string;
  email: string;
  fullName: string;
  monitorsCount?: number;
  monitorsLimit?: number;
  smsCredits?: number;
  activeSubscription?: {
    plan: string;
    monitorLimit: number;
    expirationDate?: string;
    status?: string;
  }
}

export interface AlertContact {
  id: number | string,
  friendlyName?: string;
  name?: string;
  type: string;
  value: string;
  customValue?: string;
  status?: string;
}

export interface UserAlertsResponse {
  user: { // Not the same as the User type/interface
    id: number;
    name: string;
  };
  alertContacts: AlertContact[];
}


//////////////////////////////////////////////////////
//                 INTEGRATION TYPES                //
//////////////////////////////////////////////////////

// HELPER TYPES
/** @internal */
export type NotifcationLevel = 'UpAndDown' | 'Down' | 'Up' | 'None';

// MAIN TYPES
export interface Integration {
  id: number;
  friendlyName: string | null;
  enableNotificationsFor: NotifcationLevel;
  type: any;
  status: any;
  sslExpirationReminder: boolean;
  value: string | null;
  customValue: string | null;
  customValue2: string | null;
  customValue3: string | null;
  customValue4: string | null;
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/integrations

// HELPER TYPES
/** @internal */
export type PagerDutyLocation = 'us' | 'eu';
/** @internal */
export type PushoverPriority = 'Lowest' | 'Low' | 'Normal' | 'High' | 'Emergency';

/** @internal */
export interface BaseIntegrationData {
  friendlyName?: string; // Max 60
  enableNotificationsFor?: NotifcationLevel;
  sslExpirationReminder?: boolean;
}

// Specific integration data interfaces
/** @internal */
export interface SlackData extends BaseIntegrationData {
  webhookURL?: string;     // Max 1500 chars
  customValue?: string;    // Max 5000 chars
}

/** @internal */
export interface TelegramData extends BaseIntegrationData {} // Only has base fields

/** @internal */
export interface MSTeamsData extends BaseIntegrationData {
  webhookURL?: string;     // Max 1500 chars
}

/** @internal */
export interface WebhookData extends BaseIntegrationData {
  urlToNotify?: string;    // Max 1500 chars
  sendAsQueryString?: boolean;
  postValue?: string;
  sendAsJSON?: boolean;
  sendAsPostParameters?: boolean;
}

/** @internal */
export interface ZapierData extends BaseIntegrationData {
  hookURL?: string;        // Max 1500 chars
}

/** @internal */
export interface PagerDutyData extends BaseIntegrationData {
  integrationKey?: string; // Min 32 chars
  location?: PagerDutyLocation;
  autoResolve?: boolean;
}

/** @internal */
export interface GoogleChatData extends BaseIntegrationData {
  roomURL?: string;        // Max 1500 chars
  customMessage?: string;  // Max 5000 chars
}

/** @internal */
export interface DiscordData extends BaseIntegrationData {
  webhookURL?: string;     // Max 1500 chars
  customValue?: string;    // Max 5000 chars
}

/** @internal */
export interface SplunkData extends BaseIntegrationData {
  urlToNotify?: string;    // Max 1500 chars
}

/** @internal */
export interface PushBulletData extends BaseIntegrationData {
  accessToken?: string;    // Max 1500 chars
}

/** @internal */
export interface PushoverData extends BaseIntegrationData {
  userKey?: string;        // Max 1500 chars
  priority?: PushoverPriority;
}

/** @internal */
export interface MattermostData extends BaseIntegrationData {
  webhookURL?: string;     // Max 1500 chars
  customValue?: string;    // Max 5000 chars
}

// MAIN TYPES
export type IntegrationType =
  | 'Slack' | 'Telegram' | 'MSTeams' | 'Webhook' | 'Zapier'
  | 'Pagerduty' | 'GoogleChat' | 'Discord' | 'Splunk'
  | 'PushBullet' | 'Pushover' | 'Mattermost';

export type IntegrationPayload = 
  | { type?: 'Slack'; data?: SlackData }
  | { type?: 'Telegram'; data?: TelegramData }
  | { type?: 'MSTeams'; data?: MSTeamsData }
  | { type?: 'Webhook'; data?: WebhookData }
  | { type?: 'Zapier'; data?: ZapierData }
  | { type?: 'Pagerduty'; data?: PagerDutyData }
  | { type?: 'GoogleChat'; data?: GoogleChatData }
  | { type?: 'Discord'; data?: DiscordData }
  | { type?: 'Splunk'; data?: SplunkData }
  | { type?: 'PushBullet'; data?: PushBulletData }
  | { type?: 'Pushover'; data?: PushoverData }
  | { type?: 'Mattermost'; data?: MattermostData };


//////////////////////////////////////////////////////
//                  INCIDENT TYPES                  //
//////////////////////////////////////////////////////

// HELPER TYPES
/** @internal */
export type NotificationAlertStatus = 'NOT_DELIVERED' | 'SUCCESS';

/** @internal */
export interface RemoteNode {
  id: number;
  status: boolean;
  IP: string;
  IPv6: string | null;
  city: string;
  country: string;
  privateIP: string | null;
}

/** @internal */
export interface StatusUpdateActivity {
  type: 'STATUS_UPDATE';
  date: string | number; // ISO string or timestamp
  incidentStatus?: string;
  alertLogType?: string;
  cause?: number;
  reason?: string;
  remoteNode?: RemoteNode;
  responseTime?: number;
}
/** @internal */
export interface CommentActivity {
  type: 'COMMENT';
  date: string | number;
  commentId: number;
  commentFullName?: string;
  commentEmail?: string;
}
/** @internal */
export interface NotificationActitiy {
  type: 'NOTIFICATION',
  date: string | number;
  sentToFullName?: string;
  sentToValue?: string;
  notificationType?: string;
  notificationStatus?: NotificationAlertStatus;
}
/** @internal */
export type IncidentActivity = StatusUpdateActivity | CommentActivity | NotificationActitiy;

/** @internal */
export interface IncidentAlert {
  timestamp: string;
  recipientName: string;
  recipientValue: string;
  channelType: string;
  status: NotificationAlertStatus;
}

// MAIN TYPES
export interface Incident {
  id: string;
  status?: any;
  type?: string; // Included in full list of incidents only (FLO), but not when getting by id (ID)
  cause?: number;
  reason?: string;
  monitor?: Monitor; // FLO
  commentsCount?: number;
  duration?: number;
  startedAt?: string;
  resolvedAt?: string;
  includeInReports?: boolean; // FLO
  rootCause?: { // ID
    url?: string;
    requestHeaders?: Record<string, string> | string;
    responseHeaders?: Record<string, string> | string;
    httpResponseCode?: number;
    responseDownloadUrl?: string;
  }
}

export interface IncidentComment {
  id: number;
  comment: string;
  created: string;
  user: {
    id: number;
    fullName: string;
  }
}

export interface IncidentActivityLog {
  nextLink: string | null;
  data: IncidentActivity[];
}

export interface IncidentAlerts {
  data: IncidentAlert[];
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/incidents/-id-/comments
export interface IncidentCommentPayload {
  content: string;
}


//////////////////////////////////////////////////////
//                MONITOR GROUP TYPES               //
//////////////////////////////////////////////////////

export interface MonitorGroup {
  id: number;     // Min 0
  name: string;   // 1 to 255 chars
  createdAt: string;
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/monitor-groups
export interface MonitorGroupPayload {
  name?: string;          // Max 255
  monitorIds?: number[];  // Min 1
  groupIds?: number[]     // Min 0
}


//////////////////////////////////////////////////////
//              PSP ANNOUNCEMENT TYPES              //
//////////////////////////////////////////////////////

// HELPER TYPES
/** @internal */
export type AnnouncementStatus = 'Offline' | 'Pending' | 'Published' | 'Archived';
/** @internal */
export type AnnouncementType = 'Info' | 'Maintenance' | 'Issue';
/** @internal */
export type AnnouncementDeliveryStatus = 'CantSend' | 'InQueue' | 'Send';

// MAIN TYPES
export interface PSPAnnouncement {
  id: number;               // Min 0
  pspId: number | null;     // Min 0
  userId: number | null;    // Min 0
  title: string | null;     // Max 255
  content: string | null;   // Max 2000
  status: AnnouncementStatus;
  type: AnnouncementType;
  deliveryStatus: AnnouncementDeliveryStatus;
  startDate: string;
  endDate: string;
  creationDate: string;
  submitDate: string;
  sentCount: number | null; // Min 0
}

/** PAYLOAD TYPES */
// https://uptimerobot.com/api/v3/#post-/psps/-pspId-/announcements
export interface PSPAnnouncementPayload {
  title?: string;     // Max 255
  content?: string;   // Max 2000
  status?: AnnouncementStatus;
  type?: AnnouncementType;
  startDate?: string; // ISO 8601 format
  endDate?: string | null;    // ISO 8601 format
}

//////////////////////////////////////////////////////
//                  USER TAG TYPES                  //
//////////////////////////////////////////////////////

export interface UserTag {
  id: number | string;
  name?: string;
}
