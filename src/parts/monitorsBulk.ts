import type { RequestClient } from '../requests.ts';
import type { Monitors } from './monitors.ts';
import type {
  BulkMonitorUpdatePayload,
  BulkOperationResponse,
  idField,
  RegionalData,
} from '../types.ts';
import { validateGroupId } from '../utils.ts';

const REGION_SET: ReadonlySet<RegionalData> = new Set(['na', 'eu', 'as', 'oc']);

/**
 * Bulk monitor operations for a single monitor group (pause all, start all, update all).
 *
 * Use via {@link Monitors.bulk}.
 *
 * @see {@link https://uptimerobot.com/api/v3/} Official API Documentation
 * @category Monitors
 */
export class MonitorsBulk {
  constructor(private readonly client: RequestClient) {}

  /** API METHODS */

  /**
   * Pause all monitors in the given monitor group.
   *
   * @param groupId - Monitor group ID
   *
   * @see https://uptimerobot.com/api/v3/#post-/monitors/bulk/pause
   */
  public async pause(groupId: idField): Promise<BulkOperationResponse> {
    validateGroupId(groupId);
    return this.client.postRequest<BulkOperationResponse>('monitors/bulk/pause', { groupId });
  }

  /**
   * Start (resume) all paused monitors in the given monitor group.
   *
   * @param groupId - Monitor group ID
   *
   * @see https://uptimerobot.com/api/v3/#post-/monitors/bulk/start
   */
  public async start(groupId: idField): Promise<BulkOperationResponse> {
    validateGroupId(groupId);
    return this.client.postRequest<BulkOperationResponse>('monitors/bulk/start', { groupId });
  }

  /**
   * Apply shared setting updates to all monitors in the given monitor group.
   *
   * @see https://uptimerobot.com/api/v3/#post-/monitors/bulk/update
   */
  public async update(payload: BulkMonitorUpdatePayload): Promise<BulkOperationResponse> {
    this.validateUpdatePayload(payload);
    return this.client.postRequest<BulkOperationResponse>('monitors/bulk/update', payload);
  }

  /** HELPER METHODS */

  /**
   * Validates the bulk monitor update payload
   * 
   * @param payload - The bulk monitor update payload to validate.
   */
  private validateUpdatePayload(payload: BulkMonitorUpdatePayload): void {
    validateGroupId(payload.groupId);

    if (payload.interval !== undefined && payload.interval < 30) {
      throw new Error('interval must be at least 30 seconds');
    }
    if (payload.timeout !== undefined && (payload.timeout < 0 || payload.timeout > 60)) {
      throw new Error('timeout must be between 0 and 60 seconds');
    }
    if (
      payload.gracePeriod !== undefined &&
      (payload.gracePeriod < 0 || payload.gracePeriod > 86400)
    ) {
      throw new Error('gracePeriod must be between 0 and 86400 seconds');
    }
    if (
      payload.responseTimeThreshold !== undefined &&
      (payload.responseTimeThreshold < 0 || payload.responseTimeThreshold > 60000)
    ) {
      throw new Error('responseTimeThreshold must be between 0 and 60000 ms');
    }

    if (payload.regionalData) {
      const { REGION } = payload.regionalData;
      if (!Array.isArray(REGION) || REGION.length < 1) {
        throw new Error('regionalData.REGION must be a non-empty array');
      }
      for (const r of REGION) {
        if (!REGION_SET.has(r)) {
          throw new Error(`Invalid region in REGION: "${r}"`);
        }
      }
    }

    if (payload.customFields) {
      const keys = Object.keys(payload.customFields);
      if (keys.length > 20) {
        throw new Error('customFields cannot have more than 20 keys');
      }
      const keyOk = /^[a-zA-Z0-9_-]{1,64}$/;
      for (const k of keys) {
        if (!keyOk.test(k)) {
          throw new Error(
            `Invalid customFields key "${k}": use alphanumeric, underscore, or hyphen only (max 64 characters)`,
          );
        }
        const v = payload.customFields[k];
        if (v !== undefined && v.length > 255) {
          throw new Error(`customFields value for "${k}" exceeds 255 characters`);
        }
      }
    }
  }
}
