import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('PSP Announcements', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should fetch PSP announcements with valid filters', async () => {
      const filter = { status: 'PUBLISHED', cursor: 10 };
      await service.psps.announcements.list('psp-123', filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/psp-123/announcements', filter, false);
    });

    it('should work without filters', async () => {
      await service.psps.announcements.list('psp-456');
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/psp-456/announcements', undefined, false);
    });

    it('should handle numeric PSP ID', async () => {
      await service.psps.announcements.list(789, { status: 'PENDING' });
      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'psps/789/announcements',
        { status: 'PENDING' },
        false,
      );
    });

    it('should reject invalid status values', async () => {
      await expect(
        service.psps.announcements.list('psp-123', { status: 'INVALID_STATUS' }),
      ).rejects.toThrow(/Invalid status.*Allowed values are.*OFFLINE, PENDING, PUBLISHED, ARCHIVED/i);
    });

    it('should accept valid status values', async () => {
      const validStatuses = ['OFFLINE', 'PENDING', 'PUBLISHED', 'ARCHIVED'];

      for (const status of validStatuses) {
        jest.clearAllMocks();
        await service.psps.announcements.list('psp-123', { status });
        expect(mockClient.getRequest).toHaveBeenCalledWith(
          'psps/psp-123/announcements',
          { status },
          false,
        );
      }
    });

    it('should reject negative cursor values', async () => {
      await expect(service.psps.announcements.list('psp-123', { cursor: -5 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });

    it('should accept zero cursor', async () => {
      await service.psps.announcements.list('psp-123', { cursor: 0 });
      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'psps/psp-123/announcements',
        { cursor: 0 },
        false,
      );
    });
  });

  describe('create', () => {
    it('should create announcement with basic payload', async () => {
      const payload: Record<string, unknown> = {
        title: 'Maintenance Notice',
        content: 'Scheduled maintenance window',
        status: 'Pending',
        type: 'Maintenance',
      };

      await service.psps.announcements.create('psp-123', payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/psp-123/announcements', payload);
    });

    it('should create announcement with dates', async () => {
      const payload: Record<string, unknown> = {
        title: 'Service Update',
        content: 'New features available',
        startDate: '2024-01-01T10:00:00Z',
        endDate: '2024-01-02T10:00:00Z',
      };

      await service.psps.announcements.create('psp-456', payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/psp-456/announcements', payload);
    });

    it('should handle numeric PSP ID', async () => {
      const payload: Record<string, unknown> = { title: 'Test', content: 'Test content' };

      await service.psps.announcements.create(789, payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/789/announcements', payload);
    });

    it('should validate title length (max 255)', async () => {
      const longTitle = 'x'.repeat(256);
      const payload: Record<string, unknown> = {
        title: longTitle,
        content: 'Valid content',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /title max length is 255/i,
      );
    });

    it('should validate content length (max 2000)', async () => {
      const longContent = 'x'.repeat(2001);
      const payload: Record<string, unknown> = {
        title: 'Valid title',
        content: longContent,
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /content max length is 2000/i,
      );
    });

    it('should validate status enum', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        status: 'InvalidStatus',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /Invalid status.*Offline, Pending, Published, Archived/i,
      );
    });

    it('should validate type enum', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        type: 'InvalidType',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /Invalid type.*Info, Maintenance, Issue/i,
      );
    });

    it('should validate startDate ISO format', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        startDate: 'invalid-date-format',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /Invalid startDate format.*ISO 8601/i,
      );
    });

    it('should validate endDate ISO format', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        endDate: 'bad-date',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /Invalid endDate format.*ISO 8601/i,
      );
    });

    it('should validate startDate before endDate', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        startDate: '2024-01-02T10:00:00Z',
        endDate: '2024-01-01T10:00:00Z',
      };

      await expect(service.psps.announcements.create('psp-123', payload as any)).rejects.toThrow(
        /startDate cannot be after endDate/i,
      );
    });

    it('should allow null endDate', async () => {
      const payload: Record<string, unknown> = {
        title: 'Test',
        content: 'Test content',
        startDate: '2024-01-01T10:00:00Z',
        endDate: null,
      };

      await service.psps.announcements.create('psp-123', payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/psp-123/announcements', payload);
    });
  });

  describe('get', () => {
    it('should fetch single PSP announcement', async () => {
      await service.psps.announcements.get('psp-123', 'ann-456');
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/psp-123/announcements/ann-456');
    });

    it('should handle numeric IDs', async () => {
      await service.psps.announcements.get(123, 456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/123/announcements/456');
    });
  });

  describe('update', () => {
    it('should update PSP announcement with partial data', async () => {
      const payload: Record<string, unknown> = {
        title: 'Updated Title',
        status: 'Published',
      };

      await service.psps.announcements.update('psp-123', 'ann-456', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith(
        'psps/psp-123/announcements/ann-456',
        payload,
      );
    });

    it('should validate partial update data', async () => {
      const payload: Record<string, unknown> = {
        title: 'x'.repeat(256),
      };

      await expect(
        service.psps.announcements.update('psp-123', 'ann-456', payload as any),
      ).rejects.toThrow(/title max length is 255/i);
    });

    it('should allow empty payload for updates', async () => {
      const payload: Record<string, unknown> = {};

      await service.psps.announcements.update('psp-123', 'ann-456', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith(
        'psps/psp-123/announcements/ann-456',
        payload,
      );
    });
  });

  describe('pin', () => {
    it('should pin announcement and return true', async () => {
      const result = await service.psps.announcements.pin('psp-123', 'ann-456');

      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/psp-123/announcements/ann-456/pin');
      expect(result).toBe(true);
    });

    it('should handle numeric IDs', async () => {
      const result = await service.psps.announcements.pin(123, 456);

      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/123/announcements/456/pin');
      expect(result).toBe(true);
    });
  });

  describe('unpin', () => {
    it('should unpin announcement and return true', async () => {
      const result = await service.psps.announcements.unpin('psp-123', 'ann-456');

      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/psp-123/announcements/ann-456/unpin');
      expect(result).toBe(true);
    });

    it('should handle numeric IDs', async () => {
      const result = await service.psps.announcements.unpin(123, 456);

      expect(mockClient.postRequest).toHaveBeenCalledWith('psps/123/announcements/456/unpin');
      expect(result).toBe(true);
    });
  });
});
