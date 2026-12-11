import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    phone?: string;
    code?: string;
  };
  const cleanPhone = (body.phone ?? '').replace(/\D/g, '');
  if (cleanPhone.length !== 10) {
    return NextResponse.json(
      { error: 'Enter a valid 10-digit Indian mobile number.' },
      { status: 400 }
    );
  }
  if ((body.code ?? '').trim().length < 4) {
    return NextResponse.json(
      { error: 'Enter the 4-digit verification code (demo: any 4 digits).' },
      { status: 400 }
    );
  }
  const maskedPhone = `+91 ${cleanPhone.slice(0, 2)}••••${cleanPhone.slice(-4)}`;
  return NextResponse.json({ verified: true, maskedPhone });
}
