import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, Incident, IncidentComment, IncidentCommentPayload,
  IncidentActivityLog, IncidentAlerts } from "../types.ts";

/**
 * Client for the Incidents API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Incidents
 */
export class Incidents {
  /**
   * Creates a new Incidents client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}

  /** API METHODS */

  /**
   * Retrieves a list of incidents (downtime events) from your UptimeRobot account. You can filter by
   * monitor, date range, or search by monitor name. Results are paginated using cursor-based pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.cursor - Pagination cursor for next page
   * @param filter.monitor_id - Filter by specific monitor ID
   * @param filter.monitor_name - Search incidents by monitor name (partial match)
   * @param filter.started_after - Filter incidents that started after this date (ISO 8601 format)
   * @param filter.started_before - Filter incidents that started before this date (ISO 8601 format)
   * 
   * @returns {Promise<Incident[] | URFullResponse<Incident>>} Returns `Incident[]` by default, or `URFullResponse<Incident>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * @throws {Error} When monitor_id is negative
   * @throws {Error} When date format is invalid
   * @throws {Error} When started_after is greater than started_before
   * 
   * @example
   * ```typescript
   * // Get all incidents
   * const incidents = await service.incidents.list();
   * 
   * // Filter by monitor and date range
   * const recentIncidents = await service.incidents.list({
   *   monitor_id: 12345,
   *   started_after: '2023-10-01T00:00:00Z',
   *   started_before: '2023-10-31T23:59:59Z'
   * });
   * 
   * // Paginate through results
   * const page1 = await service.incidents.list();
   * const page2 = await service.incidents.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.incidents.list({ monitor_name: 'cool-monitor' }, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/incidents} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async list(filter?: { cursor?: number; monitor_id?: number; monitor_name?: string; started_after?: string; started_before?: string; }, returnFullResponse?: false): Promise<Incident[]>;
  public async list(filter: { cursor?: number; monitor_id?: number; monitor_name?: string; started_after?: string; started_before?: string; }, returnFullResponse: true): Promise<URFullResponse<Incident>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: {
      cursor?: number;
      monitor_id?: number;
      monitor_name?: string;
      started_after?: string;
      started_before?: string;
    },
    returnFullResponse: boolean = false
  ): Promise<Incident[] | URFullResponse<Incident>> {
    // Validate and prepare payload
    const payload: Record<string, any> = { ...filter };

    if (filter) {
      // Cursor
      if (filter?.cursor !== undefined) {
        if (filter.cursor < 0) {
          throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
        }
        payload.cursor = String(filter.cursor); // API wants string
      }

      // Monitor ID
      if (filter.monitor_id !== undefined && filter.monitor_id < 0) {
        throw new Error(`Invalid monitor_id: ${filter.monitor_id}. IDs cannot be negative.`)
      }

      // Dates
      const { started_after, started_before } = filter;
      let startTs: number | null = null;
      let endTs: number | null = null;

      if (started_after) {
        startTs = Date.parse(started_after);
        if (isNaN(startTs)) {
          throw new Error(`Invalid 'started_after' date format: "${started_after}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
        }
      }

      if (started_before) {
        endTs = Date.parse(started_before);
        if (isNaN(endTs)) {
          throw new Error(`Invalid 'started_before' date format: "${started_before}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
        }
      }

      if (startTs && endTs && startTs > endTs) {
        throw new Error(`Invalid date range: 'started_after' date (${started_after}) cannot be after 'started_before' date (${started_before}).`);
      }
    }

    // Request
    return this.client.getRequest<Incident[] | URFullResponse<Incident>>(
      'incidents',
      payload,
      returnFullResponse
    );
  }

  /**
   * Fetches complete information about an individual incident by ID, including start/end times, duration,
   * affected monitor, status changes, and resolution details.
   * 
   * @param id - Incident ID (number or string)
   * 
   * @returns Promise that resolves to the Incident object
   * 
   * @throws {Error} When incident ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get incident details
   * const incident = await service.incidents.get(12345);
   * console.log(`Incident lasted ${incident.duration} seconds`);
   * console.log(`Status: ${incident.status}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/incidents/-id-} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async get(id: idField): Promise<Incident> {
    return this.client.getRequest<Incident>(`incidents/${id}`);
  }

  /**
   * Fetches all comments posted on an incident, useful for tracking incident communication and updates.
   * Results are paginated and can be limited.
   * 
   * @param id - Incident ID (string)
   * @param filter - Optional pagination and limit parameters
   * @param filter.cursor - Pagination cursor for next page
   * @param filter.limit - Maximum number of comments to return (minimum 1)
   * 
   * @returns {Promise<IncidentComment[] | URFullResponse<IncidentComment>>} Returns `IncidentComment[]` by default, or `URFullResponse<IncidentComment>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * @throws {Error} When limit is less than 1
   * 
   * @example
   * ```typescript
   * // Get all comments for an incident
   * const comments = await service.incidents.listComments('incident_123');
   * 
   * // Get limited number of comments
   * const recentComments = await service.incidents.listComments('incident_123', {
   *   limit: 10
   * });
   * 
   * // Paginate through results
   * const page1 = await service.incidents.listComments('incident_123');
   * const page2 = await service.incidents.listComments('incident_123', { cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.incidents.listComments('incident_123', { limit: 50 }, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/incidents/-id-/comments} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async listComments(id: string, filter?: { cursor?: number, limit?: number }, returnFullResponse?: false): Promise<IncidentComment[]>;
  public async listComments(id: string, filter: { cursor?: number, limit?: number }, returnFullResponse: true): Promise<URFullResponse<IncidentComment>>;
  public async listComments( // ↑ Overloads, ↓ Implementation
    id: string,
    filter?: { cursor?: number, limit?: number },
    returnFullResponse: boolean = false
  ): Promise<IncidentComment[] | URFullResponse<IncidentComment>> {
    // Validate and prepare payload
    const payload: Record<string, any> = { ...filter };

    if (filter) {
      // Cursor
      if (filter?.cursor !== undefined) {
        if (filter.cursor < 0)
          throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
        payload.cursor = String(filter.cursor); // API wants string
      }

      // Limit
      if (filter?.limit !== undefined && filter.limit < 1)
        throw new Error(`Invalid limit: ${filter.limit}. Limit must be 1 or greater.`);
    }

    // Request
    return this.client.getRequest<IncidentComment[] | URFullResponse<IncidentComment>>(
      `incidents/${id}/comments`,
      payload,
      returnFullResponse
    );
  }

  /**
   * Adds a comment to an existing incident for documentation or communication purposes. Comments help
   * track incident resolution progress and team communication.
   * 
   * @param id - Incident ID (number or string)
   * @param payload - Comment data (see IncidentCommentPayload interface)
   * 
   * @returns Promise that resolves to true when comment is created successfully
   * 
   * @throws {Error} When incident ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Add a comment to an incident
   * const success = await service.incidents.createComment(12345, {
   *   content: 'Investigating the root cause of this outage',
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/incidents/-id-/comments} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async createComment(id: idField, payload: IncidentCommentPayload): Promise<boolean> {
    // Validate
    this.validateIncidentCommentPayload(payload);
  
    // Request
    await this.client.postRequest<any>(`/incidents/${id}/comments`, payload);
    return true;
  }

  /**
   * Fetches a chronological log of all activities and status changes related to an incident, including
   * when it started, escalated, was acknowledged, and resolved.
   * 
   * @param id - Incident ID (number or string)
   * 
   * @returns Promise that resolves to the IncidentActivityLog object
   * 
   * @throws {Error} When incident ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get incident activity log
   * const activityLog = await service.incidents.activityLog(12345);
   * activityLog.activities.forEach(activity => {
   *   console.log(`${activity.timestamp}: ${activity.action}`);
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/incidents/-id-/activity-log} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async activityLog(id: idField): Promise<IncidentActivityLog> {
    return this.client.getRequest<IncidentActivityLog>(`incidents/${id}/activity-log`);
  }

  /**
   * Fetches information about all alerts (email, SMS, webhook, etc.) that were sent during an incident,
   * including delivery status and timestamps.
   * 
   * @param id - Incident ID (number or string)
   * 
   * @returns Promise that resolves to the IncidentAlerts object
   * 
   * @throws {Error} When incident ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get incident alert history
   * const alerts = await service.incidents.sentAlerts(12345);
   * console.log(`${alerts.totalSent} alerts sent during incident`);
   * alerts.sentAlerts.forEach(alert => {
   *   console.log(`${alert.type}: ${alert.status} at ${alert.sentAt}`);
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/incidents/-id-/alerts} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async sentAlerts(id: idField): Promise<IncidentAlerts> {
    return this.client.getRequest<IncidentAlerts>(`incidents/${id}/alerts`);
  }

  /**
   * Removes a specific comment from an incident. This action cannot be undone. Only the comment author or
   * account administrators can delete comments.
   * 
   * @param id - Incident ID (number or string)
   * @param commentId - Comment ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When incident or comment ID is not found
   * @throws {Error} When user lacks permission to delete the comment
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a comment
   * const success = await service.incidents.deleteComment(12345, 67890);
   * if (success) {
   *   console.log('Comment deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/incidents/-id-/comments/-commentId-} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async deleteComment(id: idField, commentId: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`/incidents/${id}/comments/${commentId}`);
    return true;
  }

  /**
   * Modifies the content of an existing incident comment. Only the comment author or account administrators
   * can update comments. Changes are logged with timestamps.
   * 
   * @param id - Incident ID (number or string)
   * @param commentId - Comment ID (number or string)
   * @param payload - Updated comment data (partial IncidentCommentPayload object)
   * 
   * @returns Promise that resolves to the updated IncidentComment object
   * 
   * @throws {Error} When incident or comment ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When user lacks permission to update the comment
   * 
   * @example
   * ```typescript
   * // Update a comment message
   * const updatedComment = await service.incidents.updateComment(12345, 67890, {
   *   content: 'Updated: Root cause identified as database connection timeout',
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/incidents/-id-/comments/-commentId-} Official API Documentation
   * @since 1.0.0
   * @category Incidents
   */
  public async updateComment(
    id: idField,
    commentId: idField,
    payload: IncidentCommentPayload
  ): Promise<IncidentComment> {
    // Validate
    this.validateIncidentCommentPayload(payload, true);

    // Request
    return this.client.patchRequest<IncidentComment>(`incidents/${id}/comments/${commentId}`, payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the incident comment payload
   * 
   * @param payload - The incident comment payload to validate.
   * @param updating - Whether the incident comment is being updated.
   * 
   * @throws {Error} When the incident comment payload is invalid.
   */
  private validateIncidentCommentPayload(payload: IncidentCommentPayload, updating: boolean = false): void {
    if (!payload.content) throw new Error('content is required');
    if (payload.content.length > 10000) throw new Error('content max length is 10000');
  }
}