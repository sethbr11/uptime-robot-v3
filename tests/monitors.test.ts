import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('Monitors', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should pass valid filters to the client', async () => {
      const filters = {
        limit: 10,
        status: 'UP',
        name: 'test',
        groupId: 5,
        cursor: 100,
      };
      await service.monitors.list(filters);
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors', filters, false);
    });

    it('should work without any filters', async () => {
      await service.monitors.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors', undefined, false);
    });

    it('should reject limit less than 1', async () => {
      await expect(service.monitors.list({ limit: 0 })).rejects.toThrow(
        /Invalid limit.*must be 1 or greater/i,
      );
    });

    it('should reject negative cursor values', async () => {
      await expect(service.monitors.list({ cursor: -5 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });
  });

  describe('create', () => {
    it('should create a standard HTTP monitor', async () => {
      const validPayload: Record<string, unknown> = {
        friendlyName: 'Production API',
        url: 'https://api.example.com',
        type: 'HTTP',
        interval: 300,
        httpMethodType: 'HEAD',
      };

      await service.monitors.create(validPayload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors', validPayload);
    });

    it('should reject PORT monitor missing a port number', async () => {
      const invalidPayload: Record<string, unknown> = {
        friendlyName: 'SSH Check',
        url: '1.2.3.4',
        type: 'PORT',
        interval: 300,
      };
      await expect(service.monitors.create(invalidPayload as any)).rejects.toThrow(/port is required/i);
    });

    it('should reject KEYWORD monitor missing keyword details', async () => {
      const invalidPayload: Record<string, unknown> = {
        friendlyName: 'Keyword Check',
        url: 'https://example.com',
        type: 'KEYWORD',
        interval: 60,
      };
      await expect(service.monitors.create(invalidPayload as any)).rejects.toThrow(
        /keywordType is required/i,
      );
    });

    it('should reject intervals shorter than 30 seconds', async () => {
      const invalidPayload: Record<string, unknown> = {
        friendlyName: 'Too Fast',
        url: 'https://example.com',
        type: 'HTTP',
        interval: 10,
        httpMethodType: 'GET',
      };
      await expect(service.monitors.create(invalidPayload as any)).rejects.toThrow(
        /interval must be at least 30/i,
      );
    });
  });

  describe('get', () => {
    it('should fetch monitor by string ID', async () => {
      await service.monitors.get('12345');
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/12345');
    });

    it('should fetch monitor by numeric ID', async () => {
      await service.monitors.get(67890);
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/67890');
    });
  });

  describe('update', () => {
    it('should update monitor with partial data', async () => {
      const payload: Record<string, unknown> = { interval: 600, friendlyName: 'Updated Name' };
      await service.monitors.update('123', payload as any);

      expect(mockClient.patchRequest).toHaveBeenCalledWith('monitors/123', payload);
    });

    it('should validate partial update data', async () => {
      const invalidPayload: Record<string, unknown> = { interval: 10 };

      await expect(service.monitors.update('123', invalidPayload as any)).rejects.toThrow(
        /interval must be at least 30/i,
      );
    });
  });

  describe('delete', () => {
    it('should delete monitor and return true', async () => {
      const result = await service.monitors.delete('12345');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('monitors/12345');
      expect(result).toBe(true);
    });
  });

  describe('reset', () => {
    it('should reset monitor and return true', async () => {
      const result = await service.monitors.reset('123');

      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/123/reset');
      expect(result).toBe(true);
    });
  });

  describe('pause', () => {
    it('should pause monitor and return monitor object', async () => {
      await service.monitors.pause('123');
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/123/pause');
    });
  });

  describe('start', () => {
    it('should start monitor and return monitor object', async () => {
      await service.monitors.start('123');
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/123/start');
    });
  });

  describe('getAggregatedUptimeStatistics', () => {
    it('should accept valid timeframes', async () => {
      await service.monitors.getAggregatedUptimeStatistics('WEEK');

      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'monitors/uptime-stats',
        expect.objectContaining({ timeFrame: 'WEEK' }),
      );
    });

    it('should reject invalid timeframes', async () => {
      await expect(service.monitors.getAggregatedUptimeStatistics('INVALID' as any)).rejects.toThrow(
        /Invalid timeFrame.*Allowed values are/i,
      );
    });

    it('should require start and end for CUSTOM timeframe', async () => {
      await expect(service.monitors.getAggregatedUptimeStatistics('CUSTOM')).rejects.toThrow(
        /When using timeFrame="CUSTOM".*provide "start" and "end"/i,
      );
    });

    it('should validate start is before end', async () => {
      const filter = { start: 2000, end: 1000 };

      await expect(service.monitors.getAggregatedUptimeStatistics('CUSTOM', filter)).rejects.toThrow(
        /start.*cannot be greater than.*end/i,
      );
    });

    it('should reject negative logLimit', async () => {
      const filter = { logLimit: -5, start: 1000, end: 2000 };

      await expect(service.monitors.getAggregatedUptimeStatistics('CUSTOM', filter)).rejects.toThrow(
        /logLimit cannot be negative/i,
      );
    });

    it('should work with valid CUSTOM parameters', async () => {
      const filter = { start: 1000, end: 2000, logLimit: 10 };

      await service.monitors.getAggregatedUptimeStatistics('CUSTOM', filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'monitors/uptime-stats',
        expect.objectContaining({
          timeFrame: 'CUSTOM',
          start: 1000,
          end: 2000,
          logLimit: 10,
        }),
      );
    });
  });

  describe('getUptimeStatistics (per monitor)', () => {
    it('should fetch uptime stats for a monitor', async () => {
      const filter = { from: '2023-01-01T00:00:00Z', to: '2023-01-02T00:00:00Z' };

      await service.monitors.getUptimeStatistics('123', filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/123/stats/uptime', filter);
    });

    it('should validate ISO 8601 date formats', async () => {
      await expect(service.monitors.getUptimeStatistics('123', { from: 'bad-date' })).rejects.toThrow(
        /Invalid 'from' date format/i,
      );
    });

    it('should ensure "from" date is before "to" date', async () => {
      const fromDate = new Date('2023-01-02').toISOString();
      const toDate = new Date('2023-01-01').toISOString();

      await expect(service.monitors.getUptimeStatistics('123', { from: fromDate, to: toDate })).rejects.toThrow(
        /cannot be after/i,
      );
    });

    it('should work without filter parameters', async () => {
      await service.monitors.getUptimeStatistics('123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/123/stats/uptime', undefined);
    });
  });

  describe('getResponseTimeStatistics', () => {
    it('should fetch response time stats for a monitor', async () => {
      const filter = {
        from: '2023-01-01T00:00:00Z',
        to: '2023-01-02T00:00:00Z',
        includeTimeSeries: true,
      };

      await service.monitors.getResponseTimeStatistics('123', filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/123/stats/response-time', filter);
    });

    it('should validate date formats (from field)', async () => {
      await expect(service.monitors.getResponseTimeStatistics('123', { from: 'invalid' })).rejects.toThrow(
        /Invalid 'from' date format/i,
      );
    });

    it('should validate date formats (to field)', async () => {
      await expect(service.monitors.getResponseTimeStatistics('123', { to: 'also-invalid' })).rejects.toThrow(
        /Invalid 'to' date format/i,
      );
    });

    it('should ensure date range is logical', async () => {
      const filter = {
        from: '2023-01-02T00:00:00Z',
        to: '2023-01-01T00:00:00Z',
      };

      await expect(service.monitors.getResponseTimeStatistics('123', filter)).rejects.toThrow(/cannot be after/i);
    });

    it('should work with boolean includeTimeSeries flag', async () => {
      const filter = { includeTimeSeries: false };

      await service.monitors.getResponseTimeStatistics('456', filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith('monitors/456/stats/response-time', filter);
    });

    it('should reject invalid region', async () => {
      await expect(
        service.monitors.getResponseTimeStatistics('1', { region: 'xx' as any }),
      ).rejects.toThrow(/Invalid region/i);
    });

    it('should reject date range over 90 days', async () => {
      await expect(
        service.monitors.getResponseTimeStatistics('1', {
          from: '2020-01-01T00:00:00Z',
          to: '2021-01-01T00:00:00Z',
        }),
      ).rejects.toThrow(/90 days/i);
    });
  });

  describe('getResponseTimeStatisticsByRegion', () => {
    it('should call response-time/all endpoint', async () => {
      const filter = { from: '2023-01-01T00:00:00Z', to: '2023-01-02T00:00:00Z' };
      await service.monitors.getResponseTimeStatisticsByRegion('99', filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'monitors/99/stats/response-time/all',
        filter,
      );
    });
  });
});
