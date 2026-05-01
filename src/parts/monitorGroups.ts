import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, MonitorGroup, MonitorGroupPayload } from "../types.ts";
import { enforceFormat, validateGroupId } from "../utils.ts";

/**
 * Client for the Monitor Groups API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Monitor Groups
 */
export class MonitorGroups {
  /**
   * Creates a new MonitorGroups client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}

  /** API METHODS */

  /**
   * Retrieves a list of monitor groups from your UptimeRobot account. Monitor groups help organize
   * monitors into logical collections for easier management and reporting. Results are paginated using
   * cursor-based pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.cursor - Pagination cursor for next page
   * 
   * @returns {Promise<MonitorGroup[] | URFullResponse<MonitorGroup>>} Returns `MonitorGroup[]` by default, or `URFullResponse<MonitorGroup>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * 
   * @example
   * ```typescript
   * // Get all monitor groups
   * const groups = await service.monitorGroups.list();
   * 
   * // Paginate through results
   * const page1 = await service.monitorGroups.list();
   * const page2 = await service.monitorGroups.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.monitorGroups.list({}, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/monitor-groups} Official API Documentation
   * @since 1.0.0
   * @category Monitor Groups
   */
  public async list(filter?: { cursor?: number }, returnFullResponse?: false): Promise<MonitorGroup[]>;
  public async list(filter: { cursor?: number }, returnFullResponse: true): Promise<URFullResponse<MonitorGroup>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: { cursor?: number },
    returnFullResponse: boolean = false
  ): Promise<MonitorGroup[] | URFullResponse<MonitorGroup>> {
    // Validate input
    if (filter?.cursor !== undefined && filter.cursor < 0) {
      throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
    }

    // Request
    return this.client.getRequest<MonitorGroup[] | URFullResponse<MonitorGroup>>(
      'monitor-groups',
      filter,
      returnFullResponse
    );
  }

  /**
   * Creates a new monitor group in your UptimeRobot account for organizing monitors into logical
   * collections. Groups can be used for filtering, reporting, and managing monitors collectively.
   * 
   * @param payload - Monitor group configuration object (see MonitorGroupPayload interface for all options)
   * 
   * @returns Promise that resolves to the created MonitorGroup object with assigned ID
   * 
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a new monitor group
   * const group = await service.monitorGroups.create({
   *   name: 'Production APIs',
   *   description: 'Critical production API endpoints'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/monitor-groups} Official API Documentation
   * @since 1.0.0
   * @category Monitor Groups
   */
  public async create(payload: MonitorGroupPayload): Promise<MonitorGroup> {
    // Validate payload
    this.validateMonitorGroupPayload(payload);

    // Request
    return this.client.postRequest<MonitorGroup>('monitor-groups', payload);
  }

  /**
   * Fetches complete information about an individual monitor group by ID, including name, description,
   * associated monitors, and group statistics.
   * 
   * @param id - Monitor group ID (number or string)
   * 
   * @returns Promise that resolves to the MonitorGroup object
   * 
   * @throws {Error} When monitor group ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get monitor group details
   * const group = await service.monitorGroups.get(12345);
   * console.log(`Group "${group.name}" contains ${group.monitorCount} monitors`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/monitor-groups/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitor Groups
   */
  public async get(id: idField): Promise<MonitorGroup> {
    validateGroupId(id);
    return this.client.getRequest<MonitorGroup>(`monitor-groups/${id}`);
  }

  /**
   * Removes a monitor group completely from your UptimeRobot account. This action cannot be undone.
   * Monitors in the group will not be deleted, but will be removed from the group.
   * 
   * @param id - Monitor group ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When monitor group ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a monitor group
   * const success = await service.monitorGroups.delete((12345);
   * if (success) {
   *   console.log('Monitor group deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/monitor-groups/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitor Groups
   */
  public async delete(id: idField): Promise<boolean> {
    validateGroupId(id);
    await this.client.deleteRequest<any>(`monitor-groups/${id}`);
    return true;
  }

  /**
   * Modifies the settings of an existing monitor group. Note: This endpoint only updates the name of
   * the monitor group. Other properties cannot be changed after creation.
   * 
   * @param id - Monitor group ID (number or string)
   * @param payload - Monitor group configuration updates (partial MonitorGroupPayload object)
   * 
   * @returns Promise that resolves to the updated MonitorGroup object
   * 
   * @throws {Error} When monitor group ID is not found
   * @throws {Error} When payload validation fails
   * 
   * @example
   * ```typescript
   * // Update monitor group name
   * const updatedGroup = await service.monitorGroups.update((12345, {
   *   name: 'Updated Production APIs'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/monitor-groups/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitor Groups
   */
  public async update(id: idField, payload: MonitorGroupPayload): Promise<MonitorGroup> {
    // THIS REQUEST ONLY UPDATES THE NAME OF THE MONITOR
    validateGroupId(id);
    // Validate Input
    this.validateMonitorGroupPayload(payload, true);

    // Request
    return this.client.patchRequest<MonitorGroup>(`monitor-groups/${id}`, payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the monitor group payload
   * 
   * @param payload - The monitor group payload to validate.
   * @param updating - Whether the monitor group is being updated.
   * 
   * @throws {Error} When the monitor group payload is invalid.
   */
  private validateMonitorGroupPayload(payload: MonitorGroupPayload, updating: boolean = false): void {
    if (!updating) {
      if (!payload.name) throw new Error('name is required');
    }

    // Fix array fields if needed
    const monitorIds = ('monitorIds' in payload) ? enforceFormat(payload.monitorIds, 'array[int]') : [];
    const groupIds = payload.groupIds !== undefined ? enforceFormat(payload.groupIds, 'array[int]') : [];

    // Check for appropriate values
    if (payload.name && payload.name.length > 255) throw new Error('name max length is 255');

    for (const monitorId of monitorIds) if (monitorId < 1) throw new Error('monitorIds must be at least 1');
    for (const groupId of groupIds) validateGroupId(groupId);
  }
}