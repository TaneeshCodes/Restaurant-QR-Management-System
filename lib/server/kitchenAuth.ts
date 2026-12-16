import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import { getSupabaseAdmin } from './supabase';

export const KITCHEN_COOKIE_NAME = 'qr-kitchen-session';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SETTINGS_ID = 'default';
const LOCAL_AUTH_FILE = path.join(process.cwd(), '.qr-menu-auth.json');

function getFallbackPasscode(): string {
  return process.env.KITCHEN_PASSCODE?.trim() || 'kitchen2026';
}

function getSigningSecret(): string {
  return (
    process.env.KITCHEN_AUTH_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    getFallbackPasscode()
  );
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(':');
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(passcode, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

async function getStoredPasscodeHash(): Promise<string | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_kitchen_settings')
      .select('passcode_hash')
      .eq('id', SETTINGS_ID)
      .maybeSingle();
    if (!error && typeof data?.passcode_hash === 'string') {
      return data.passcode_hash;
    }
    return null;
  }

  try {
    if (!fs.existsSync(LOCAL_AUTH_FILE)) return null;
    const raw = fs.readFileSync(LOCAL_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as { passcodeHash?: string };
    return typeof parsed.passcodeHash === 'string' ? parsed.passcodeHash : null;
  } catch {
    return null;
  }
}

async function savePasscodeHash(passcodeHash: string): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('qr_kitchen_settings').upsert(
      {
        id: SETTINGS_ID,
        passcode_hash: passcodeHash,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      throw new Error(`Unable to save passcode: ${error.message}`);
    }
    return;
  }

  fs.writeFileSync(
    LOCAL_AUTH_FILE,
    JSON.stringify({ passcodeHash, updatedAt: new Date().toISOString() }),
    'utf8'
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
}

export async function verifyKitchenPasscode(input: string): Promise<boolean> {
  const trimmed = input.trim();
  if (!trimmed) return false;

  const storedHash = await getStoredPasscodeHash();
  if (storedHash) {
    return verifyPasscodeHash(trimmed, storedHash);
  }

  const expected = getFallbackPasscode();
  const a = Buffer.from(trimmed, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function updateKitchenPasscode(
  currentPasscode: string,
  newPasscode: string
): Promise<void> {
  const validCurrent = await verifyKitchenPasscode(currentPasscode);
  if (!validCurrent) {
    throw new Error('Current passcode is incorrect.');
  }
  const next = newPasscode.trim();
  if (next.length < 4) {
    throw new Error('New passcode must be at least 4 characters.');
  }
  const nextHash = hashPasscode(next);
  await savePasscodeHash(nextHash);
}

export function createKitchenSessionToken(): string {
  const payload = JSON.stringify({
    role: 'kitchen',
    exp: Date.now() + TOKEN_TTL_MS,
  });
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyKitchenSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return false;

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      parsed.role === 'kitchen' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export async function isKitchenAuthorized(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(KITCHEN_COOKIE_NAME)?.value;
  return verifyKitchenSessionToken(token);
}

export interface RestaurantLocationConfig {
  lat: number;
  lng: number;
  radiusMeters: number;
  source: 'db' | 'env';
}

const LOCATION_SETTINGS_ID = 'location';
const LOCAL_LOCATION_FILE = path.join(process.cwd(), '.qr-menu-location.json');

export async function getRestaurantLocationConfig(): Promise<RestaurantLocationConfig | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_kitchen_settings')
      .select('passcode_hash')
      .eq('id', LOCATION_SETTINGS_ID)
      .maybeSingle();
    if (!error && typeof data?.passcode_hash === 'string') {
      try {
        const parsed = JSON.parse(data.passcode_hash) as {
          lat?: number;
          lng?: number;
          radiusMeters?: number;
        };
        if (
          typeof parsed.lat === 'number' &&
          typeof parsed.lng === 'number' &&
          Number.isFinite(parsed.lat) &&
          Number.isFinite(parsed.lng)
        ) {
          return {
            lat: parsed.lat,
            lng: parsed.lng,
            radiusMeters:
              typeof parsed.radiusMeters === 'number' &&
              parsed.radiusMeters >= 20
                ? parsed.radiusMeters
                : 150,
            source: 'db',
          };
        }
      } catch {
        // Ignore malformed JSON
      }
    }
  } else {
    try {
      if (fs.existsSync(LOCAL_LOCATION_FILE)) {
        const raw = fs.readFileSync(LOCAL_LOCATION_FILE, 'utf8');
        const parsed = JSON.parse(raw) as {
          lat?: number;
          lng?: number;
          radiusMeters?: number;
        };
        if (
          typeof parsed.lat === 'number' &&
          typeof parsed.lng === 'number' &&
          Number.isFinite(parsed.lat) &&
          Number.isFinite(parsed.lng)
        ) {
          return {
            lat: parsed.lat,
            lng: parsed.lng,
            radiusMeters:
              typeof parsed.radiusMeters === 'number' &&
              parsed.radiusMeters >= 20
                ? parsed.radiusMeters
                : 150,
            source: 'db',
          };
        }
      }
    } catch {
      // Ignore read errors
    }
  }

  const envLat = Number(process.env.RESTAURANT_LAT);
  const envLng = Number(process.env.RESTAURANT_LNG);
  if (Number.isFinite(envLat) && Number.isFinite(envLng)) {
    return {
      lat: envLat,
      lng: envLng,
      radiusMeters: Number(process.env.RESTAURANT_RADIUS_METERS) || 150,
      source: 'env',
    };
  }

  return null;
}

export async function saveRestaurantLocationConfig(
  lat: number,
  lng: number,
  radiusMeters: number
): Promise<RestaurantLocationConfig> {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new Error('Latitude must be between -90 and 90.');
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new Error('Longitude must be between -180 and 180.');
  }
  const radius = Math.round(radiusMeters);
  if (!Number.isFinite(radius) || radius < 20 || radius > 5000) {
    throw new Error('Radius must be between 20 and 5000 meters.');
  }

  const payload = JSON.stringify({ lat, lng, radiusMeters: radius });
  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('qr_kitchen_settings').upsert(
      {
        id: LOCATION_SETTINGS_ID,
        passcode_hash: payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      throw new Error(`Unable to save location: ${error.message}`);
    }
  } else {
    fs.writeFileSync(LOCAL_LOCATION_FILE, payload, 'utf8');
  }

  return { lat, lng, radiusMeters: radius, source: 'db' };
}

export async function clearRestaurantLocationConfig(): Promise<void> {
  const sb = getSupabaseAdmin();
  if (sb) {
    await sb.from('qr_kitchen_settings').delete().eq('id', LOCATION_SETTINGS_ID);
    return;
  }
  try {
    if (fs.existsSync(LOCAL_LOCATION_FILE)) {
      fs.unlinkSync(LOCAL_LOCATION_FILE);
    }
  } catch {
    // Ignore unlink errors
  }
}
