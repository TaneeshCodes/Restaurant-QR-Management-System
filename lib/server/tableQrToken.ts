import crypto from 'node:crypto';

function getQrSecret(): string {
  return (
    process.env.QR_SIGNING_SECRET?.trim() ||
    process.env.KITCHEN_AUTH_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.KITCHEN_PASSCODE?.trim() ||
    'qr-table-signing-dev-secret'
  );
}

export function signTableQrToken(slug: string, tableCode: string): string {
  const payload = `${slug.toLowerCase()}::${tableCode.toUpperCase()}`;
  return crypto
    .createHmac('sha256', getQrSecret())
    .update(payload)
    .digest('base64url')
    .slice(0, 16);
}

export function verifyTableQrToken(
  slug: string,
  tableCode: string,
  token: string | undefined
): boolean {
  if (!token) return false;
  const expected = signTableQrToken(slug, tableCode);
  const a = Buffer.from(token.trim(), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getTableQrTokensMap(
  slug: string,
  tableCodes: string[]
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const code of tableCodes) {
    const upper = code.toUpperCase();
    map[upper] = signTableQrToken(slug, upper);
  }
  return map;
}
