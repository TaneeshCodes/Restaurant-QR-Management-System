import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import { resolveServerTableRequest } from '@/lib/server/store';

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ slug: string; requestId: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug, requestId } = await context.params;
  try {
    const updated = await resolveServerTableRequest(slug, requestId);
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Request not found.' },
      { status: 404 }
    );
  }
}
