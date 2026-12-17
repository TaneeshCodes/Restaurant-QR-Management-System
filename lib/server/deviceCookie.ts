import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const DEVICE_COOKIE_NAME = 'qr-device-id';

export async function getDeviceIdFromCookies(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(DEVICE_COOKIE_NAME)?.value;
}

export function generateDeviceId(): string {
  return crypto.randomUUID();
}
