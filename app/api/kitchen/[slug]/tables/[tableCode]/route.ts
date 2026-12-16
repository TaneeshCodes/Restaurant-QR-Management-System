import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import { setServerTableLifecycle } from '@/lib/server/store';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug, tableCode } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    state?: 'OPEN' | 'CLOSED';
  };

  if (body.state !== 'OPEN' && body.state !== 'CLOSED') {
    return NextResponse.json(
      { error: 'state must be OPEN or CLOSED.' },
      { status: 400 }
    );
  }

  const tables = await setServerTableLifecycle(slug, tableCode, body.state);
  return NextResponse.json({ tables });
}
