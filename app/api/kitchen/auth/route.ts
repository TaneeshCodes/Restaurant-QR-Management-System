import { NextResponse } from 'next/server';
import {
  createKitchenSessionToken,
  isKitchenAuthorized,
  KITCHEN_COOKIE_NAME,
  updateKitchenPasscode,
  verifyKitchenPasscode,
} from '@/lib/server/kitchenAuth';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';

export async function GET() {
  const authenticated = await isKitchenAuthorized();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`kitchen-auth:${ip}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again in 15 minutes.' },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { passcode?: string };
  if (!body.passcode || !(await verifyKitchenPasscode(body.passcode))) {
    return NextResponse.json(
      { error: 'Invalid kitchen passcode.' },
      { status: 401 }
    );
  }

  const token = createKitchenSessionToken();
  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(KITCHEN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}

export async function PATCH(req: Request) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    currentPasscode?: string;
    newPasscode?: string;
  };

  if (!body.currentPasscode || !body.newPasscode) {
    return NextResponse.json(
      { error: 'Current and new passcodes are required.' },
      { status: 400 }
    );
  }

  try {
    await updateKitchenPasscode(body.currentPasscode, body.newPasscode);
    const token = createKitchenSessionToken();
    const res = NextResponse.json({ updated: true });
    res.cookies.set(KITCHEN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to update passcode.',
      },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(KITCHEN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
