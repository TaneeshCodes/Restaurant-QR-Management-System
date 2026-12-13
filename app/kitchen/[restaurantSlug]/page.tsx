import { Suspense } from 'react';
import { KitchenBoard } from '@/components/kitchen/KitchenBoard';
import {
  getServerKitchenOrders,
  getServerMenu,
  getServerRestaurant,
  getServerTableRequests,
  getServerTablesOverview,
} from '@/lib/server/store';

interface KitchenPageProps {
  params: Promise<{
    restaurantSlug: string;
  }>;
}

async function KitchenRouteContent({ params }: KitchenPageProps) {
  const { restaurantSlug } = await params;
  const restaurant = getServerRestaurant(restaurantSlug);
  const [orders, requests, menu, tables] = await Promise.all([
    getServerKitchenOrders(restaurantSlug),
    getServerTableRequests(restaurantSlug),
    getServerMenu(restaurantSlug),
    getServerTablesOverview(restaurantSlug),
  ]);

  return (
    <KitchenBoard
      restaurantSlug={restaurantSlug}
      initialData={{
        restaurant,
        orders,
        requests,
        menu,
        tables,
      }}
    />
  );
}

export default function KitchenPage(props: KitchenPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-[14px] text-[var(--text-secondary)]">
          Loading kitchen display...
        </div>
      }
    >
      <KitchenRouteContent {...props} />
    </Suspense>
  );
}
