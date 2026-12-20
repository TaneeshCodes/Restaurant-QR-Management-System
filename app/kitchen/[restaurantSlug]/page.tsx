import { Suspense } from 'react';
import { KitchenBoard } from '@/components/kitchen/KitchenBoard';
import { KitchenLoginGate } from '@/components/kitchen/KitchenLoginGate';
import { isKitchenAuthorized } from '@/lib/server/kitchenAuth';
import { getTableQrTokensMap } from '@/lib/server/tableQrToken';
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

  if (!(await isKitchenAuthorized())) {
    return <KitchenLoginGate restaurantName={restaurant.name} />;
  }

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
        qrTokens: getTableQrTokensMap(
          restaurantSlug,
          tables.map((t) => t.tableCode)
        ),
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
