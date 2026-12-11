import { NextResponse } from 'next/server';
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
  const { slug } = await context.params;
  return NextResponse.json({
    restaurant: getServerRestaurant(slug),
    orders: getServerKitchenOrders(slug),
    requests: getServerTableRequests(slug),
    menu: getServerMenu(slug),
    tables: getServerTablesOverview(slug),
  });
}
