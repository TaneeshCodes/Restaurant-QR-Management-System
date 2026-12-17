import { NextResponse } from 'next/server';
import {
  DEVICE_COOKIE_NAME,
  generateDeviceId,
  getDeviceIdFromCookies,
} from '@/lib/server/deviceCookie';
import {
  createOrJoinServerSession,
  getServerTableState,
} from '@/lib/server/store';
import type { Proof } from '@/types';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  const deviceId = await getDeviceIdFromCookies();
  return NextResponse.json(await getServerTableState(slug, tableCode, deviceId));
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  const existingDeviceId = await getDeviceIdFromCookies();
  const deviceId = existingDeviceId ?? generateDeviceId();

  const body = (await req.json().catch(() => ({}))) as { proofs?: Proof[] };
  const session = await createOrJoinServerSession(
    slug,
    tableCode,
    Array.isArray(body.proofs) ? body.proofs : [],
    deviceId
  );

  const res = NextResponse.json(session);
  if (!existingDeviceId) {
    res.cookies.set(DEVICE_COOKIE_NAME, deviceId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 24 * 60 * 60,
    });
  }
  return res;
}
