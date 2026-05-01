import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('Integrations', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should fetch integrations with valid cursor', async () => {
      const filter = { cursor: 100 };
      await service.integrations.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('integrations', filter, false);
    });

    it('should work without filters', async () => {
      await service.integrations.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('integrations', undefined, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.integrations.list({ cursor: -1 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });
  });

  describe('create', () => {
    it('should create a Slack integration with required fields', async () => {
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: 'Dev Alerts',
          webhookURL: 'https://hooks.slack.com/services/test',
          customValue: 'Alert message',
          enableNotificationsFor: 'Down',
        },
      };

      await service.integrations.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('integrations', payload);
    });

    it('should create a Telegram integration (minimal fields)', async () => {
      const payload: Record<string, unknown> = {
        type: 'Telegram',
        data: {
          friendlyName: 'Personal Alerts',
          enableNotificationsFor: 'UpAndDown',
        },
      };

      await service.integrations.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('integrations', payload);
    });

    it('should validate friendlyName length (max 60)', async () => {
      const longName = 'x'.repeat(61);
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: longName,
          webhookURL: 'https://hooks.slack.com/test',
          customValue: 'test',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /friendlyName cannot exceed 60 characters/i,
      );
    });

    it('should validate webhook URL for Slack', async () => {
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: 'Test',
          webhookURL: 'invalid-url',
          customValue: 'test',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /webhookURL must be a valid URL/i,
      );
    });

    it('should validate customValue length (max 5000) for Slack', async () => {
      const longValue = 'x'.repeat(5001);
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: 'Test',
          webhookURL: 'https://hooks.slack.com/test',
          customValue: longValue,
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /customValue cannot exceed 5000 characters/i,
      );
    });

    it('should validate PagerDuty integrationKey minimum length', async () => {
      const shortKey = 'x'.repeat(31);
      const payload: Record<string, unknown> = {
        type: 'Pagerduty',
        data: {
          friendlyName: 'PD Alert',
          integrationKey: shortKey,
          enableNotificationsFor: 'Down',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /integrationKey must be at least 32 characters/i,
      );
    });

    it('should validate PagerDuty location enum', async () => {
      const payload: Record<string, unknown> = {
        type: 'Pagerduty',
        data: {
          friendlyName: 'PD Alert',
          integrationKey: 'x'.repeat(32),
          location: 'invalid-region',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /Invalid PagerDuty location.*us, eu/i,
      );
    });

    it('should validate enableNotificationsFor enum', async () => {
      const payload: Record<string, unknown> = {
        type: 'Telegram',
        data: {
          friendlyName: 'Test',
          enableNotificationsFor: 'InvalidLevel',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /Invalid enableNotificationsFor.*UpAndDown, Down, Up, None/i,
      );
    });

    it('should validate Pushover priority enum', async () => {
      const payload: Record<string, unknown> = {
        type: 'Pushover',
        data: {
          friendlyName: 'Push Alert',
          userKey: 'valid-key-here',
          priority: 'InvalidPriority',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(
        /Invalid priority.*Lowest, Low, Normal, High, Emergency/i,
      );
    });

    it('should validate Webhook postValue is required for creation', async () => {
      const payload: Record<string, unknown> = {
        type: 'Webhook',
        data: {
          friendlyName: 'Webhook Alert',
          urlToNotify: 'https://api.example.com/webhook',
        },
      };

      await expect(service.integrations.create(payload as any)).rejects.toThrow(/postValue is required/i);
    });
  });

  describe('get', () => {
    it('should fetch integration by string ID', async () => {
      await service.integrations.get('int-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('integrations/int-123');
    });

    it('should fetch integration by numeric ID', async () => {
      await service.integrations.get(456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('integrations/456');
    });
  });

  describe('update', () => {
    it('should update integration with partial data', async () => {
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: 'Updated Name',
        },
      };

      await service.integrations.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('integrations/123', payload);
    });

    it('should validate partial update data', async () => {
      const longName = 'x'.repeat(61);
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          friendlyName: longName,
        },
      };

      await expect(service.integrations.update('123', payload as any)).rejects.toThrow(
        /friendlyName cannot exceed 60 characters/i,
      );
    });

    it('should allow updates without required fields', async () => {
      const payload: Record<string, unknown> = {
        type: 'Slack',
        data: {
          sslExpirationReminder: true,
        },
      };

      await service.integrations.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('integrations/123', payload);
    });

    it('should still validate URL format on updates if provided', async () => {
      const payload: Record<string, unknown> = {
        type: 'MSTeams',
        data: {
          webhookURL: 'not-a-valid-url',
        },
      };

      await expect(service.integrations.update('123', payload as any)).rejects.toThrow(
        /webhookURL must be a valid URL/i,
      );
    });

    it('should handle updates without type field', async () => {
      const payload: Record<string, unknown> = {
        data: {
          friendlyName: 'Updated without type',
        },
      };

      await service.integrations.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('integrations/123', payload);
    });
  });

  describe('delete', () => {
    it('should delete integration and return true', async () => {
      const result = await service.integrations.delete('int-123');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('integrations/int-123');
      expect(result).toBe(true);
    });

    it('should handle numeric integration IDs for deletion', async () => {
      const result = await service.integrations.delete(789);

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('integrations/789');
      expect(result).toBe(true);
    });
  });
});
