import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import { updateServerOrderStatus } from '@/lib/server/store';
import type { OrderStatus } from '@/types';

const ALLOWED_STATUSES: OrderStatus[] = [
  'PLACED',
  'VERIFIED',
  'ACCEPTED',
  'PREPARING',
  'SERVED',
  'FLAGGED',
  'BLOCKED',
];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; orderId: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug, orderId } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    status?: OrderStatus;
    statusNote?: string;
  };

  if (!body.status || !ALLOWED_STATUSES.includes(body.status)) {
    return NextResponse.json(
      { error: 'Valid order status is required.' },
      { status: 400 }
    );
  }

  try {
    const updated = await updateServerOrderStatus(
      slug,
      orderId,
      body.status,
      body.statusNote
    );
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update order.' },
      { status: 404 }
    );
  }
}
