import { jest } from '@jest/globals';

jest.mock('fs');

jest.mock('image-size', () => ({
  imageSize: jest.fn(),
}));
