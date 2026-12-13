import { NextResponse } from 'next/server';
import { setServerTableLifecycle } from '@/lib/server/store';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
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
