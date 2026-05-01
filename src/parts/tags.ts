import type { RequestClient } from "../requests.ts";
import type { idField, URFullResponse, UserTag } from "../types.ts";

/**
 * Client for the Tags API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Tags
 */
export class Tags {
  /**
   * Creates a new Tags client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}
    
  /** API METHODS */

  /**
   * Retrieves a list of custom tags from your UptimeRobot account. Tags can be used to categorize and
   * filter monitors for better organization and management. Results are paginated using cursor-based
   * pagination.
   * 
   * @param filter - Query string parameters passed to the API
   * @param filter.cursor - Pagination cursor for next page
   * 
   * @returns {Promise<UserTag[] | URFullResponse<UserTag>>} Returns `UserTag[]` by default, or `URFullResponse<UserTag>` if `returnFullResponse` is true.
   * 
   * @throws {Error} When cursor is negative
   * 
   * @example
   * ```typescript
   * // Get all user tags
   * const tags = await service.tags.list();
   * tags.forEach(tag => {
   *   console.log(`Tag: ${tag.name} (used by ${tag.monitorCount} monitors)`);
   * });
   * 
   * // Paginate through results
   * const page1 = await service.tags.list();
   * const page2 = await service.tags.list({ cursor: 123456789 });
   * 
   * // Get full response for pagination
   * const response = await service.tags.list({}, true);
   * const nextUrl = new URL(response.nextLink);
   * const nextCursorVal = nextUrl.searchParams.get('cursor');
   * console.log(nextCursorVal);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/tags} Official API Documentation
   * @since 1.0.0
   * @category Tags
   */
  public async list(filter?: { cursor?: number }, returnFullResponse?: false): Promise<UserTag[]>;
  public async list(filter: { cursor?: number }, returnFullResponse: true): Promise<URFullResponse<UserTag>>;
  public async list( // ↑ Overloads, ↓ Implementation
    filter?: { cursor?: number },
    returnFullResponse: boolean = false
  ): Promise<UserTag[] | URFullResponse<UserTag>> {
    // Validate input
    if (filter?.cursor !== undefined && filter.cursor < 0) {
      throw new Error(`Invalid cursor: ${filter.cursor}. Cursor cannot be negative.`);
    }

    // Request
    return this.client.getRequest<UserTag[] | URFullResponse<UserTag>>(
      'tags',
      filter,
      returnFullResponse
    );
  }

  /**
   * Removes a custom tag completely from your UptimeRobot account. This action cannot be undone. The tag
   * will be removed from all monitors that currently use it.
   * 
   * @param id - Tag ID (number or string)
   * 
   * @returns Promise that resolves to true when deletion is successful
   * 
   * @throws {Error} When tag ID is not found
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Delete a tag
   * const success = await service.tags.delete(12345);
   * if (success) {
   *   console.log('Tag deleted successfully');
   * }
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#delete-/tags/-id-} Official API Documentation
   * @since 1.0.0
   * @category Tags
   */
  public async delete(id: idField): Promise<boolean> {
    await this.client.deleteRequest<any>(`tags/${id}`);
    return true;
  }
}