import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import {
  createServerMenuItem,
  type CreateMenuItemInput,
} from '@/lib/server/store';

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug } = await context.params;
  const body = (await req.json().catch(() => ({}))) as Partial<CreateMenuItemInput>;

  try {
    const menu = await createServerMenuItem(slug, {
      categoryId: body.categoryId ?? '',
      name: body.name ?? '',
      description: body.description,
      pricePaise: Number(body.pricePaise),
      dietaryType: body.dietaryType ?? 'veg',
      spiceLevel: body.spiceLevel,
      imageUrl: body.imageUrl,
      isChefsSpecial: body.isChefsSpecial,
      isBestseller: body.isBestseller,
    });
    return NextResponse.json({ menu }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to create dish.' },
      { status: 400 }
    );
  }
}
