import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/server/rateLimit';
import {
  createServerTableRequest,
  type TableServiceRequest,
} from '@/lib/server/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    sessionId?: string;
    type?: TableServiceRequest['type'];
    note?: string;
    paid?: boolean;
  };

  if (!body.sessionId || !body.type) {
    return NextResponse.json(
      { error: 'sessionId and type are required.' },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`req:${ip}:${body.sessionId}`, 6, 5 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  const created = await createServerTableRequest(
    body.sessionId,
    body.type,
    body.note,
    body.paid
  );
  return NextResponse.json(created, { status: 201 });
}
