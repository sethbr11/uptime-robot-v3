import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

describe('User & Alert Contacts', () => {
  let service: UptimeRobotService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('me', () => {
    it('should fetch current user information', async () => {
      await service.users.me();
      expect(mockClient.getRequest).toHaveBeenCalledWith('user/me');
    });
  });

  describe('getAlertContacts', () => {
    it('should fetch user alert contacts', async () => {
      await service.users.getAlertContacts();
      expect(mockClient.getRequest).toHaveBeenCalledWith('user/alert-contacts');
    });
  });

  describe('getAllAlertContacts', () => {
    it('should fetch all alert contacts with user context', async () => {
      await service.users.getAllAlertContacts();
      expect(mockClient.getRequest).toHaveBeenCalledWith('user/all-alert-contacts');
    });
  });
});
