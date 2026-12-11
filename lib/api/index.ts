import { httpApiClient, kitchenApiClient } from './http';
import type { MenuApiClient } from './types';

/**
 * Active API client backed by Next.js App Router API routes + SSE.
 * Can be swapped to an external FastAPI base URL without changing UI or store code.
 */
export const apiClient: MenuApiClient = httpApiClient;
export { kitchenApiClient };
export type { KitchenDashboardPayload } from './http';
export type { MenuApiClient, RequestBillResponse, VerifyOtpResponse } from './types';
