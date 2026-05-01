import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import fs from 'fs';
import { imageSize } from 'image-size';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

const mockedFs = jest.mocked(fs);
const mockedImageSize = jest.mocked(imageSize);

describe('Public Status Pages (PSPs)', () => {
  let service: UptimeRobotService;
  const mockFilePath = '/path/to/logo.png';

  const setupValidFileMock = () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.statSync.mockReturnValue({ size: 1024 } as fs.Stats);
    mockedFs.readFileSync.mockReturnValue(Buffer.from('img-data'));
    mockedFs.createReadStream.mockReturnValue('mock-stream' as any);
    mockedImageSize.mockReturnValue({ width: 100, height: 100, type: 'png' });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  describe('list', () => {
    it('should pass valid cursor to the client', async () => {
      const filter = { cursor: 100 };
      await service.psps.list(filter);
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps', filter, false);
    });

    it('should work without any filters', async () => {
      await service.psps.list();
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps', undefined, false);
    });

    it('should reject negative cursor values', async () => {
      await expect(service.psps.list({ cursor: -1 })).rejects.toThrow(
        /Invalid cursor.*cannot be negative/i,
      );
    });
  });

  describe('create', () => {
    it('should handle basic JSON creation (Text Only)', async () => {
      const payload: Record<string, unknown> = {
        friendlyName: 'Status Page',
        monitorIds: [1, 2],
      };

      await service.psps.create(payload as any);

      expect(mockClient.postRequest).toHaveBeenCalledWith('psps', payload);
      expect(mockClient.multiPostRequest).not.toHaveBeenCalled();
    });

    it('should switch to Multipart POST when logo is provided', async () => {
      setupValidFileMock();
      const payload: Record<string, unknown> = {
        friendlyName: 'Branded Page',
        monitorIds: [1],
        logo: mockFilePath,
      };

      await service.psps.create(payload as any);

      expect(mockClient.multiPostRequest).toHaveBeenCalledWith('psps', expect.any(Object));
      expect(mockClient.postRequest).not.toHaveBeenCalled();
    });

    it('should switch to Multipart POST when icon is provided', async () => {
      setupValidFileMock();
      const payload: Record<string, unknown> = {
        friendlyName: 'Branded Page',
        monitorIds: [1],
        icon: mockFilePath,
      };

      await service.psps.create(payload as any);

      expect(mockClient.multiPostRequest).toHaveBeenCalledWith('psps', expect.any(Object));
    });

    it('should switch to Multipart POST when both logo and icon are provided', async () => {
      setupValidFileMock();
      const payload: Record<string, unknown> = {
        friendlyName: 'Fully Branded Page',
        monitorIds: [1],
        logo: mockFilePath,
        icon: mockFilePath,
      };

      await service.psps.create(payload as any);

      expect(mockClient.multiPostRequest).toHaveBeenCalledWith('psps', expect.any(Object));
    });

    it('should validate Google Analytics format (G-xxxxxxxx)', async () => {
      await expect(
        service.psps.create({ friendlyName: 'Test', gaCode: 'bad-code' } as any),
      ).rejects.toThrow(/Invalid gaCode/i);
    });

    it('should accept valid Google Analytics code', async () => {
      const payload: Record<string, unknown> = {
        friendlyName: 'Analytics Page',
        gaCode: 'G-A1B2C3D4E5',
      };

      await service.psps.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps', payload);
    });

    it('should validate friendlyName length limit', async () => {
      const longName = 'x'.repeat(256);

      await expect(service.psps.create({ friendlyName: longName } as any)).rejects.toThrow(
        /friendlyName max length is 255/i,
      );
    });

    it('should validate password length limit', async () => {
      const longPassword = 'x'.repeat(256);

      await expect(
        service.psps.create({
          friendlyName: 'Test',
          password: longPassword,
        } as any),
      ).rejects.toThrow(/password max length is 255/i);
    });

    it('should validate customDomain length limit', async () => {
      const longDomain = 'x'.repeat(256);

      await expect(
        service.psps.create({
          friendlyName: 'Test',
          customDomain: longDomain,
        } as any),
      ).rejects.toThrow(/customDomain max length is 255/i);
    });
  });

  describe('get', () => {
    it('should fetch PSP by string ID', async () => {
      await service.psps.get('psp-123');
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/psp-123');
    });

    it('should fetch PSP by numeric ID', async () => {
      await service.psps.get(456);
      expect(mockClient.getRequest).toHaveBeenCalledWith('psps/456');
    });
  });

  describe('update', () => {
    it('should use PATCH for standard JSON updates', async () => {
      const payload: Record<string, unknown> = { friendlyName: 'New Name' };
      await service.psps.update('psp-id-123', payload as any);

      expect(mockClient.patchRequest).toHaveBeenCalledWith('psps/psp-id-123', payload);
      expect(mockClient.multiPatchRequest).not.toHaveBeenCalled();
    });

    it('should use PATCH (Multipart) when updating a logo', async () => {
      setupValidFileMock();
      const payload: Record<string, unknown> = { logo: mockFilePath };

      await service.psps.update('psp-id-123', payload as any);

      expect(mockClient.multiPatchRequest).toHaveBeenCalledWith(
        'psps/psp-id-123',
        expect.any(Object),
      );
      expect(mockClient.patchRequest).not.toHaveBeenCalled();
    });

    it('should use PATCH (Multipart) when updating an icon', async () => {
      setupValidFileMock();
      const payload: Record<string, unknown> = { icon: mockFilePath };

      await service.psps.update('psp-id-123', payload as any);

      expect(mockClient.multiPatchRequest).toHaveBeenCalledWith(
        'psps/psp-id-123',
        expect.any(Object),
      );
    });

    it('should validate partial update data', async () => {
      const invalidPayload: Record<string, unknown> = { gaCode: 'invalid-format' };

      await expect(service.psps.update('123', invalidPayload as any)).rejects.toThrow(/Invalid gaCode/i);
    });

    it('should allow updates without friendlyName (PATCH behavior)', async () => {
      const payload: Record<string, unknown> = {
        hideUrlLinks: true,
        subscription: false,
      };

      await service.psps.update('123', payload as any);
      expect(mockClient.patchRequest).toHaveBeenCalledWith('psps/123', payload);
    });

    it('should validate string lengths on partial updates', async () => {
      const longHomepageLink = 'https://example.com/' + 'x'.repeat(250);

      await expect(
        service.psps.update('123', {
          homepageLink: longHomepageLink,
        } as any),
      ).rejects.toThrow(/homepageLink max length is 255/i);
    });
  });

  describe('delete', () => {
    it('should delete PSP and return true', async () => {
      const result = await service.psps.delete('psp-123');

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('psps/psp-123');
      expect(result).toBe(true);
    });

    it('should handle numeric PSP IDs for deletion', async () => {
      const result = await service.psps.delete(789);

      expect(mockClient.deleteRequest).toHaveBeenCalledWith('psps/789');
      expect(result).toBe(true);
    });
  });

  describe('PSP validation with customSettings', () => {
    it('should accept valid customSettings object', async () => {
      const payload: Record<string, unknown> = {
        friendlyName: 'Custom PSP',
        customSettings: {
          font: { family: 'Arial' },
          page: { theme: 'dark', density: 'compact' },
          colors: { main: '#000000', text: '#ffffff' },
          features: { showBars: true, enableFloatingStatus: false },
        },
      };

      await service.psps.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps', payload);
    });
  });

  describe('PSP validation edge cases', () => {
    it('should handle empty monitorIds array', async () => {
      const payload: Record<string, unknown> = {
        friendlyName: 'Empty PSP',
        monitorIds: [],
      };

      await service.psps.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps', payload);
    });

    it('should handle undefined monitorIds', async () => {
      const payload: Record<string, unknown> = {
        friendlyName: 'No Monitors PSP',
      };

      await service.psps.create(payload as any);
      expect(mockClient.postRequest).toHaveBeenCalledWith('psps', payload);
    });
  });
});
