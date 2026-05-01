import type { RequestClient } from "../requests.ts";
import type { User, AlertContact, UserAlertsResponse } from "../types.ts";

/**
 * Client for the Users API.
 * 
 * @see {@link https://uptimerobot.com/api/v3} Official API Documentation
 * @since 1.0.0
 * @category Users
 */
export class Users {
  /**
   * Creates a new Users client.
   * 
   * @param client - The request client to use.
   */
  constructor(private client: RequestClient) {}

  /** API METHODS */

  /**
   * Fetches detailed information about the authenticated user's UptimeRobot account, including email, plan
   * details, monitor limits, and account status.
   * 
   * @returns Promise that resolves to the User object containing account details
   * 
   * @throws {Error} When authentication fails or API request fails
   * 
   * @example
   * ```typescript
   * // Get current user info
   * const user = await service.users.me();
   * console.log(`Account: ${user.email} (${user.planType})`);
   * console.log(`Monitor limit: ${user.monitorLimit}`);
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/user/me} Official API Documentation
   * @since 1.0.0
   * @category User
   */
  public async me(): Promise<User> {
    return this.client.getRequest<User>('user/me');
  }
  
  /**
   * Fetches a list of alert contacts (email, SMS, webhook, etc.) configured in the user's account. These
   * contacts can be used for monitor notifications and alerts.
   * 
   * @returns Promise that resolves to an array of AlertContact objects
   * 
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get all alert contacts
   * const contacts = await service.users.getAlertContacts();
   * contacts.forEach(contact => {
   *   console.log(`${contact.type}: ${contact.value} (${contact.status})`);
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/user/alert-contacts} Official API Documentation
   * @since 1.0.0
   * @category User
   */
  public async getAlertContacts(): Promise<AlertContact[]> {
    return this.client.getRequest<AlertContact[]>('user/alert-contacts');
  }

  /**
   * Fetches detailed information about all alert contacts including their usage statistics, associated
   * monitors, and configuration details. Provides more comprehensive data than {@link Users#getAlertContacts | getAlertContacts()}.
   * 
   * @returns Promise that resolves to an array of UserAlertsResponse objects with extended details
   * 
   * @throws {Error} When API request fails
   * 
   * @example
   * ```typescript
   * // Get detailed alert contact information
   * const detailedContacts = await service.users.getAllAlertContacts();
   * detailedContacts.forEach(contact => {
   *   console.log(`${contact.type}: ${contact.value}`);
   *   console.log(`Associated monitors: ${contact.monitorCount}`);
   * });
   * ```
   * 
   * @see {@link https://uptimerobot.com/api/v3/#get-/user/all-alert-contacts} Official API Documentation
   * @since 1.0.0
   * @category User
   */
  public async getAllAlertContacts(): Promise<UserAlertsResponse[]> {
    return this.client.getRequest<UserAlertsResponse[]>('user/all-alert-contacts');
  }
}