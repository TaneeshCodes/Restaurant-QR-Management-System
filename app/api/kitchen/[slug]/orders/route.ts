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
