import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('Monitor Groups', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should fetch monitor groups with valid cursor', async () => {
      const filter = { cursor: 25 };
      await service.monitorGroups.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitor-groups', filter, false);
    });

    it('should work without filters', async () => {
      await service.monitorGroups.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitor-groups', undefined, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.monitorGroups.list({ cursor: -5 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });
  });

  describe('create', () => {
    it('should create a monitor group with required name', async () => {
      const payload: Record<string, unknown> = {
        name: 'Production Servers',
        monitorIds: [123, 456, 789],
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });

    it('should create a monitor group with groupIds', async () => {
      const payload: Record<string, unknown> = {
        name: 'Consolidated Group',
        groupIds: [10, 20, 30],
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });

    it('should create a monitor group with both monitorIds and groupIds', async () => {
      const payload: Record<string, unknown> = {
        name: 'Mixed Group',
        monitorIds: [100, 200],
        groupIds: [50],
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });

    it('should reject missing name field', async () => {
      const payload: Record<string, unknown> = {
        monitorIds: [123, 456],
      };

      await expect(service.monitorGroups.create(payload as any)).rejects.toThrow(/name is required/i);
    });

    it('should reject name longer than 255 characters', async () => {
      const longName = 'x'.repeat(256);
      const payload: Record<string, unknown> = {
        name: longName,
        monitorIds: [123],
      };

      await expect(service.monitorGroups.create(payload as any)).rejects.toThrow(/name max length is 255/i);
    });

    it('should allow empty monitorIds array', async () => {
      const payload: Record<string, unknown> = {
        name: 'Empty Group',
        monitorIds: [],
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });

    it('should allow empty groupIds array (Min 0 constraint)', async () => {
      const payload: Record<string, unknown> = {
        name: 'No Groups',
        monitorIds: [123],
        groupIds: [],
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });

    it('should create group with name only (no IDs)', async () => {
      const payload: Record<string, unknown> = {
        name: 'Empty New Group',
      };

      await service.monitorGroups.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('monitor-groups', payload);
    });
  });

  describe('get', () => {
    it('should fetch monitor group by numeric string ID', async () => {
      await service.monitorGroups.get('123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitor-groups/123');
    });

    it('should fetch monitor group by numeric ID', async () => {
      await service.monitorGroups.get(456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('monitor-groups/456');
    });

    it('should reject non-numeric group id', async () => {
      await expect(service.monitorGroups.get('group-abc')).rejects.toThrow(/Invalid groupId/i);
    });
  });

  describe('update', () => {
    it('should update monitor group name', async () => {
      const payload: Record<string, unknown> = {
        name: 'Updated Group Name',
      };

      await service.monitorGroups.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('monitor-groups/123', payload);
    });

    it('should validate name length on update', async () => {
      const longName = 'x'.repeat(256);
      const payload: Record<string, unknown> = {
        name: longName,
      };

      await expect(service.monitorGroups.update('123', payload as any)).rejects.toThrow(
        /name max length is 255/i,
      );
    });

    it('should allow partial updates (name only)', async () => {
      const payload: Record<string, unknown> = {
        name: 'Partial Update',
      };

      await service.monitorGroups.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('monitor-groups/123', payload);
    });

    it('should allow empty payload for updates', async () => {
      const payload: Record<string, unknown> = {};

      await service.monitorGroups.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('monitor-groups/123', payload);
    });
  });

  describe('delete', () => {
    it('should delete monitor group and return true', async () => {
      const result = await service.monitorGroups.delete('123');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('monitor-groups/123');
      expect(result).toBe(true);
    });

    it('should handle numeric IDs for deletion', async () => {
      const result = await service.monitorGroups.delete(789);

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('monitor-groups/789');
      expect(result).toBe(true);
    });
  });
});
