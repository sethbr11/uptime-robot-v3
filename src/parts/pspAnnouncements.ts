import type { RequestClient } from "../requests.ts";
import type { PSPs } from "./psps.ts";
import type { idField, URFullResponse, PSPAnnouncement, PSPAnnouncementPayload } from "../types.ts";

/**
 * Client for the PSP Announcements API (`psps/{pspId}/announcements/...`).
 *
 * Use via {@link PSPs.announcements}.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category PSP Announcements
 */
export class PSPAnnouncements {
  /**
   * Creates a new PSPAnnouncements client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}
  
  /** API METHODS */

  /**
   * Retrieves a list of announcements posted on a public status page. You can filter by status
   * (offline, pending, published, archived) and paginate through results.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param filter - Optional filtering and pagination parameters
   * @param filter.status - Filter by announcement status ('OFFLINE', 'PENDING', 'PUBLISHED', 'ARCHIVED')
   * @param filter.cursor - Pagination cursor for next page
   * 
   * @returns {Promise<PSPAnnouncement[] | URFullResponse<PSPAnnouncement>>} Returns `PSPAnnouncement[]` by default, or `URFullResponse<PSPAnnouncement>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When status is not a valid option
   * @throws {Error} When cursor is negative
   * @throws {Error} When PSP ID is not found
   * 
   * @example
   * ```typescript
   * // Get all announcements for a status page
   * const announcements = await service.psps.announcements.list(12345);
   * 
   * // Filter by published announcements only
   * const published = await service.psps.announcements.list(12345, {
   *   status: 'PUBLISHED'
   * });
   * 
   * // Paginate through results
   * const page1 = await service.psps.announcements.list(12345);
   * const page2 = await service.psps.announcements.list(12345, { cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.psps.announcements.list(12345, { status: 'PUBLISHED' }, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/psps/-pspId-/announcements} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async list(pspId: idField, filter?: { status?: string, cursor?: number}, returnFullResponse?: false): Promise<PSPAnnouncement[]>;
  public async list(pspId: idField, filter: { status?: string, cursor?: number}, returnFullResponse: true): Promise<URFullResponse<PSPAnnouncement>>;
  public async list( // ↑ Overloads, ↓ Implementation
    pspId: idField,
    filter?: { status?: string, cursor?: number},
    returnFullResponse: boolean = false
  ): Promise<PSPAnnouncement[] | URFullResponse<PSPAnnouncement>> {
    // Validate
    if (filter) {
      // Status
      const VALID_STATUS = ['OFFLINE', 'PENDING', 'PUBLISHED', 'ARCHIVED'];
      if (filter.status !== undefined && !VALID_STATUS.includes(filter.status)) {
        throw new Error(`Invalid status: "${filter.status}". Allowed values are: ${VALID_STATUS.join(', ')}`);
      }

      // Cursor
      if (filter?.cursor !== undefined && filter.cursor < 0) {
        throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
      }
    }

    // Request
    return this.client.getRequest<PSPAnnouncement[] | URFullResponse<PSPAnnouncement>>(
      `psps/${pspId}/announcements`,
      filter,
      returnFullResponse
    );
  }

  /**
   * Creates a new announcement that will be displayed on the specified public status page. Announcements
   * can be used to communicate maintenance windows, incidents, or general updates to users.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param payload - Announcement configuration object (see PSPAnnouncementPayload interface for all options)
   * 
   * @returns Promise that resolves to the created PSPAnnouncement object with assigned ID
   * 
   * @throws {Error} When PSP ID is not found
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a maintenance announcement
   * const announcement = await service.psps.announcements.create(12345, {
   *   title: 'Scheduled Maintenance',
   *   message: 'We will be performing scheduled maintenance on Sunday at 2 AM UTC.',
   *   status: 'PUBLISHED',
   *   isPinned: true,
   *   scheduledFor: '2023-11-05T02:00:00Z'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/psps/-pspId-/announcements} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async create(
    pspId: idField,
    payload: PSPAnnouncementPayload
  ): Promise<PSPAnnouncement> {
    // Validate payload
    this.validatePSPAnnouncementPayload(payload);

    // Request
    return this.client.postRequest<PSPAnnouncement>(`psps/${pspId}/announcements`, payload);
  }

  /**
   * Fetches complete information about an individual announcement by ID, including title, message, status,
   * publish dates, and visibility settings.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param id - Announcement ID (number or string)
   * 
   * @returns Promise that resolves to the PSPAnnouncement object
   * 
   * @throws {Error} When PSP or announcement ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get announcement details
   * const announcement = await service.psps.announcements.get(12345, 67890);
   * console.log(`Announcement "${announcement.title}" is ${announcement.status}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/psps/-pspId-/announcements/-id-} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async get(pspId: idField, id: idField): Promise<PSPAnnouncement> {
    return this.client.getRequest<PSPAnnouncement>(`psps/${pspId}/announcements/${id}`);
  }

  /**
   * Modifies the settings of an existing announcement. Only provided fields will be updated; omitted
   * fields retain their current values. Changes take effect immediately on the status page.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param id - Announcement ID (number or string)
   * @param payload - Announcement configuration updates (partial PSPAnnouncementPayload object)
   * 
   * @returns Promise that resolves to the updated PSPAnnouncement object
   * 
   * @throws {Error} When PSP or announcement ID is not found
   * @throws {Error} When payload validation fails
   * 
   * @example
   * ```typescript
   * // Update announcement status and message
   * const updatedAnnouncement = await service.psps.announcements.update(12345, 67890, {
   *   message: 'Maintenance completed successfully. All services are now operational.',
   *   status: 'ARCHIVED'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#patch-/psps/-pspId-/announcements/-id-} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async update(
    pspId: idField,
    id: idField,
    payload: PSPAnnouncementPayload
  ): Promise<PSPAnnouncement> {
    // Validate Input
    this.validatePSPAnnouncementPayload(payload, true);

    // Request
    return this.client.patchRequest<PSPAnnouncement>(`psps/${pspId}/announcements/${id}`, payload);
  }

  /**
   * Pins a specific announcement to make it appear prominently at the top of the status page. Pinned
   * announcements remain visible above other content to ensure important messages are seen first.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param id - Announcement ID (number or string)
   * 
   * @returns Promise that resolves to true when pinning is successful
   * 
   * @throws {Error} When PSP or announcement ID is not found
   * @throws {Error} When announcement is already pinned
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Pin an important announcement
   * const success = await service.psps.announcements.pin(12345, 67890);
   * if (success) {
   *   console.log('Announcement pinned successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/psps/-pspId-/announcements/-id-/pin} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async pin(pspId: idField, id: idField): Promise<boolean> {
    await this.client.postRequest<any>(`psps/${pspId}/announcements/${id}/pin`);
    return true;
  }

  /**
   * Removes the pinned status from an announcement, allowing it to appear in normal chronological order
   * with other announcements instead of being prominently displayed at the top.
   * 
   * @param pspId - Public status page ID (number or string)
   * @param id - Announcement ID (number or string)
   * 
   * @returns Promise that resolves to true when unpinning is successful
   * 
   * @throws {Error} When PSP or announcement ID is not found
   * @throws {Error} When announcement is not currently pinned
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Unpin an announcement
   * const success = await service.psps.announcements.unpin(12345, 67890);
   * if (success) {
   *   console.log('Announcement unpinned successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/psps/-pspId-/announcements/-id-/unpin} Official API Documentation
   * @since 1.0.0
   * @category PSP Announcements
   */
  public async unpin(pspId: idField, id: idField): Promise<boolean> {
    await this.client.postRequest<any>(`psps/${pspId}/announcements/${id}/unpin`);
    return true;
  }

  /** HELPER METHODS */

  /**
   * Validates the PSP announcement payload
   * 
   * @param payload - The PSP announcement payload to validate.
   * @param updating - Whether the PSP announcement is being updated.
   * 
   * @throws {Error} When the PSP announcement payload is invalid.
   */
  private validatePSPAnnouncementPayload(payload: PSPAnnouncementPayload, updating: boolean = false): void {
    // Check for appropriate values
    if (payload.title && payload.title.length > 255) throw new Error('title max length is 255');
    if (payload.content && payload.content.length > 2000) throw new Error('content max length is 2000');
    if (payload.status !== undefined) {
      const VALID_STATUS = ['Offline', 'Pending', 'Published', 'Archived'];
      if (!VALID_STATUS.includes(payload.status))
        throw new Error(`Invalid status: "${payload.status}". Allowed values are: ${VALID_STATUS.join(', ')}`);
    }
    if (payload.type !== undefined) {
      const VALID_TYPES = ['Info', 'Maintenance', 'Issue'];
      if (!VALID_TYPES.includes(payload.type))
        throw new Error(`Invalid type: "${payload.type}". Allowed values are: ${VALID_TYPES.join(', ')}`);
    }
    if (payload.startDate !== undefined) {
      const startTimeStamp = Date.parse(payload.startDate);
      if (isNaN(startTimeStamp))
        throw new Error(`Invalid startDate format: "${payload.startDate}". Expected ISO 8601 format (e.g. 2024-01-01T10:00:00Z)`);
    }
    if (payload.endDate !== undefined && payload.endDate !== null) {
      const endTimeStamp = Date.parse(payload.endDate);
      if (isNaN(endTimeStamp))
        throw new Error(`Invalid endDate format: "${payload.endDate}". Expected ISO 8601 format (e.g. 2024-01-01T10:00:00Z)`);
    }

    // Make sure start date is before end date
    if (payload.startDate && payload.endDate && payload.endDate !== null) {
      const startTimestamp = Date.parse(payload.startDate);
      const endTimestamp = Date.parse(payload.endDate);
      
      if (startTimestamp > endTimestamp) {
        throw new Error(`startDate cannot be after endDate. Start: ${payload.startDate}, End: ${payload.endDate}`);
      }
    }
  }
}