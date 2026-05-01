import fs from 'fs';
import type { RequestClient } from "../requests.ts";
import FormData from 'form-data';
import type { idField, URFullResponse, PSP, PSPPayload } from "../types.ts";
import { validateImageFile } from '../utils.ts';
import { PSPAnnouncements } from './pspAnnouncements.ts';

/**
 * Client for the Public Status Pages (PSPs) API.
 *
 * Announcements for a status page are on {@link PSPs#announcements `service.psps.announcements`}.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Public Status Pages
 */
export class PSPs {
  readonly announcements: PSPAnnouncements;

  /**
   * Creates a new PSPs client.
   * 
   * @param client - The request client to use.
   */
  constructor(private readonly client: RequestClient) {
    this.announcements = new PSPAnnouncements(client);
  }

  /** API METHODS */

  /**
   * Retrieves a list of public status pages (PSPs) from your UptimeRobot account. Results are paginated
   * using cursor-based pagination.
   * 
   * @param options - Query string parameters passed to the API
   * @param options.cursor - Pagination cursor for next page
   * 
   * @returns {Promise<PSP[] | URFullResponse<PSP>>} Returns `PSP[]` by default, or `URFullResponse<PSP>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * 
   * @example
   * ```typescript
   * // Get status pages
   * const psps = await service.psps.list();
   * 
   * // Paginate through results
   * const page1 = await service.psps.list();
   * const page2 = await service.psps.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.psps.list({}, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/psps} Official API Documentation
   * @since 1.0.0
   * @category Public Status Pages
   */
  public async list(options?: { cursor?: number }, returnFullResponse?: false): Promise<PSP[]>;
  public async list(options: { cursor?: number }, returnFullResponse: true): Promise<URFullResponse<PSP>>;
  public async list( // ↑ Overloads, ↓ Implementation
    options?: { cursor?: number },
    returnFullResponse: boolean = false
  ): Promise<PSP[] | URFullResponse<PSP>> {
    // Validate input
    if (options?.cursor !== undefined && options.cursor < 0) {
      throw new Error(`Invalid cursor: ${options.cursor}. Cursor cannot be negative.`);
    }

    // Request
    return this.client.getRequest<PSP[] | URFullResponse<PSP>>(
      'psps',
      options,
      returnFullResponse
    );
  }

  /**
   * Creates a new public status page in your UptimeRobot account. The status page will be live immediately
   * after creation.
   * 
   * @param payload - PSP configuration object (see PSPPayload interface for all options)
   * 
   * @returns Promise that resolves to the created PSP object with assigned ID
   * 
   * @throws {Error} When required fields are missing or validation fails
   * @throws {Error} When conditional requirements are not met (e.g., provided image is wrong size)
   * @throws {Error} When API request fails or returns an error response
   * 
   * @example
   * ```typescript
   * // Create a password-protected status page with two monitors
   * const httpMonitor = await service.psps.create({
   *   friendlyName: 'My PSP',
   *   monitorIds: ['id-1', 'id-2'],
   *   logo: './images/logo.png',
   *   password: 'securepassword'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/psps} Official API Documentation
   * @since 1.0.0
   * @category Public Status Pages
   */
  public async create(payload: PSPPayload): Promise<PSP> {
    // Validate Input
    this.validatePSPPayload(payload);

    // Request
    if (payload.logo || payload.icon) {
      const formData = this.createFormData(payload);
      return this.client.multiPostRequest<PSP>('psps', formData);
    }
    return this.client.postRequest<PSP>('psps', payload);
  }

  /**
   * Fetches complete configuration and current information for an individual public status page by ID. Returns
   * all PSP properties including friendly name, monitors, customization settings, and access details.
   * 
   * @param id - PSP ID (number or string)
   * 
   * @returns Promise that resolves to the PSP object
   * 
   * @throws {Error} When PSP ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get PSP details
   * const psp = await service.psps.get(12345);
   * console.log(`Status page "${psp.friendlyName}" has ${psp.monitorIds.length} monitors`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/psps/-id-} Official API Documentation
   * @since 1.0.0
   * @category Public Status Pages
   */
  public async get(id: idField): Promise<PSP> {
    return this.client.getRequest<PSP>(`psps/${id}`);
  }

  /**
   * Removes a public status page completely from your UptimeRobot account. This action cannot be undone. The
   * status page URL will become inaccessible immediately.
   * 
   * @param id - PSP ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When PSP ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a status page
   * const success = await service.psps.delete(12345);
   * if (success) {
   *   console.log('Status page deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/psps/-id-} Official API Documentation
   * @since 1.0.0
   * @category Public Status Pages
   */
  public async delete(id: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`psps/${id}`);
    return true;
  }

  /**
   * Modifies the settings of an existing public status page. Only provided fields will be updated; omitted
   * fields retain their current values. Changes take effect immediately on the live status page.
   * 
   * @param id - PSP ID (number or string)
   * @param payload - PSP configuration updates (partial PSPPayload object)
   * 
   * @returns Promise that resolves to the updated PSP object
   * 
   * @throws {Error} When PSP ID is not found
   * @throws {Error} When payload validation fails
   * @throws {Error} When conditional requirements are not met (e.g., invalid image format)
   * 
   * @example
   * ```typescript
   * // Update status page name and add monitors
   * const updatedPSP = await service.psps.update(12345, {
   *   friendlyName: 'Updated Status Page',
   *   monitorIds: ['monitor1', 'monitor2', 'monitor3']
   * });
   * 
   * // Update with new logo image
   * const pspWithLogo = await service.psps.update(12345, {
   *   logo: './images/new-logo.png'
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#post-/psps} Official API Documentation
   * @since 1.0.0
   * @category Public Status Pages
   */
  public async update(id: idField, payload: PSPPayload): Promise<PSP> {
    // Validate Input
    this.validatePSPPayload(payload, true)

    // Request
    if (payload.logo || payload.icon) {
      const formData = this.createFormData(payload);
      return this.client.multiPatchRequest<PSP>(`psps/${id}`, formData);
    }
    return this.client.patchRequest<PSP>(`psps/${id}`, payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the PSP payload
   * 
   * @param payload - The PSP payload to validate.
   * @param updating - Whether the PSP is being updated.
   * 
   * @throws {Error} When the PSP payload is invalid.
   */
  private validatePSPPayload(payload: PSPPayload, updating: boolean = false): void {
    if (!updating) {
      if (!payload.friendlyName) throw new Error('friendlyName is required');
    }

    // Check for appropriate values
    if (payload.friendlyName && payload.friendlyName.length > 255) throw new Error('friendlyName max length is 255');
    if (payload.password && payload.password.length > 255) throw new Error('password max length is 255');
    if (payload.customDomain && payload.customDomain.length > 255) throw new Error('customDomain max length is 255');
    if (payload.homepageLink && payload.homepageLink.length > 255) throw new Error('homepageLink max length is 255');

    if (payload.gaCode) {
      const gaRegex = /^G-[A-Z0-9]{10}$/;
      if (!gaRegex.test(payload.gaCode)) throw new Error(`Invalid gaCode: "${payload.gaCode}". Must match pattern G-XXXXXXXXXX.`);
    }

    if (payload.logo) validateImageFile(payload.logo, 'logo');
    if (payload.icon) validateImageFile(payload.icon, 'icon');
  }

  /**
   * Converts a JSON payload to FormData for PSP create/update with images
   * 
   * @param payload - The PSP payload to convert.
   * 
   * @returns The FormData object.
   */
  private createFormData(payload: PSPPayload): FormData {
    const form = new FormData();
  
    // Iterate through the payload
    Object.entries(payload).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
  
      // Handle the image fields
      if (key === 'logo' || key === 'icon') {
        form.append(key, fs.createReadStream(value));
      }
  
      // Handle arrays (monitorIds, tagIds)
      else if (Array.isArray(value)) {
        value.forEach((item) => {
          // Append with brackets '[]' so the server treats it as an array
          form.append(`${key}[]`, String(item));
        });
      }
  
      // Handle nested objects (customSettings)
      else if (typeof value === 'object') {
        form.append(key, JSON.stringify(value));
      }
  
      else {
        form.append(key, String(value));
      }
    });
  
    return form;
  }
}