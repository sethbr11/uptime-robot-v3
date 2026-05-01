import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import fs from 'fs';
import { imageSize } from 'image-size';
import './00-mocks';
import { mockClient } from './00-mocks';
import { UptimeRobotService } from '../src/index.ts';

const mockedFs = jest.mocked(fs);
const mockedImageSize = jest.mocked(imageSize);

describe('Image Validation Logic', () => {
  let service: UptimeRobotService;
  const mockFilePath = 'test.jpg';

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UptimeRobotService({ apiKey: 'mock-api-key' });
  });

  it('should reject files larger than 150KB', async () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.statSync.mockReturnValue({ size: 151 * 1024 } as fs.Stats);

    const payload: Record<string, unknown> = { friendlyName: 'Test', logo: mockFilePath };

    await expect(service.psps.create(payload as any)).rejects.toThrow(/file size too large/i);
  });

  it('should reject invalid image formats (e.g. GIF)', async () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.statSync.mockReturnValue({ size: 10 * 1024 } as fs.Stats);
    mockedFs.readFileSync.mockReturnValue(Buffer.from(''));
    mockedImageSize.mockReturnValue({ width: 50, height: 50, type: 'gif' });

    const payload: Record<string, unknown> = { friendlyName: 'Test', logo: mockFilePath };

    await expect(service.psps.create(payload as any)).rejects.toThrow(/Invalid logo format/i);
  });

  it('should reject dimensions outside 20x10 to 400x200 range', async () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.statSync.mockReturnValue({ size: 10 * 1024 } as fs.Stats);
    mockedFs.readFileSync.mockReturnValue(Buffer.from(''));
    mockedImageSize.mockReturnValue({ width: 10, height: 10, type: 'png' });

    const payload: Record<string, unknown> = { friendlyName: 'Test', logo: mockFilePath };

    await expect(service.psps.create(payload as any)).rejects.toThrow(/Invalid logo width/i);
  });

  it('should use multipart when logo passes validation', async () => {
    mockedFs.existsSync.mockReturnValue(true);
    mockedFs.statSync.mockReturnValue({ size: 10 * 1024 } as fs.Stats);
    mockedFs.readFileSync.mockReturnValue(Buffer.from(''));
    mockedFs.createReadStream.mockReturnValue('mock-stream' as any);
    mockedImageSize.mockReturnValue({ width: 50, height: 50, type: 'png' });

    const payload: Record<string, unknown> = { friendlyName: 'Test', logo: mockFilePath };
    await service.psps.create(payload as any);

    expect(mockClient.multiPostRequest).toHaveBeenCalled();
  });
});
