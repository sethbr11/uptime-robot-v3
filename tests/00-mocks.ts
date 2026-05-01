import { jest } from '@jest/globals';

/** Shared mock instance; same object every `RequestClient` construction returns. */
export const mockClient = {
  getRequest: jest.fn(),
  postRequest: jest.fn(),
  putRequest: jest.fn(),
  patchRequest: jest.fn(),
  deleteRequest: jest.fn(),
  multiPostRequest: jest.fn(),
  multiPatchRequest: jest.fn(),
};

jest.mock('../src/requests.ts', () => ({
  RequestClient: jest.fn().mockImplementation(() => mockClient),
}));
