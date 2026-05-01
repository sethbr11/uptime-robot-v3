import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, Integration, IntegrationPayload, IntegrationType } from "../types.ts";
import { validateUrl, validateString } from "../utils.ts";

/**
 * Client for the Integrations API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Integrations
 */
export class Integrations {
  /**
   * Creates a new Integrations client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}

  /** API METHODS */

  /**
   * Retrieves a list of third-party integrations (Slack, Discord, PagerDuty, etc.) configured in your
   * UptimeRobot account. Results are paginated using cursor-based pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.cursor - Pagination cursor for next page
   * 
   * @returns Promise that resolves to an array of Integration objects
   * 
   * @throws {Error} When cursor is negative
   * 
   * @example
   * ```typescript
   * // Get all integrations
   * const integrations = await service.integrations.list();
   * 
   * // Paginate through results
   * const page1 = await service.integrations.list();
   * const page2 = await service.integrations.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.integrations.list({}, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/integrations} Official API Documentation
   * @since 1.0.0
   * @category Integrations
   */
  public async list(filter?: { cursor?: number }, returnFullResponse?: false): Promise<Integration[]>;
  public async list(filter: { cursor?: number }, returnFullResponse: true): Promise<URFullResponse<Integration>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: { cursor?: number },
    returnFullResponse: boolean = false
  ): Promise<Integration[] | URFullResponse<Integration>> {
    // Validate input
    if (filter?.cursor !== undefined && filter.cursor < 0) {
      throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
    }

    // Request
    return this.client.getRequest<Integration[] | URFullResponse<Integration>>(
      'integrations',
      filter,
      returnFullResponse
    );
  }

  /**
   * Creates a new third-party integration in your UptimeRobot account. Supports various integration types
   * including Slack, Discord, PagerDuty, webhooks, and more. The integration will be active immediately
   * after creation.
   * 
   * @param payload - Integration configuration object (see IntegrationPayload interface for all options)
   * 
   * @returns Promise that resolves to the created Integration object with assigned ID
   * 
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When conditional requirements are not met (e.g., invalid webhook URL format)
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a Slack integration
   * const slackIntegration = await service.integrations.create({
   *   name: 'Team Alerts',
   *   type: 'slack',
   *   url: 'https://hooks.slack.com/services/...',
   *   isActive: true
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/integrations} Official API Documentation
   * @since 1.0.0
   * @category Integrations
   */
  public async create(payload: IntegrationPayload): Promise<Integration> {
    // Validate payload
    this.validateIntegrationPayload(payload);

    // Request
    return this.client.postRequest<Integration>('integrations', payload);
  }
  
  /**
   * Fetches complete configuration and status information for an individual integration by ID. Returns all
   * integration properties including type, URL, credentials, and current status.
   * 
   * @param id - Integration ID (number or string)
   * 
   * @returns Promise that resolves to the Integration object
   * 
   * @throws {Error} When integration ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get integration details
   * const integration = await service.integrations.get(12345);
   * console.log(`Integration "${integration.name}" is ${integration.isActive ? 'active' : 'inactive'}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/integrations/-id-} Official API Documentation
   * @since 1.0.0
   * @category Integrations
   */
  public async get(id: idField): Promise<Integration> {
    return this.client.getRequest<Integration>(`integrations/${id}`);
  }

  /**
   * Removes an integration completely from your UptimeRobot account. This action cannot be undone. Any
   * monitors using this integration will no longer send notifications through it.
   * 
   * @param id - Integration ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When integration ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete an integration
   * const success = await service.integrations.delete((12345);
   * if (success) {
   *   console.log('Integration deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/integrations/-id-} Official API Documentation
   * @since 1.0.0
   * @category Integrations
   */
  public async delete(id: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`integrations/${id}`);
    return true;
  }

  /**
   * Modifies the settings of an existing integration. Only provided fields will be updated; omitted fields
   * retain their current values. Changes take effect immediately for future notifications.
   * 
   * @param id - Integration ID (number or string)
   * @param payload - Integration configuration updates (partial IntegrationPayload object)
   * 
   * @returns Promise that resolves to the updated Integration object
   * 
   * @throws {Error} When integration ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When conditional requirements are not met
   * 
   * @example
   * ```typescript
   * // Update integration name and status
   * const updatedIntegration = await service.integrations.update((12345, {
   *   name: 'Updated Team Alerts',
   *   isActive: false
   * });
   * 
   * // Update webhook URL
   * const webhookUpdate = await service.integrations.update((12345, {
   *   url: 'https://new-webhook-url.com/endpoint'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/integrations/-id-} Official API Documentation
   * @since 1.0.0
   * @category Integrations
   */
  public async update(id: idField, payload: IntegrationPayload): Promise<Integration> {
    // Validate Input
    this.validateIntegrationPayload(payload, true);

    // Request
    return this.client.patchRequest<Integration>(`integrations/${id}`, payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the integration payload
   * 
   * @param payload - The integration payload to validate.
   * @param updating - Whether the integration is being updated.
   * 
   * @throws {Error} When the integration payload is invalid.
   */
  private validateIntegrationPayload(payload: IntegrationPayload, updating: boolean = false): void {
    const validNotificationLevels = ['UpAndDown', 'Down', 'Up', 'None'];
    
    // Check required fields if not updating
    if (!updating) {
      if (!payload.type) throw new Error('type is required');
      if (!payload.data) throw new Error('data is required');
    }

    if (!payload.data) return; // No data, so don't do checks
    const { type, data } = payload as { type: IntegrationType; data: any };

    // Validate common fields if present
    if (data.friendlyName && data.friendlyName.length > 60) throw new Error('friendlyName cannot exceed 60 characters');
    if (data.enableNotificationsFor && !validNotificationLevels.includes(data.enableNotificationsFor))
      throw new Error(`Invalid enableNotificationsFor. Allowed: ${validNotificationLevels.join(', ')}`);

    if (!type) return; // For updates without type change

    // Type-specific validation
    switch (type) {
      case 'Slack':
        validateUrl(data.webhookURL, 'webhookURL', 1500, !updating);
        validateString(data.customValue, 'customValue', 5000, !updating);
        break;

      case 'Telegram': // Only common fields
        break;

      case 'MSTeams':
        validateUrl(data.webhookURL, 'webhookURL', 1500, !updating);
        break;

      case 'Webhook':
        validateUrl(data.urlToNotify, 'urlToNotify', 1500, !updating);
        validateString(data.postValue, 'postValue', undefined, !updating);
        break;

      case 'Zapier':
        validateUrl(data.hookURL, 'hookURL', 1500, !updating);
        break;

      case 'Pagerduty':
        validateString(data.integrationKey, 'integrationKey', 1500, !updating, 32);
        if (data.location && !['us', 'eu'].includes(data.location)) throw new Error('Invalid PagerDuty location. Allowed: us, eu');
        break;

      case 'GoogleChat':
        validateUrl(data.roomURL, 'roomURL', 1500, !updating);
        validateString(data.customMessage, 'customMessage', 5000, !updating);
        break;

      case 'Discord':
        validateUrl(data.webhookURL, 'webhookURL', 1500, !updating);
        validateString(data.customValue, 'customValue', 5000, !updating);
        break;

      case 'Splunk':
        validateUrl(data.urlToNotify, 'urlToNotify', 1500, !updating);
        break;

      case 'PushBullet':
        validateString(data.accessToken, 'accessToken', 1500, !updating);
        break;

      case 'Pushover':
        validateString(data.userKey, 'userKey', 1500, !updating);
        const validPriorities = ['Lowest', 'Low', 'Normal', 'High', 'Emergency'];
        if (data.priority && !validPriorities.includes(data.priority))
          throw new Error(`Invalid priority. Allowed: ${validPriorities.join(', ')}`);
        break;

      case 'Mattermost':
        validateUrl(data.webhookURL, 'webhookURL', 1500, !updating);
        validateString(data.customValue, 'customValue', 5000, !updating);
        break;

      default:
        throw new Error(`Unknown integration type: ${type}`);
    }
  }
}