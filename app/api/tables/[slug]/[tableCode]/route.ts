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
import { verifyTableQrToken } from '@/lib/server/tableQrToken';
import type { Proof } from '@/types';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  const k = new URL(req.url).searchParams.get('k') ?? undefined;
  if (!verifyTableQrToken(slug, tableCode, k)) {
    return NextResponse.json(
      { error: 'Invalid table QR code. Please scan the QR on your table.' },
      { status: 403 }
    );
  }
  const deviceId = await getDeviceIdFromCookies();
  return NextResponse.json(await getServerTableState(slug, tableCode, deviceId));
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    proofs?: Proof[];
    qrToken?: string;
    location?: { lat?: number; lng?: number };
  };
  const k = body.qrToken ?? new URL(req.url).searchParams.get('k') ?? undefined;
  if (!verifyTableQrToken(slug, tableCode, k)) {
    return NextResponse.json(
      { error: 'Invalid table QR code. Please scan the QR on your table.' },
      { status: 403 }
    );
  }

  const existingDeviceId = await getDeviceIdFromCookies();
  const deviceId = existingDeviceId ?? generateDeviceId();

  const location =
    typeof body.location?.lat === 'number' &&
    typeof body.location?.lng === 'number'
      ? { lat: body.location.lat, lng: body.location.lng }
      : undefined;

  try {
    const session = await createOrJoinServerSession(
      slug,
      tableCode,
      Array.isArray(body.proofs) ? body.proofs : [],
      deviceId,
      location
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
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to open table at this location.',
      },
      { status: 403 }
    );
  }
}
