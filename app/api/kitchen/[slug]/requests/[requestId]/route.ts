import { NextResponse } from 'next/server';
import { resolveServerTableRequest } from '@/lib/server/store';

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ slug: string; requestId: string }> }
) {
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
