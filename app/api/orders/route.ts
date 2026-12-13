import { NextResponse } from 'next/server';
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
  };

  if (!body.sessionId || !Array.isArray(body.items)) {
    return NextResponse.json(
      { error: 'sessionId and items are required.' },
      { status: 400 }
    );
  }

  try {
    const order = await placeServerOrder(body.sessionId, body.items);
    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to place order.' },
      { status: 400 }
    );
  }
}
