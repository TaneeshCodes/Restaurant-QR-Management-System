import { NextResponse } from 'next/server';
import {
  clearRestaurantLocationConfig,
  getRestaurantLocationConfig,
  isKitchenAuthorized,
  saveRestaurantLocationConfig,
} from '@/lib/server/kitchenAuth';

export async function GET() {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const config = await getRestaurantLocationConfig();
  return NextResponse.json({ config });
}

export async function PATCH(req: Request) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    lat?: number;
    lng?: number;
    radiusMeters?: number;
  };

  try {
    const config = await saveRestaurantLocationConfig(
      Number(body.lat),
      Number(body.lng),
      Number(body.radiusMeters ?? 150)
    );
    return NextResponse.json({ config });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Unable to save location.',
      },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await clearRestaurantLocationConfig();
  return NextResponse.json({ config: null });
}
