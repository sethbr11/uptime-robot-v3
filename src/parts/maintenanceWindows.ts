import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, MaintenanceWindow, MaintenanceWindowPayload } from "../types.ts";
import { enforceFormat } from "../utils.ts";

/**
 * Client for the Maintenance Windows API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Maintenance Windows
 */
export class MaintenanceWindows {
  /**
   * Creates a new MaintenanceWindows client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}

  /** API METHODS */

  /**
   * Retrieves a list of maintenance windows from your UptimeRobot account. Maintenance windows allow you to
   * schedule periods when monitors should not send alerts during planned downtime. Results are paginated using
   * cursor-based pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.cursor - Pagination cursor for next page
   * 
   * @returns {Promise<MaintenanceWindow[] | URFullResponse<MaintenanceWindow>>} Returns `MaintenanceWindow[]` by default, or `URFullResponse<MaintenanceWindow>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * 
   * @example
   * ```typescript
   * // Get all maintenance windows
   * const windows = await service.maintenanceWindows.list();
   * 
   * // Paginate through results
   * const page1 = await service.maintenanceWindows.list();
   * const page2 = await service.maintenanceWindows.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.maintenanceWindows.list({}, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/maintenance-windows} Official API Documentation
   * @since 1.0.0
   * @category Maintenance Windows
   */
  public async list(filter?: { cursor?: number }, returnFullResponse?: false): Promise<MaintenanceWindow[]>;
  public async list(filter: { cursor?: number }, returnFullResponse: true): Promise<URFullResponse<MaintenanceWindow>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: { cursor?: number },
    returnFullResponse: boolean = false
  ): Promise<MaintenanceWindow[] | URFullResponse<MaintenanceWindow>> {
    // Validate input
    if (filter?.cursor !== undefined && filter.cursor < 0)
      throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);

    // Request
    return this.client.getRequest<MaintenanceWindow[] | URFullResponse<MaintenanceWindow>>(
      'maintenance-windows',
      filter,
      returnFullResponse
    );
  }

  /**
   * Creates a new maintenance window in your UptimeRobot account. During the scheduled maintenance period,
   * affected monitors will not send alert notifications, preventing false alarms during planned downtime.
   * 
   * @param payload - Maintenance window configuration object (see MaintenanceWindowPayload interface for all options)
   * 
   * @returns Promise that resolves to the created MaintenanceWindow object with assigned ID
   * 
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When conditional requirements are not met (e.g., invalid date range)
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a maintenance window for server updates
   * const maintenanceWindow = await service.maintenanceWindows.create({
   *   friendlyName: 'Server Updates',
   *   description: 'Monthly server patching and updates',
   *   startDateTime: '2023-11-15T02:00:00Z',
   *   duration: 7200, // 2 hours in seconds
   *   monitorIds: ['monitor1', 'monitor2']
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/maintenance-windows} Official API Documentation
   * @since 1.0.0
   * @category Maintenance Windows
   */
  public async create(payload: MaintenanceWindowPayload): Promise<MaintenanceWindow> {
    // Validate Input
    this.validateMaintenanceWindowPayload(payload);

    // Request
    return this.client.postRequest<MaintenanceWindow>('maintenance-windows', payload);
  }

  /**
   * Fetches complete information about an individual maintenance window by ID, including schedule, affected
   * monitors, status, and configuration details.
   * 
   * @param id - Maintenance window ID (number or string)
   * 
   * @returns Promise that resolves to the MaintenanceWindow object
   * 
   * @throws {Error} When maintenance window ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get maintenance window details
   * const window = await service.maintenanceWindows.get(12345);
   * console.log(`Window "${window.friendlyName}" affects ${window.monitorIds.length} monitors`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/maintenance-windows/-id-} Official API Documentation
   * @since 1.0.0
   * @category Maintenance Windows
   */
  public async get(id: idField): Promise<MaintenanceWindow> {
    return this.client.getRequest<MaintenanceWindow>(`maintenance-windows/${id}`);
  }

  /**
   * Removes a maintenance window completely from your UptimeRobot account. This action cannot be undone. If
   * the maintenance window is currently active, it will be cancelled immediately.
   * 
   * @param id - Maintenance window ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When maintenance window ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a maintenance window
   * const success = await service.maintenanceWindows.delete((12345);
   * if (success) {
   *   console.log('Maintenance window deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/maintenance-windows/-id-} Official API Documentation
   * @since 1.0.0
   * @category Maintenance Windows
   */
  public async delete(id: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`maintenance-windows/${id}`);
    return true;
  }

  /**
   * Modifies the settings of an existing maintenance window. Only provided fields will be updated; omitted
   * fields retain their current values. Changes take effect according to the new schedule.
   * 
   * @param id - Maintenance window ID (number or string)
   * @param payload - Maintenance window configuration updates (partial MaintenanceWindowPayload object)
   * 
   * @returns Promise that resolves to the updated MaintenanceWindow object
   * 
   * @throws {Error} When maintenance window ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When conditional requirements are not met
   * 
   * @example
   * ```typescript
   * // Update maintenance window duration and description
   * const updatedWindow = await service.maintenanceWindows.update((12345, {
   *   duration: 10800, // Extend to 3 hours
   *   description: 'Extended maintenance for database migration'
   * });
   * 
   * // Add more monitors to existing window
   * const expandedWindow = await service.maintenanceWindows.update((12345, {
   *   monitorIds: ['monitor1', 'monitor2', 'monitor3', 'monitor4']
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/maintenance-windows/-id-} Official API Documentation
   * @since 1.0.0
   * @category Maintenance Windows
   */
  public async update(id: idField, payload: MaintenanceWindowPayload): Promise<MaintenanceWindow> {
    // Validate Input
    this.validateMaintenanceWindowPayload(payload, true);

    // Request
    return this.client.patchRequest<MaintenanceWindow>(`maintenance-windows/${id}`, payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the maintenance window payload
   * 
   * @param payload - The maintenance window payload to validate.
   * @param updating - Whether the maintenance window is being updated.
   * 
   * @throws {Error} When the maintenance window payload is invalid.
   */
  private validateMaintenanceWindowPayload(payload: MaintenanceWindowPayload, updating: boolean = false): void {
    const VALID_INTERVALS = ['once', 'daily', 'weekly', 'monthly'];
    const dateRegex = /^(19|20)\d\d-(0[1-9]|1[0-2])-([0-2][0-9]|3[01])$/;
    const timeRegex = /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/;

    // Fix array fields if needed
    if ('days' in payload) enforceFormat(payload.days, 'array[int]');
    if ('monitorIds' in payload) enforceFormat(payload.monitorIds, 'array[int]');

    // Check required fields if not updating
    if (!updating) {
      if (!payload.name || typeof payload.name !== 'string') throw new Error('name is required');
      if (!payload.interval) throw new Error('interval is required');
      if (typeof payload.autoAddMonitors !== 'boolean') throw new Error('autoAddMonitors must be a boolean');
      if (!payload.date) throw new Error('date is required');
      if (!payload.time) throw new Error('time is required');
      if (typeof payload.duration !== 'number') throw new Error('duration must be a number');
      if (
        (payload.interval === 'weekly' || payload.interval === 'monthly') &&
        (!payload.days || !Array.isArray(payload.days) || payload.days.length === 0)
      ) {
        throw new Error(`You must supply 'days' for weekly or monthly maintenance windows`);
      }
    }

    // Check for appropriate values
    if (payload.name && payload.name.length > 255) throw new Error('name cannot exceed 255 characters');
    if (payload.interval && !VALID_INTERVALS.includes(payload.interval))
      throw new Error(`Invalid interval: "${payload.interval}". Allowed: ${VALID_INTERVALS.join(", ")}`);
    if (payload.date && !dateRegex.test(payload.date))
      throw new Error(`Date must be in YYYY-MM-DD format and year 19xx or 20xx. Got "${payload.date}"`);
    if (payload.time && !timeRegex.test(payload.time))
      throw new Error(`Time must be in HH:mm:ss format. Got "${payload.time}"`);
    if (typeof payload.duration === 'number' && payload.duration < 1) throw new Error('duration must be at least 1 minute');
    if (payload.interval && payload.interval === 'weekly') {
      if (payload.days && !payload.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))
        throw new Error('For weekly intervals, "days" must be integers from 0 (Sunday) to 6 (Saturday).');
    }
    if (payload.interval && payload.interval === 'monthly') {
      if (payload.days && !payload.days.every((d) => Number.isInteger(d) && ((d >= 1 && d <= 31) || d === -1)))
        throw new Error('For monthly intervals, "days" must be 1-31 or -1 (last day of the month).');
    }
    if (payload.monitorIds && !Array.isArray(payload.monitorIds))
      throw new Error('monitorIds must be an array of numbers');
  }
}