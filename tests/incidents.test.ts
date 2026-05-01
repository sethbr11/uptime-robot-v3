import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('Incidents', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should fetch incidents with valid filters', async () => {
      const filter = {
        cursor: 10,
        monitor_id: 123,
        monitor_name: 'Test Monitor',
        started_after: '2024-01-01T00:00:00Z',
        started_before: '2024-01-02T00:00:00Z',
      };

      await service.incidents.list(filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'incidents',
        {
          ...filter,
          cursor: '10',
        },
        false,
      );
    });

    it('should work without filters', async () => {
      await service.incidents.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents', {}, false);
    });

    it('should convert cursor to string for API', async () => {
      await service.incidents.list({ cursor: 100 });
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents', { cursor: '100' }, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.incidents.list({ cursor: -1 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });

    it('should reject negative monitor_id values', async () => {
      await expect(service.incidents.list({ monitor_id: -5 })).rejects.toThrow(
        /Invalid monitor_id.*cannot be negative/i,
      );
    });

    it("should validate started_after date format", async () => {
      await expect(service.incidents.list({ started_after: 'invalid-date' })).rejects.toThrow(
        /Invalid 'started_after' date format/i,
      );
    });

    it("should validate started_before date format", async () => {
      await expect(service.incidents.list({ started_before: 'bad-date-format' })).rejects.toThrow(
        /Invalid 'started_before' date format/i,
      );
    });

    it('should ensure started_after is before started_before', async () => {
      const filter = {
        started_after: '2024-01-02T00:00:00Z',
        started_before: '2024-01-01T00:00:00Z',
      };

      await expect(service.incidents.list(filter)).rejects.toThrow(
        /started_after.*cannot be after.*started_before/i,
      );
    });

    it('should accept valid date range', async () => {
      const filter = {
        started_after: '2024-01-01T00:00:00Z',
        started_before: '2024-01-02T00:00:00Z',
      };

      await service.incidents.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents', filter, false);
    });
  });

  describe('get', () => {
    it('should fetch incident by string ID', async () => {
      await service.incidents.get('incident-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/incident-123');
    });

    it('should fetch incident by numeric ID', async () => {
      await service.incidents.get(456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/456');
    });
  });

  describe('listComments', () => {
    it('should fetch incident comments with filters', async () => {
      const filter = { cursor: 5, limit: 10 };

      await service.incidents.listComments('incident-123', filter);

      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'incidents/incident-123/comments',
        {
          cursor: '5',
          limit: 10,
        },
        false,
      );
    });

    it('should work without filters', async () => {
      await service.incidents.listComments('incident-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'incidents/incident-123/comments',
        {},
        false,
      );
    });

    it('should reject negative cursor values', async () => {
      await expect(service.incidents.listComments('incident-123', { cursor: -3 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });

    it('should reject limit less than 1', async () => {
      await expect(service.incidents.listComments('incident-123', { limit: 0 })).rejects.toThrow(
        /Invalid limit.*must be 1 or greater/i,
      );
    });

    it('should accept valid limit', async () => {
      await service.incidents.listComments('incident-123', { limit: 5 });
      expect(mockClient.getRequest).toHaveBeenCalledWith(
        'incidents/incident-123/comments',
        { limit: 5 },
        false,
      );
    });
  });

  describe('createComment', () => {
    it('should create incident comment with content', async () => {
      const payload = { content: 'This is a test comment' };

      const result = await service.incidents.createComment('incident-123', payload);

      expect(mockClient.postRequest).toHaveBeenCalledWith('/incidents/incident-123/comments', payload);
      expect(result).toBe(true);
    });

    it('should not allow empty string content', async () => {
      const payload = { content: '' };

      await expect(service.incidents.createComment('incident-123', payload)).rejects.toThrow(
        /content is required/i,
      );
    });

    it('should handle numeric incident ID', async () => {
      const payload = { content: 'Another comment' };

      await service.incidents.createComment(456, payload);

      expect(mockClient.postRequest).toHaveBeenCalledWith('/incidents/456/comments', payload);
    });

    it('should reject missing content field', async () => {
      const payload = {} as Record<string, unknown>;

      await expect(service.incidents.createComment('incident-123', payload as any)).rejects.toThrow(
        /content is required/i,
      );
    });
  });

  describe('updateComment', () => {
    it('should update incident comment', async () => {
      const payload = { content: 'Updated comment content' };

      await service.incidents.updateComment('incident-123', 'comment-456', payload);

      expect(mockClient.patchRequest).toHaveBeenCalledWith(
        'incidents/incident-123/comments/comment-456',
        payload,
      );
    });

    it('should handle numeric IDs', async () => {
      const payload = { content: 'Updated via numbers' };

      await service.incidents.updateComment(123, 456, payload);

      expect(mockClient.patchRequest).toHaveBeenCalledWith('incidents/123/comments/456', payload);
    });

    it('should not allow empty string content on update', async () => {
      const payload = { content: '' };

      await expect(
        service.incidents.updateComment('incident-123', 'comment-456', payload),
      ).rejects.toThrow(/content is required/i);
    });
  });

  describe('deleteComment', () => {
    it('should delete incident comment and return true', async () => {
      const result = await service.incidents.deleteComment('incident-123', 'comment-456');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('/incidents/incident-123/comments/comment-456');
      expect(result).toBe(true);
    });

    it('should handle numeric IDs', async () => {
      const result = await service.incidents.deleteComment(123, 456);

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('/incidents/123/comments/456');
      expect(result).toBe(true);
    });
  });

  describe('activityLog', () => {
    it('should fetch incident activity log', async () => {
      await service.incidents.activityLog('incident-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/incident-123/activity-log');
    });

    it('should handle numeric incident ID', async () => {
      await service.incidents.activityLog(789);
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/789/activity-log');
    });
  });

  describe('sentAlerts', () => {
    it('should fetch incident sent alerts', async () => {
      await service.incidents.sentAlerts('incident-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/incident-123/alerts');
    });

    it('should handle numeric incident ID', async () => {
      await service.incidents.sentAlerts(789);
      expect(mockClient.getRequest).toHaveBeenCalledWith('incidents/789/alerts');
    });
  });
});
