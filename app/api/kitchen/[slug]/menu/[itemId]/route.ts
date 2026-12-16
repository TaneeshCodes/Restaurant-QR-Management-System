import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import { updateServerMenuItem } from '@/lib/server/store';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; itemId: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug, itemId } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    isSoldOut?: boolean;
    isChefsSpecial?: boolean;
    isBestseller?: boolean;
    pricePaise?: number;
  };

  if (
    body.pricePaise !== undefined &&
    (!Number.isSafeInteger(body.pricePaise) || body.pricePaise <= 0)
  ) {
    return NextResponse.json(
      { error: 'Price must be a positive integer in paise.' },
      { status: 400 }
    );
  }

  try {
    const menu = await updateServerMenuItem(slug, itemId, {
      ...(typeof body.isSoldOut === 'boolean'
        ? { isSoldOut: body.isSoldOut }
        : {}),
      ...(typeof body.isChefsSpecial === 'boolean'
        ? { isChefsSpecial: body.isChefsSpecial }
        : {}),
      ...(typeof body.isBestseller === 'boolean'
        ? { isBestseller: body.isBestseller }
        : {}),
      ...(typeof body.pricePaise === 'number'
        ? { pricePaise: body.pricePaise }
        : {}),
    });
    return NextResponse.json({ menu });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update item.' },
      { status: 404 }
    );
  }
}
