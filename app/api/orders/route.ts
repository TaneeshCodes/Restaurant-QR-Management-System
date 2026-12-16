import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';
import {
  getServerOrdersBySession,
  placeServerOrder,
} from '@/lib/server/store';
import type { PlaceOrderItemPayload } from '@/types';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('sessionId');
  if (!sessionId) {
    return NextResponse.json({ error: 'sessionId is required' }, { status: 400 });
  }
  return NextResponse.json({ orders: await getServerOrdersBySession(sessionId) });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    sessionId?: string;
    items?: PlaceOrderItemPayload[];
    location?: { lat?: number; lng?: number };
  };

  if (!body.sessionId || !Array.isArray(body.items)) {
    return NextResponse.json(
      { error: 'sessionId and items are required.' },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  const allowed = checkRateLimit(`orders:${ip}:${body.sessionId}`, 4, 5 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many orders placed too quickly. Please wait a minute or ask staff.' },
      { status: 429 }
    );
  }

  const location =
    typeof body.location?.lat === 'number' &&
    typeof body.location?.lng === 'number'
      ? { lat: body.location.lat, lng: body.location.lng }
      : undefined;

  try {
    const order = await placeServerOrder(body.sessionId, body.items, location);
    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to place order.' },
      { status: 400 }
    );
  }
}
