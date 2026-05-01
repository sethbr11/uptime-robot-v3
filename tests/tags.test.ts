import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('User Tags', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should fetch user tags with valid cursor', async () => {
      const filter = { cursor: 50 };
      await service.tags.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('tags', filter, false);
    });

    it('should work without filters', async () => {
      await service.tags.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('tags', undefined, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.tags.list({ cursor: -10 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });

    it('should accept zero cursor', async () => {
      await service.tags.list({ cursor: 0 });
      expect(mockClient.getRequest).toHaveBeenCalledWith('tags', { cursor: 0 }, false);
    });
  });

  describe('delete', () => {
    it('should delete tag by string ID and return true', async () => {
      const result = await service.tags.delete('tag-123');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('tags/tag-123');
      expect(result).toBe(true);
    });

    it('should delete tag by numeric ID and return true', async () => {
      const result = await service.tags.delete(456);

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('tags/456');
      expect(result).toBe(true);
    });
  });
});
