import { NextResponse } from 'next/server';
import {
  createOrJoinServerSession,
  getServerTableState,
} from '@/lib/server/store';
import type { Proof } from '@/types';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  return NextResponse.json(await getServerTableState(slug, tableCode));
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string; tableCode: string }> }
) {
  const { slug, tableCode } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { proofs?: Proof[] };
  const session = await createOrJoinServerSession(
    slug,
    tableCode,
    Array.isArray(body.proofs) ? body.proofs : []
  );
  return NextResponse.json(session);
}
