import { NextResponse } from 'next/server';
import type { BillPaymentMethod } from '@/types';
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
    paymentMethod?: BillPaymentMethod;
  };

  if (!body.sessionId || !body.type) {
    return NextResponse.json(
      { error: 'sessionId and type are required.' },
      { status: 400 }
    );
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`req:${ip}`, 10, 5 * 60 * 1000)) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  const created = await createServerTableRequest(
    body.sessionId,
    body.type,
    body.note,
    body.paid,
    body.paymentMethod
  );
  return NextResponse.json(created, { status: 201 });
}
