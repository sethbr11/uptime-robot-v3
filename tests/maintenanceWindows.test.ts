import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('Maintenance Windows', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should pass valid cursor to the client', async () => {
      const filter = { cursor: 100 };
      await service.maintenanceWindows.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('maintenance-windows', filter, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.maintenanceWindows.list({ cursor: -1 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });

    it('should work without any filters', async () => {
      await service.maintenanceWindows.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('maintenance-windows', undefined, false);
    });
  });

  describe('create', () => {
    it('should create a valid one-time maintenance window', async () => {
      const payload: Record<string, unknown> = {
        name: 'Server Maintenance',
        autoAddMonitors: true,
        interval: 'once',
        date: '2024-12-25',
        time: '14:30:00',
        duration: 120,
      };

      await service.maintenanceWindows.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('maintenance-windows', payload);
    });

    it('should reject maintenance window with missing required fields', async () => {
      const invalidPayload: Record<string, unknown> = {
        name: 'Incomplete Window',
      };

      await expect(service.maintenanceWindows.create(invalidPayload as any)).rejects.toThrow(
        /interval is required/i,
      );
    });

    it('should reject invalid date format', async () => {
      const invalidPayload: Record<string, unknown> = {
        name: 'Bad Date Window',
        autoAddMonitors: false,
        interval: 'once',
        date: '12/25/2024',
        time: '14:30:00',
        duration: 60,
      };

      await expect(service.maintenanceWindows.create(invalidPayload as any)).rejects.toThrow(
        /Date must be in YYYY-MM-DD format/i,
      );
    });

    it('should reject invalid time format', async () => {
      const invalidPayload: Record<string, unknown> = {
        name: 'Bad Time Window',
        autoAddMonitors: false,
        interval: 'once',
        date: '2024-12-25',
        time: '2:30 PM',
        duration: 60,
      };

      await expect(service.maintenanceWindows.create(invalidPayload as any)).rejects.toThrow(
        /Time must be in HH:mm:ss format/i,
      );
    });

    it('should reject weekly window without days specified', async () => {
      const invalidPayload: Record<string, unknown> = {
        name: 'Weekly Without Days',
        autoAddMonitors: false,
        interval: 'weekly',
        date: '2024-12-25',
        time: '14:30:00',
        duration: 60,
      };

      await expect(service.maintenanceWindows.create(invalidPayload as any)).rejects.toThrow(
        /You must supply 'days' for weekly/i,
      );
    });

    it('should reject duration less than 1 minute', async () => {
      const invalidPayload: Record<string, unknown> = {
        name: 'Zero Duration',
        autoAddMonitors: false,
        interval: 'once',
        date: '2024-12-25',
        time: '14:30:00',
        duration: 0,
      };

      await expect(service.maintenanceWindows.create(invalidPayload as any)).rejects.toThrow(
        /duration must be at least 1 minute/i,
      );
    });
  });

  describe('get', () => {
    it('should fetch maintenance window by ID', async () => {
      await service.maintenanceWindows.get('123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('maintenance-windows/123');
    });

    it('should handle numeric IDs', async () => {
      await service.maintenanceWindows.get(456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('maintenance-windows/456');
    });
  });

  describe('update', () => {
    it('should update with partial data (PATCH behavior)', async () => {
      const payload: Record<string, unknown> = { name: 'Updated Name', duration: 180 };
      await service.maintenanceWindows.update('123', payload as any);

      expect(mockClient.patchRequest).toHaveBeenCalledWith('maintenance-windows/123', payload);
    });

    it('should validate partial data correctly', async () => {
      const invalidPayload: Record<string, unknown> = { time: 'invalid-time' };

      await expect(service.maintenanceWindows.update('123', invalidPayload as any)).rejects.toThrow(
        /Time must be in HH:mm:ss format/i,
      );
    });
  });

  describe('delete', () => {
    it('should delete maintenance window and return true', async () => {
      const result = await service.maintenanceWindows.delete('123');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('maintenance-windows/123');
      expect(result).toBe(true);
    });
  });
});
