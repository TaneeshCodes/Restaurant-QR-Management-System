import { NextResponse } from 'next/server';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import {
  getServerKitchenOrders,
  getServerMenu,
  getServerRestaurant,
  getServerTableRequests,
  getServerTablesOverview,
} from '@/lib/server/store';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isKitchenAuthorized())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { slug } = await context.params;
  const [orders, requests, menu, tables] = await Promise.all([
    getServerKitchenOrders(slug),
    getServerTableRequests(slug),
    getServerMenu(slug),
    getServerTablesOverview(slug),
  ]);
  return NextResponse.json({
    restaurant: getServerRestaurant(slug),
    orders,
    requests,
    menu,
    tables,
  });
}
