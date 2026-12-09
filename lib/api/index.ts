import { mockApiClient } from './mock';
import type { MenuApiClient } from './types';

/**
 * Active API client.
 * Swap `mockApiClient` for a FastAPI HTTP client implementing `MenuApiClient`
 * without changing any UI or store code.
 */
export const apiClient: MenuApiClient = mockApiClient;
export type { MenuApiClient, RequestBillResponse, VerifyOtpResponse } from './types';
