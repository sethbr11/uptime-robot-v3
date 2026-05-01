import axios, { type AxiosInstance } from 'axios';
import FormData from 'form-data';
import type { ConfigLogger } from './types.ts';

/** Optional logger for {@link executeInBatches} and internal retry messages. */
export type BatchProgressLogger = (message: string) => void;

export class RequestClient {
  private client: AxiosInstance;

  constructor(
    key: string,
    baseUrl: string,
    private readonly logger?: ConfigLogger,
  ) {
    this.client = axios.create({
      baseURL: baseUrl,
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      validateStatus: () => true,
    });
  }

  // Centralized fetch wrapper
  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    url: string,
    dataOrParams: any = {},
    returnFullResponse: boolean = false
  ): Promise<T> {
    try {
      const config: any = { method, url };

      if (method === 'GET') {
        config.params = dataOrParams; // ?key=value
      } else {
        config.data = dataOrParams;   // JSON Body
      }

      RequestTracker.count++; // Keep track of API requests

      const response = await this.client.request(config);
      this.handleApiErrors(response);

      if (returnFullResponse) return response.data;
      return response.data.data ? response.data.data : response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(`Network Error: ${error.message}`);
      }
      throw error;
    }
  }

  // Multi-part request (using forms)
  private async requestMultiPart<T>(
    method: 'POST' | 'PUT' | 'PATCH',
    url: string,
    formData: FormData,
    returnFullResponse: boolean = false
  ): Promise<T> {
    try {
      RequestTracker.count++;

      const response = await this.client.request({
        method,
        url,
        data: formData,
        headers: formData.getHeaders(),
      });
      this.handleApiErrors(response);

      if (returnFullResponse) return response.data;
      return response.data.data ? response.data.data : response.data;
    } catch (error: any) {
      const msg = error.response?.data?.error?.message || error.message;
      throw new Error(`Multipart API Error: ${msg}`);
    }
  }

  // Methods for request types
  public async getRequest<T>(endpoint: string, payload: Record<string, any> = {}, returnFullResponse: boolean = false): Promise<T> {
    return this.request('GET', endpoint, payload, returnFullResponse);
  }
  public async postRequest<T>(endpoint: string, payload: Record<string, any> = {}, returnFullResponse: boolean = false): Promise<T> {
    return this.request('POST', endpoint, payload, returnFullResponse);
  }
  public async multiPostRequest<T>(endpoint: string, payload: FormData, returnFullResponse: boolean = false): Promise<T> {
    return this.requestMultiPart('POST', endpoint, payload, returnFullResponse);
  }
  public async putRequest<T>(endpoint: string, payload: Record<string, any> = {}, returnFullResponse: boolean = false): Promise<T> {
    return this.request('PUT', endpoint, payload, returnFullResponse);
  }
  public async multiPutRequest<T>(endpoint: string, payload: FormData, returnFullResponse: boolean = false): Promise<T> {
    return this.requestMultiPart('PUT', endpoint, payload, returnFullResponse);
  }
  public async patchRequest<T>(endpoint: string, payload: Record<string, any> = {}, returnFullResponse: boolean = false): Promise<T> {
    return this.request('PATCH', endpoint, payload, returnFullResponse);
  }
  public async multiPatchRequest<T>(endpoint: string, payload: FormData, returnFullResponse: boolean = false): Promise<T> {
    return this.requestMultiPart('PATCH', endpoint, payload, returnFullResponse);
  }
  public async deleteRequest<T>(endpoint: string, payload: Record<string, any> = {}, returnFullResponse: boolean = false): Promise<T> {
    return this.request('DELETE', endpoint, payload, returnFullResponse);
  }

  // Request helper methods
  private handleApiErrors(response: any) {
    if (response.status >= 400) {
      const apiMessage = response.data?.error?.message || response.statusText;
      this.logger?.(`API Error (${response.status}): ${apiMessage}`, 'error');
      throw new Error(`API Error (${response.status}): ${apiMessage}`);
    }
  }
}

/**
 * Module-level counter incremented once per {@link RequestClient} HTTP call
 * (including multipart). Not thread-isolated; use {@link RequestTracker.reset} in tests
 * or between jobs when you need a fresh count.
 */
export const RequestTracker = {
  count: 0,
  reset() { this.count = 0; }
};

// A helper function to process promises in batches
export async function executeInBatches<T>(
  items: any[],
  asyncOperation: (item: any) => Promise<T>,
  batchSize: number = 20,
  logger?: BatchProgressLogger
): Promise<T[]> {
  const results: T[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batchItems = items.slice(i, i + batchSize);
    const batchPromises = batchItems.map(item =>
      executeWithRetry(() => asyncOperation(item), 5000, 2, logger)
        .catch(err => {
          const msg = `Failed on item: ${item.name ?? item}. ${err}`;
          logger?.(msg);
          return undefined;
        })
    );
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults.filter((item): item is Awaited<T> => item !== undefined));
  }
  return results;
}

/**
 * Executes an async operation with retry logic on transient failures and rate limits.
 * Returns the operation's resolved value.
 *
 * @param operation - The async function to execute.
 * @param wait - Initial wait time in ms before retry (default 60s)
 * @param maxRetries - Maximum number of retries (default 2: first try + 1 retry)
 * @returns Result of the async operation.
 * @throws If all retries fail, throws last error.
 *
 * @example
 * ```typescript
 * await executeWithRetry(async () => {
 *   await api.updateMonitor(id, data);
 * });
 * ```
 */
async function executeWithRetry<T>(
  operation: () => Promise<T>,
  wait: number = 60000,
  maxRetries: number = 2,
  logger?: BatchProgressLogger
): Promise<T> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await operation();
    } catch (error: any) {
      attempt++;
      const isRateLimit =
        error.response?.status === 429 ||
        error.message?.toLowerCase().includes('rate limit') ||
        error.response?.data?.error?.message?.toLowerCase().includes('rate limit');

      const isTransient = (
        error.response?.status >= 500 && error.response?.status < 600 // 5xx errors
      ) || !!error.code && ['ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN'].includes(error.code);

      if ((isRateLimit || isTransient) && attempt < maxRetries) {
        const reason = isRateLimit ? "Rate limit" : "Transient server/network error";
        const msg = `⚠️ ${reason}! Pausing for ${wait / 1000} seconds... (Attempt ${attempt}/${maxRetries})`;
        logger?.(msg);
        await sleep(wait);
        continue;
      }
      // If not transient or out of retries, rethrow
      const msg = `❌ Operation failed: ${error.message}`;
      logger?.(msg);
      throw error;
    }
  }
  throw new Error('Failed after maximum retry attempts.');
}

/**
 * Pauses execution for the specified duration.
 *
 * @param ms - The amount of time to sleep in milliseconds.
 * @returns A Promise that resolves after the specified duration.
 *
 * @example
 * ```typescript
 * console.log('Start');
 * await sleep(1000); // Waits for 1 second
 * console.log('End');
 * ```
 */
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
