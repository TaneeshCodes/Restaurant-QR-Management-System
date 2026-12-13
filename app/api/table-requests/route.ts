import { NextResponse } from 'next/server';
import {
  createServerTableRequest,
  type TableServiceRequest,
} from '@/lib/server/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    sessionId?: string;
    type?: TableServiceRequest['type'];
    note?: string;
  };

  if (!body.sessionId || !body.type) {
    return NextResponse.json(
      { error: 'sessionId and type are required.' },
      { status: 400 }
    );
  }

  const created = await createServerTableRequest(body.sessionId, body.type, body.note);
  return NextResponse.json(created, { status: 201 });
}
