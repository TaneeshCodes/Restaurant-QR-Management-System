import { NextResponse } from 'next/server';
import { getServerMenu, getServerRestaurant } from '@/lib/server/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const restaurant = getServerRestaurant(slug);
  return NextResponse.json({ restaurant, menu: await getServerMenu(slug) });
}
