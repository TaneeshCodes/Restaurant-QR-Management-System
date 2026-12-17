import { NextResponse } from 'next/server';
import {
  DEVICE_COOKIE_NAME,
  generateDeviceId,
  getDeviceIdFromCookies,
} from '@/lib/server/deviceCookie';
import { joinServerSessionWithPin } from '@/lib/server/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const existingDeviceId = await getDeviceIdFromCookies();
  const deviceId = existingDeviceId ?? generateDeviceId();

  const body = (await req.json().catch(() => ({}))) as { pin?: string };
  try {
    const session = await joinServerSessionWithPin(
      sessionId,
      body.pin ?? '',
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
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to join table.' },
      { status: 400 }
    );
  }
}
