import { NextResponse } from 'next/server';
import { joinServerSessionWithPin } from '@/lib/server/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { pin?: string };
  try {
    const session = await joinServerSessionWithPin(sessionId, body.pin ?? '');
    return NextResponse.json(session);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to join table.' },
      { status: 400 }
    );
  }
}
