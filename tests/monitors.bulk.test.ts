import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('MonitorsBulk', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('pause', () => {
    it('should post to monitors/bulk/pause with groupId', async () => {
      await service.monitors.bulk.pause(42);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/bulk/pause', { groupId: 42 });
    });

    it('should reject invalid groupId', async () => {
      await expect(service.monitors.bulk.pause('x')).rejects.toThrow(/Invalid groupId/i);
    });
  });

  describe('start', () => {
    it('should post to monitors/bulk/start with groupId', async () => {
      await service.monitors.bulk.start('0');
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/bulk/start', { groupId: '0' });
    });
  });

  describe('update', () => {
    it('should post bulk update payload', async () => {
      const payload = { groupId: 1, interval: 60 };
      await service.monitors.bulk.update(payload);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitors/bulk/update', payload);
    });

    it('should reject interval below 30', async () => {
      await expect(service.monitors.bulk.update({ groupId: 1, interval: 10 })).rejects.toThrow(
        /interval must be at least 30/i,
      );
    });
  });
});
