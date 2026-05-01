import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, ApiMonitorConfig, DnsMonitorConfig, MonitorPayload,
  Monitor, AggUptimeStats, MonitorUptimeStats, MonitorResponseStats, MonitorResponseStatsByRegion,
  ResponseTimeRegionFilter } from "../types.ts";
import { validateGroupId } from "../utils.ts";
import { MonitorsBulk } from "./monitorsBulk.ts";

/**
 * Client for the Monitors API.
 *
 * Bulk operations on a monitor group are on {@link Monitors#bulk `service.monitors.bulk`}.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Monitors
 */
export class Monitors {
  readonly bulk: MonitorsBulk;

  /**
   * Creates a new Monitors client.
   * 
   * @param client - The request client to use.
   */
  constructor(private readonly client: RequestClient) {
    this.bulk = new MonitorsBulk(client);
  }

  /** API METHODS */

  /**
   * Retrieves a list of monitors from your UptimeRobot account. You can optionally filter by status, group,
   * or search by name/URL. Results are paginated using cursor-based pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.limit - Number of monitors to return (1-50, default: 50)
   * @param filter.groupId - Filter by monitor group ID
   * @param filter.status - Filter by status ('UP', 'DOWN', 'PAUSED', etc.)
   * @param filter.name - Search monitors by friendly name (partial match)
   * @param filter.url - Search monitors by URL (partial match)  
   * @param filter.tags - Filter by tag names (comma-separated)
   * @param filter.cursor - Pagination cursor for next page
   * @param returnFullResponse - If `true`, returns the full API response object (including pagination metadata). If `false` or omitted, returns just the array of Monitors.
   * 
   * @returns {Promise<Monitor[] | URFullResponse<Monitor>>} Returns `Monitor[]` by default, or `URFullResponse<Monitor>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When limit is less than 1 or cursor is negative
   * 
   * @example
   * ```typescript
   * // Get first 10 monitors
   * const monitors = await service.monitors.list({ limit: 10 });
   * 
   * // Filter by status
   * const downMonitors = await service.monitors.list({ status: 'DOWN' });
   * 
   * // Search by name
   * const apiMonitors = await service.monitors.list({ name: 'API' });
   * 
   * // Paginate through results
   * const page1 = await service.monitors.list({ limit: 10 });
   * const page2 = await service.monitors.list({ limit: 10, cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.monitors.list({ limit: 50 }, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/monitors} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async list(filter?: { limit?: number; groupId?: number; status?: string; name?: string; url?: string; tags?: string; cursor?: number;}, returnFullResponse?: false): Promise<Monitor[]>;
  public async list(filter: {limit?: number; groupId?: number; status?: string; name?: string; url?: string; tags?: string; cursor?: number;}, returnFullResponse: true): Promise<URFullResponse<Monitor>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: {
      limit?: number;
      groupId?: number;
      status?: string;
      name?: string;
      url?: string;
      tags?: string;
      cursor?: number;
    },
    returnFullResponse: boolean = false
  ): Promise<Monitor[] | URFullResponse<Monitor>> {
    // Validate input (save from API requests)
    if (filter?.limit !== undefined && filter.limit < 1) {
      throw new Error(`Invalid limit: ${filter.limit}. Limit must be 1 or greater.`)
    }

    if (filter?.cursor !== undefined && filter.cursor < 0) {
      throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
    }

    if (filter?.groupId !== undefined) {
      validateGroupId(filter.groupId);
    }

    return this.client.getRequest<Monitor[] | URFullResponse<Monitor>>(
      'monitors',
      filter,
      returnFullResponse
    );
  }

  /**
   * Creates a new monitoring endpoint in your UptimeRobot account. The monitor will begin checking immediately
   * after creation. Supports HTTP, KEYWORD, PING, PORT, HEARTBEAT, DNS, and API monitor types.
   * 
   * @param payload - Monitor configuration object (see MonitorPayload interface for all options)
   * 
   * @returns Promise that resolves to the created Monitor object with assigned ID
   * 
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When conditional requirements are not met (e.g., PORT monitor without port number)
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a basic HTTP monitor
   * const httpMonitor = await service.monitors.create({
   *   friendlyName: 'My Website',
   *   url: 'https://example.com',
   *   type: 'HTTP',
   *   interval: 300,
   *   httpMethodType: 'HEAD'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/monitors} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async create(payload: MonitorPayload): Promise<Monitor> {
    // Validate Input
    this.validateMonitorPayload(payload);

    // Request
    return this.client.postRequest<Monitor>('monitors', payload);
  }

  /**
   * Fetches comprehensive uptime statistics for your account within a specified time frame. Supports predefined
   * periods (DAY, WEEK, MONTH, etc.) or custom date ranges. Includes overall uptime percentage and optional
   * detailed logs.
   * 
   * @param timeFrame - Time period for statistics ('DAY', 'WEEK', 'MONTH', 'DAYS_30', 'YEAR', 'ALL', 'CUSTOM')
   * @param filter - Optional parameters for customizing the response
   * @param filter.logLimit - Maximum number of log entries to return
   * @param filter.start - Start timestamp for CUSTOM timeFrame (Unix timestamp)
   * @param filter.end - End timestamp for CUSTOM timeFrame (Unix timestamp)
   * 
   * @returns Promise that resolves to aggregated uptime statistics
   * 
   * @throws {Error} When timeFrame is not a valid option
   * @throws {Error} When using CUSTOM timeFrame without start/end timestamps
   * @throws {Error} When start timestamp is greater than end timestamp
   * @throws {Error} When logLimit is negative
   * 
   * @example
   * ```typescript
   * // Get daily statistics
   * const dailyStats = await service.monitors.getAggregatedUptimeStatistics('DAY');
   * 
   * // Get custom range with limited logs
   * const customStats = await service.monitors.getAggregatedUptimeStatistics('CUSTOM', {
   *   start: 1698400000,
   *   end: 1698486400,
   *   logLimit: 100
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/URMonitors/uptime-stats} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async getAggregatedUptimeStatistics(
    timeFrame: string = 'DAY',
    filter?: { logLimit?: number; start?: number; end?: number }
  ): Promise<AggUptimeStats> {
    // Validate input
    const VALID_TIMEFRAMES = ['DAY', 'WEEK', 'MONTH', 'DAYS_30', 'YEAR', 'ALL', 'CUSTOM'];
    if (!VALID_TIMEFRAMES.includes(timeFrame)) {
      throw new Error(`Invalid timeFrame: "${timeFrame}". Allowed values are: ${VALID_TIMEFRAMES.join(', ')}`);
    }

    const { logLimit, start, end } = filter || {};
    if (timeFrame === 'CUSTOM') {
      if (!start || !end) {
        throw new Error('When using timeFrame="CUSTOM", you must provide "start" and "end" timestamps in the filter.');
      }
    }

    if (start && end && start > end) {
      throw new Error(`Invalid date range: "start" (${start}) cannot be greater than "end" (${end}).`);
    }

    if (logLimit !== undefined && logLimit < 0) {
      throw new Error('logLimit cannot be negative.');
    }

    // Construct payload, request
    const payload = { timeFrame, ...(filter || {}) };
    return this.client.getRequest<AggUptimeStats>('monitors/uptime-stats', payload);
  }

  /**
   * Fetches detailed uptime statistics for an individual monitor within an optional date range. Returns
   * uptime percentage, total checks, and downtime incidents for the specified period.
   * 
   * @param id - Monitor ID (number or string)
   * @param filter - Optional date range parameters
   * @param filter.from - Start date in ISO 8601 format (e.g., '2023-10-27T10:00:00Z')
   * @param filter.to - End date in ISO 8601 format (e.g., '2023-10-28T10:00:00Z')
   * 
   * @returns Promise that resolves to monitor uptime statistics
   * 
   * @throws {Error} When 'from' or 'to' date format is invalid
   * @throws {Error} When 'from' date is after 'to' date
   * 
   * @example
   * ```typescript
   * // Get all-time uptime for monitor
   * const stats = await service.monitors.getUptimeStatistics(12345);
   * 
   * // Get uptime for specific date range
   * const rangeStats = await service.monitors.getUptimeStatistics(12345, {
   *   from: '2023-10-01T00:00:00Z',
   *   to: '2023-10-31T23:59:59Z'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/URMonitors/-id-/stats/uptime} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async getUptimeStatistics(
    id: idField,
    filter?: { from?: string; to?: string }
  ): Promise<MonitorUptimeStats> {
    // Validate filter fields
    if (filter) {
       const { from, to } = filter;
       let fromDate: number | null = null;
       let toDate: number | null = null;

       if (from) {
        fromDate = Date.parse(from);
        if (isNaN(fromDate)) {
          throw new Error(`Invalid 'from' date format: "${from}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
        }
       }

       if (to) {
        toDate = Date.parse(to);
        if (isNaN(toDate)) {
          throw new Error(`Invalid 'to' date format: "${to}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
        }
       }

       if (fromDate && toDate && fromDate > toDate) {
        throw new Error(`Invalid date range: 'from' date (${from}) cannot be after 'to' date (${to}).`);
       }
    }

    // Request
    return this.client.getRequest<MonitorUptimeStats>(`monitors/${id}/stats/uptime`, filter);
  }

  /**
   * Fetches response time metrics for a monitor **by region** (NA, EU, AS, OC) plus an `all` aggregate, for an
   * optional date range. Defaults to the last 24 hours; maximum range is 90 days. Optionally includes time
   * series per region block.
   *
   * @param id - Monitor ID (number or string)
   * @param filter - Optional `from` / `to` (ISO 8601) and `includeTimeSeries`
   *
   * @see {@link https://uptimerobot.com/api/v3/#get-/monitors/-id-/stats/response-time/all} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async getResponseTimeStatisticsByRegion(
    id: idField,
    filter?: { from?: string; to?: string; includeTimeSeries?: boolean },
  ): Promise<MonitorResponseStatsByRegion> {
    this.validateMonitorResponseTimeQuery(filter);

    return this.client.getRequest<MonitorResponseStatsByRegion>(`monitors/${id}/stats/response-time/all`, filter);
  }

  /**
   * Fetches detailed response time metrics for an individual monitor within an optional date range. Returns
   * average, minimum, and maximum response times, with optional time series data for graphing.
   * 
   * @param id - Monitor ID (number or string)
   * @param filter - Optional parameters for customizing the response
   * @param filter.from - Start date in ISO 8601 format (e.g., '2023-10-27T10:00:00Z')
   * @param filter.to - End date in ISO 8601 format (e.g., '2023-10-28T10:00:00Z')
   * @param filter.includeTimeSeries - Whether to include detailed time series data
   * @param filter.region - Optional region code (`na`, `eu`, `as`, `oc`) or `all` per API; omit for default aggregation
   * 
   * @returns Promise that resolves to monitor response time statistics
   * 
   * @throws {Error} When 'from' or 'to' date format is invalid, range is invalid, span exceeds 90 days, or `region` is not allowed
   * 
   * @example
   * ```typescript
   * // Get basic response time stats
   * const stats = await service.monitors.getResponseTimeStatistics(12345);
   * 
   * // Get detailed stats with time series for charting
   * const detailedStats = await service.monitors.getResponseTimeStatistics(12345, {
   *   from: '2023-10-01T00:00:00Z',
   *   to: '2023-10-31T23:59:59Z',
   *   includeTimeSeries: true
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/monitors/-id-/stats/response-time} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async getResponseTimeStatistics(
    id: idField,
    filter?: { from?: string; to?: string; includeTimeSeries?: boolean; region?: ResponseTimeRegionFilter },
  ): Promise<MonitorResponseStats> {
    this.validateMonitorResponseTimeQuery(filter);

    return this.client.getRequest<MonitorResponseStats>(`monitors/${id}/stats/response-time`, filter);
  }

  /**
   * Fetches complete configuration and current status information for an individual monitor by ID. Returns
   * all monitor properties including type, URL, intervals, and current status.
   * 
   * @param id - Monitor ID (number or string)
   * 
   * @returns Promise that resolves to the Monitor object
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get monitor details
   * const monitor = await service.monitors.get(12345);
   * console.log(`Monitor "${monitor.friendlyName}" is ${monitor.status}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/URMonitors/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async get(id: idField): Promise<Monitor> {
    return this.client.getRequest<Monitor>(`monitors/${id}`);
  }

  /**
   * Removes a monitor completely from your UptimeRobot account. This action cannot be undone. All historical
   * data and statistics for the monitor will be lost.
   * 
   * @param id - Monitor ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a monitor
   * const success = await service.monitors.delete(12345);
   * if (success) {
   *   console.log('Monitor deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/monitors/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async delete(id: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`monitors/${id}`);
    return true;
  }

  /**
   * Modifies the settings of an existing monitor. Only provided fields will be updated; omitted fields retain
   * their current values. The monitor continues running with the new configuration immediately.
   * 
   * @param id - Monitor ID (number or string)
   * @param payload - Monitor configuration updates (partial MonitorPayload object)
   * 
   * @returns Promise that resolves to the updated Monitor object
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When conditional requirements are not met
   * 
   * @example
   * ```typescript
   * // Update monitor interval and friendly name
   * const updatedMonitor = await service.monitors.update(12345, {
   *   friendlyName: 'Updated Website Name',
   *   interval: 600
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/monitors/-id-} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async update(id: idField, payload: MonitorPayload): Promise<Monitor> {
    // Validate Input
    this.validateMonitorPayload(payload, true);

    // Request
    return this.client.patchRequest<Monitor>(`monitors/${id}`, payload);
  }

  /**
   * Clears all historical data, statistics, and logs for the specified monitor while keeping the monitor
   * configuration intact. The monitor continues running but starts fresh with no historical data.
   * 
   * @param id - Monitor ID (number or string)
   * 
   * @returns Promise that resolves to true when reset is successful
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Reset monitor statistics
   * const success = await service.monitors.reset(12345);
   * if (success) {
   *   console.log('Monitor statistics reset successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/monitors/-id-/reset} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async reset(id: idField): Promise<boolean> {
    await this.client.postRequest<any>(`monitors/${id}/reset`);
    return true;
  }

  /**
   * Temporarily stops monitoring checks for the specified monitor without deleting it. The monitor can be
   * resumed later using {@link Monitors#start | start()}. Useful for maintenance windows or temporary service shutdowns.
   * 
   * @param id - Monitor ID (number or string)
   * 
   * @returns Promise that resolves to the updated Monitor object with paused status
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When monitor is already paused
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Pause a monitor during maintenance
   * const pausedMonitor = await service.monitors.pause(12345);
   * console.log(`Monitor status: ${pausedMonitor.status}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/monitors/-id-/pause} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async pause(id: idField): Promise<Monitor> {
    return this.client.postRequest<Monitor>(`monitors/${id}/pause`);
  }

  /**
   * Starts monitoring checks for a previously paused monitor. The monitor will immediately begin checking
   * according to its configured interval and settings.
   * 
   * @param id - Monitor ID (number or string)
   * 
   * @returns Promise that resolves to the updated Monitor object with active status
   * 
   * @throws {Error} When monitor ID is not found
   * @throws {Error} When monitor is already running
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Resume a paused monitor
   * const activeMonitor = await service.monitors.start(12345);
   * console.log(`Monitor status: ${activeMonitor.status}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/monitors/-id-/start} Official API Documentation
   * @since 1.0.0
   * @category Monitors
   */
  public async start(id: idField): Promise<Monitor> {
    return this.client.postRequest<Monitor>(`monitors/${id}/start`);
  }

  // ============= ADDITIONAL METHODS =============
  /**
   * Retrieves all monitors from the account by automatically handling cursor-based pagination.
   * 
   * This method repeatedly calls the API until all pages are retrieved.
   * Useful for synchronization tasks where the complete state is required.
   * 
   * @param limit - Page size for each API request when paginating (max 200). Defaults to 50.
   * @returns All monitors across every page.
   *
   * @example
   * ```typescript
   * const allMonitors = await service.monitors.getFullList();
   * console.log(`Fetched ${allMonitors.length} monitors`);
   * ```
   * 
   * @category Monitors
   */
  public async getFullList(limit: number = 50): Promise<Monitor[]> {
    const monitors: Monitor[] = [];
  
    // Set up loop to get all monitors
    let currentCursor: number | undefined = undefined;
    let keepFetching = true;
  
    while (keepFetching) {
      const response: URFullResponse<Monitor> = await this.list({
        limit,
        ...(currentCursor !== undefined ? { cursor: currentCursor } : {}),
      }, true);
      monitors.push(...response.data || []);
  
      if (response.nextLink) {
        try {
          const nextUrl = new URL(response.nextLink);
          const nextCursorVal = nextUrl.searchParams.get('cursor');
  
          if (nextCursorVal) currentCursor = Number(nextCursorVal);
          else keepFetching = false;
        } catch (e) {
          console.error("Failed to parse nextLink:", response.nextLink);
          keepFetching = false;
        }
      } else {
        keepFetching = false;
      }
    }
  
    return monitors;
  }

  /** HELPER METHODS */

  /**
   * Validates the monitor payload
   * 
   * @param payload - The monitor payload to validate.
   * @param updating - Whether the monitor is being updated.
   * 
   * @throws {Error} When the monitor payload is invalid.
   */
  private validateMonitorPayload(payload: MonitorPayload, updating: boolean = false): void {
    // Check required fields if not updating
    if (!updating) {
      if (!payload.friendlyName) throw new Error('friendlyName is required');
      if (!payload.type) throw new Error('type is required');
      if (payload.type !== 'HEARTBEAT' && !payload.url) throw new Error(`url is required for ${payload.type} monitors`);
      if (payload.type === 'PORT' && payload.port === undefined) throw new Error('port is required for PORT monitors');
      if (payload.type === 'KEYWORD') {
        if (!payload.keywordType) throw new Error('keywordType is required for KEYWORD monitors');
        if (!payload.keywordCaseType) throw new Error('keywordCaseType is required for KEYWORD monitors');
        if (!payload.keywordValue) throw new Error('keywordValue is required for KEYWORD monitors');
        if (payload.httpMethodType === undefined) throw new Error('httpMethodType is required for KEYWORD monitors');
      }
      if (payload.type === 'HTTP' && !payload.httpMethodType) throw new Error('httpMethodType is required for HTTP monitors');

      if (payload.type === 'DNS') {
        const dnsConfig = payload.config as DnsMonitorConfig;
        if (!dnsConfig || !Array.isArray(dnsConfig.dnsRecords) || dnsConfig.dnsRecords.length === 0)
          throw new Error('config.dnsRecords is required for DNS monitors.');
      }
      if (payload.type === 'API') {
        const apiConfig = payload.config as ApiMonitorConfig;
        if (!apiConfig || !Array.isArray(apiConfig.apiAssertions) || apiConfig.apiAssertions.length === 0)
          throw new Error('config.apiAssertions is required for API monitors.');
      }
    }

    // Check for appropriate values
    if (payload.friendlyName && payload.friendlyName.length > 250) throw new Error('friendlyName max length is 250');
    if (payload.interval !== undefined && payload.interval < 30) throw new Error('interval must be at least 30 seconds');
    if (payload.url && payload.url.length > 10000) throw new Error('url max length is 10000');
    if (payload.keywordValue && payload.keywordValue.length > 500) throw new Error('keywordValue max length is 500');
    if (payload.httpUsername && payload.httpUsername.length > 255) throw new Error('httpUsername max length is 255');
    if (payload.httpPassword && payload.httpPassword.length > 255) throw new Error('httpPassword max length is 255');

    if (payload.port !== undefined && (payload.port < 0 || payload.port > 65535))
      throw new Error('port must be between 0 and 65535');
    if (payload.gracePeriod !== undefined && (payload.gracePeriod < 0 || payload.gracePeriod > 86400))
      throw new Error('gracePeriod must be between 0 and 86400');
    if (payload.timeout !== undefined && (payload.timeout < 0 || payload.timeout > 60))
      throw new Error('timeout must be between 0 and 60 seconds')
    if (payload.responseTimeThreshold !== undefined && (payload.responseTimeThreshold < 0 || payload.responseTimeThreshold > 60000))
      throw new Error('responseTimeThreshold must be between 0 and 60000 ms');

    if (payload.groupId !== undefined) {
      validateGroupId(payload.groupId);
    }
  }

  /**
   * Shared validation for response-time stats query params per
   * {@link https://uptimerobot.com/api/v3/#get-/monitors/-id-/stats/response-time API docs}
   * (90-day max range when both `from` and `to` are set).
   */
  private validateMonitorResponseTimeQuery(filter?: {
    from?: string;
    to?: string;
    includeTimeSeries?: boolean;
    region?: ResponseTimeRegionFilter;
  }): void {
    const VALID_REGIONS: ResponseTimeRegionFilter[] = ['na', 'eu', 'as', 'oc', 'all'];
    if (filter?.region !== undefined && !VALID_REGIONS.includes(filter.region)) {
      throw new Error(
        `Invalid region: "${filter.region}". Allowed: ${VALID_REGIONS.join(', ')}`,
      );
    }

    if (!filter) return;

    const { from, to } = filter;
    let fromDate: number | null = null;
    let toDate: number | null = null;

    if (from) {
      fromDate = Date.parse(from);
      if (isNaN(fromDate)) {
        throw new Error(`Invalid 'from' date format: "${from}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
      }
    }

    if (to) {
      toDate = Date.parse(to);
      if (isNaN(toDate)) {
        throw new Error(`Invalid 'to' date format: "${to}". Expected ISO 8601 (e.g. 2023-10-27T10:00:00Z).`);
      }
    }

    if (fromDate !== null && toDate !== null && fromDate > toDate) {
      throw new Error(`Invalid date range: 'from' date (${from}) cannot be after 'to' date (${to}).`);
    }

    const MAX_RANGE_MS = 90 * 24 * 60 * 60 * 1000;
    if (fromDate !== null && toDate !== null && toDate - fromDate > MAX_RANGE_MS) {
      throw new Error(`Response time statistics date range cannot exceed 90 days (API limit).`);
    }
  }
}
